/**
 * Zero-memory client-side encryption engine using Web Crypto API (AES-CTR + HMAC-SHA256)
 * Compact v3 packet (4-byte overhead + lossless phrasebook + 6-bit packing / deflate-raw)
 * with full backwards-compatibility for v1 (0xD1/0xD2) and v2 (0xC1/0xC2) packets.
 */

const APP_SALT = new TextEncoder().encode("studycalc-zapper-v1-salt");
const PBKDF2_ITERS = 50000;

// v1 magics (8-byte overhead: 4B nonce + 4B tag)
const SINGLE_V1 = 0xd1;
const DUAL_V1 = 0xd2;

// v2 magics (5-byte overhead: 2B nonce + 3B tag)
const SINGLE_V2 = 0xc1;
const DUAL_V2 = 0xc2;

// v3 ultra-compact magics (4-byte overhead: 1B magic+flag, 1B nonce, 2B tag)
// 0xB0..0xB3 encode flag (0..3) directly in the low 2 bits
const SINGLE_V3_BASE = 0xb0;
const DUAL_V3 = 0xb4;

// 63-char alphabet for 0x02 mode (index 63 = stop/padding)
const PACK6_CHARS =
  "abcdefghijklmnopqrstuvwxyz0123456789 .,!?'-:\n/@()+$&*_\"#;=%~[]";
const PACK6_MAP = new Map([...PACK6_CHARS].map((c, i) => [c, i]));

// 61-char alphabet for 0x03 phrasebook+case mode:
// 0..60 = chars, 61 = capitalize next char, 62 = phrase escape, 63 = stop/padding
const PACK6_PHRASE_CHARS = PACK6_CHARS.slice(0, 61);
const PACK6_PHRASE_MAP = new Map([...PACK6_PHRASE_CHARS].map((c, i) => [c, i]));

// 64 common texting phrases (>= 4 chars each) for lossless 12-bit shorthand
const PHRASES = [
  "meet at ", "on my way", "where are you", "call me",
  "at home", "see you ", "what time", "don't tell",
  "heading to ", "come over", "right now", "let me know",
  "good night", "good morning", "are you free", "in a bit",
  "talk later", "pick me up", "omw to ", "wait for me",
  "be there in ", "parent", "parents", "checking",
  "secret", "tonight", "tomorrow", "midnight",
  "outside", "getting ready", "leaving now", "just got ",
  "running late", "can't talk", "text me ", "love you",
  "miss you", "thank you", "so much", "no worries",
  "sounds good", "for sure", "i'm at ", "want to ",
  "going to ", "have to ", "need to ", "because ",
  "actually", "probably", "literally", "remember",
  "anything", "something", "everything", "nothing",
  "everyone", "someone", "already", "before ",
  "around ", "please", "sorry", "haha",
];

function getSubtle() {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error(
      "Web Crypto API requires HTTPS or localhost. Please open via a local server or hosted HTTPS URL."
    );
  }
  return globalThis.crypto.subtle;
}

function encode6BitIndices(indices) {
  const totalBits = indices.length * 6;
  const byteLen = Math.ceil(totalBits / 8);
  const out = new Uint8Array(byteLen);
  let bitPos = 0;

  for (const idx of indices) {
    for (let b = 5; b >= 0; b--) {
      if ((idx >> b) & 1) {
        out[bitPos >> 3] |= 1 << (7 - (bitPos & 7));
      }
      bitPos++;
    }
  }
  // Fill 6 leftover bits with 63 (0b111111) so decoder stops cleanly
  if (byteLen * 8 - totalBits === 6) {
    for (let b = 5; b >= 0; b--) {
      out[bitPos >> 3] |= 1 << (7 - (bitPos & 7));
      bitPos++;
    }
  }
  return out;
}

function read6BitIndices(bytes) {
  const maxTokens = Math.floor((bytes.length * 8) / 6);
  const tokens = [];
  let bitPos = 0;
  for (let i = 0; i < maxTokens; i++) {
    let val = 0;
    for (let b = 0; b < 6; b++) {
      const bit = (bytes[bitPos >> 3] >> (7 - (bitPos & 7))) & 1;
      val = (val << 1) | bit;
      bitPos++;
    }
    if (val === 63) break;
    tokens.push(val);
  }
  return tokens;
}

function pack6Bit(text) {
  const indices = [];
  for (const ch of text) {
    const idx = PACK6_MAP.get(ch);
    if (idx === undefined) return null;
    indices.push(idx);
  }
  return encode6BitIndices(indices);
}

function unpack6Bit(bytes) {
  return read6BitIndices(bytes)
    .map((idx) => PACK6_CHARS[idx])
    .join("");
}

function packPhrase6Bit(text) {
  const indices = [];
  let i = 0;
  while (i < text.length) {
    let matchedPhrase = -1;
    let matchedLen = 0;
    for (let p = 0; p < PHRASES.length; p++) {
      const phrase = PHRASES[p];
      if (phrase.length > matchedLen && text.startsWith(phrase, i)) {
        matchedPhrase = p;
        matchedLen = phrase.length;
      }
    }
    if (matchedPhrase !== -1) {
      indices.push(62, matchedPhrase);
      i += matchedLen;
    } else {
      const ch = text[i];
      const lower = ch.toLowerCase();
      if (ch !== lower && PACK6_PHRASE_MAP.has(lower)) {
        indices.push(61, PACK6_PHRASE_MAP.get(lower));
      } else {
        const chIdx = PACK6_PHRASE_MAP.get(ch);
        if (chIdx === undefined) return null;
        indices.push(chIdx);
      }
      i += 1;
    }
  }
  return encode6BitIndices(indices);
}

function unpackPhrase6Bit(bytes) {
  const tokens = read6BitIndices(bytes);
  let out = "";
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 62) {
      if (i + 1 >= tokens.length) throw new Error("Corrupted phrase stream.");
      const phrase = PHRASES[tokens[i + 1]];
      if (phrase === undefined) throw new Error("Invalid phrase index.");
      out += phrase;
      i += 1;
    } else if (tokens[i] === 61) {
      if (i + 1 >= tokens.length) throw new Error("Corrupted case stream.");
      const ch = PACK6_PHRASE_CHARS[tokens[i + 1]];
      if (ch === undefined) throw new Error("Invalid case char.");
      out += ch.toUpperCase();
      i += 1;
    } else {
      out += PACK6_PHRASE_CHARS[tokens[i]];
    }
  }
  return out;
}

async function compressPayload(text) {
  const raw = new TextEncoder().encode(text);
  let best = { flag: 0x00, body: raw };

  const packed6 = pack6Bit(text);
  if (packed6 && packed6.length < best.body.length) {
    best = { flag: 0x02, body: packed6 };
  }

  const packedPhrase = packPhrase6Bit(text);
  if (packedPhrase && packedPhrase.length < best.body.length) {
    best = { flag: 0x03, body: packedPhrase };
  }

  if (typeof CompressionStream !== "undefined") {
    try {
      const cs = new CompressionStream("deflate-raw");
      const writer = cs.writable.getWriter();
      writer.write(raw);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      const compressed = new Uint8Array(buf);
      if (compressed.length < best.body.length) {
        best = { flag: 0x01, body: compressed };
      }
    } catch {
      // Keep best candidate
    }
  }
  return best;
}

async function decompressBody(flag, body) {
  if (flag === 0x00) {
    return new TextDecoder("utf-8", { fatal: true }).decode(body);
  }
  if (flag === 0x01) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Browser does not support DecompressionStream.");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(body);
    writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  }
  if (flag === 0x02) {
    return unpack6Bit(body);
  }
  if (flag === 0x03) {
    return unpackPhrase6Bit(body);
  }
  throw new Error("Unknown compression flag.");
}

async function deriveKeys(passphrase) {
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: APP_SALT,
      iterations: PBKDF2_ITERS,
      hash: "SHA-256",
    },
    baseKey,
    256
  );
  const keyBytes = new Uint8Array(bits);
  const encKey = await subtle.importKey(
    "raw",
    keyBytes.slice(0, 16),
    { name: "AES-CTR" },
    false,
    ["encrypt", "decrypt"]
  );
  const macKey = await subtle.importKey(
    "raw",
    keyBytes.slice(16, 32),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
  return { encKey, macKey };
}

function buildCounterBlock(nonce) {
  const counter = new Uint8Array(16);
  counter.set(nonce, 0);
  return counter;
}

async function encryptV3Packet(plaintext, passphrase) {
  const subtle = getSubtle();
  const { encKey, macKey } = await deriveKeys(passphrase);
  const { flag, body } = await compressPayload(plaintext);
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(1));
  const counter = buildCounterBlock(nonce);

  const ctBuf = await subtle.encrypt(
    { name: "AES-CTR", counter, length: 64 },
    encKey,
    body
  );
  const ciphertext = new Uint8Array(ctBuf);

  const headerByte = SINGLE_V3_BASE | flag;
  const macInput = concatBytes([new Uint8Array([headerByte]), nonce, ciphertext]);
  const fullMac = new Uint8Array(await subtle.sign("HMAC", macKey, macInput));
  const tag = fullMac.slice(0, 2);

  return concatBytes([new Uint8Array([headerByte]), nonce, tag, ciphertext]);
}

async function decryptV3Packet(packet, passphrase) {
  if (packet.length < 5) return null;
  const headerByte = packet[0];
  if ((headerByte & 0xfc) !== SINGLE_V3_BASE) return null;
  const flag = headerByte & 0x03;

  const subtle = getSubtle();
  const { encKey, macKey } = await deriveKeys(passphrase);
  const nonce = packet.slice(1, 2);
  const tag = packet.slice(2, 4);
  const ciphertext = packet.slice(4);

  const macInput = concatBytes([new Uint8Array([headerByte]), nonce, ciphertext]);
  const expectedMac = new Uint8Array(
    await subtle.sign("HMAC", macKey, macInput)
  ).slice(0, 2);

  let diff = 0;
  for (let i = 0; i < 2; i++) {
    diff |= tag[i] ^ expectedMac[i];
  }
  if (diff !== 0) return null;

  const counter = buildCounterBlock(nonce);
  const ptBuf = await subtle.decrypt(
    { name: "AES-CTR", counter, length: 64 },
    encKey,
    ciphertext
  );
  return decompressBody(flag, new Uint8Array(ptBuf));
}

async function decryptLegacyPacket(packet, passphrase, nonceLen, tagLen) {
  if (packet.length < nonceLen + tagLen + 1) return null;
  const subtle = getSubtle();
  const { encKey, macKey } = await deriveKeys(passphrase);
  const nonce = packet.slice(0, nonceLen);
  const tag = packet.slice(nonceLen, nonceLen + tagLen);
  const ciphertext = packet.slice(nonceLen + tagLen);

  const macInput = concatBytes([nonce, ciphertext]);
  const expectedMac = new Uint8Array(
    await subtle.sign("HMAC", macKey, macInput)
  ).slice(0, tagLen);

  let diff = 0;
  for (let i = 0; i < tagLen; i++) {
    diff |= tag[i] ^ expectedMac[i];
  }
  if (diff !== 0) return null;

  const counter = buildCounterBlock(nonce);
  const ptBuf = await subtle.decrypt(
    { name: "AES-CTR", counter, length: 64 },
    encKey,
    ciphertext
  );
  const payload = new Uint8Array(ptBuf);
  if (payload.length < 1) return null;
  return decompressBody(payload[0], payload.slice(1));
}

export async function encryptMessage(
  plaintext,
  passphrase,
  decoyOptions = null
) {
  if (!plaintext) throw new Error("Type a secret message first!");
  if (!passphrase) throw new Error("Enter a shared secret key!");

  const realPacket = await encryptV3Packet(plaintext, passphrase);

  if (
    decoyOptions &&
    decoyOptions.enabled &&
    decoyOptions.passphrase &&
    decoyOptions.message
  ) {
    if (decoyOptions.passphrase === passphrase) {
      throw new Error("Decoy key must be different from your real secret key!");
    }
    const decoyPacket = await encryptV3Packet(
      decoyOptions.message,
      decoyOptions.passphrase
    );
    const lenBytes = new Uint8Array([
      (realPacket.length >> 8) & 0xff,
      realPacket.length & 0xff,
    ]);
    return concatBytes([
      new Uint8Array([DUAL_V3]),
      lenBytes,
      realPacket,
      decoyPacket,
    ]);
  }

  return realPacket;
}

export async function decryptMessage(envelope, passphrase) {
  if (!passphrase) throw new Error("Enter your shared secret key to decode!");
  if (!envelope || envelope.length < 5) {
    throw new Error("That doesn't look like a valid encoded message.");
  }

  const magic = envelope[0];

  // v3 single-key
  if ((magic & 0xfc) === SINGLE_V3_BASE) {
    const result = await decryptV3Packet(envelope, passphrase);
    if (result === null) {
      throw new Error("Wrong secret key or message was cut off!");
    }
    return { text: result, isDecoy: false };
  }

  // v3 dual-key
  if (magic === DUAL_V3) {
    if (envelope.length < 13) throw new Error("Corrupted dual-key message.");
    const realLen = (envelope[1] << 8) | envelope[2];
    const realPacket = envelope.slice(3, 3 + realLen);
    const decoyPacket = envelope.slice(3 + realLen);

    const realResult = await decryptV3Packet(realPacket, passphrase);
    if (realResult !== null) return { text: realResult, isDecoy: false };

    const decoyResult = await decryptV3Packet(decoyPacket, passphrase);
    if (decoyResult !== null) return { text: decoyResult, isDecoy: true };

    throw new Error("Wrong secret key or message was cut off!");
  }

  // Backwards-compatible v1 / v2 single-key
  if (magic === SINGLE_V2 || magic === SINGLE_V1) {
    const isV2 = magic === SINGLE_V2;
    const result = await decryptLegacyPacket(
      envelope.slice(1),
      passphrase,
      isV2 ? 2 : 4,
      isV2 ? 3 : 4
    );
    if (result === null) {
      throw new Error("Wrong secret key or message was cut off!");
    }
    return { text: result, isDecoy: false };
  }

  // Backwards-compatible v1 / v2 dual-key
  if (magic === DUAL_V2 || magic === DUAL_V1) {
    if (envelope.length < 10) throw new Error("Corrupted dual-key message.");
    const isV2 = magic === DUAL_V2;
    const nonceLen = isV2 ? 2 : 4;
    const tagLen = isV2 ? 3 : 4;
    const realLen = (envelope[1] << 8) | envelope[2];
    const realPacket = envelope.slice(3, 3 + realLen);
    const decoyPacket = envelope.slice(3 + realLen);

    const realResult = await decryptLegacyPacket(realPacket, passphrase, nonceLen, tagLen);
    if (realResult !== null) return { text: realResult, isDecoy: false };

    const decoyResult = await decryptLegacyPacket(decoyPacket, passphrase, nonceLen, tagLen);
    if (decoyResult !== null) return { text: decoyResult, isDecoy: true };

    throw new Error("Wrong secret key or message was cut off!");
  }

  throw new Error("Unrecognized message format.");
}

export function concatBytes(arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}
