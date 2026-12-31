/**
 * Zero-memory client-side encryption engine using Web Crypto API (AES-CTR + HMAC-SHA256)
 * Compact v2 packet (5-byte overhead + 6-bit text packing / deflate-raw)
 * with full backwards-compatibility for v1 packets and dual-key decoy support.
 */

const APP_SALT = new TextEncoder().encode("studycalc-zapper-v1-salt");
const PBKDF2_ITERS = 50000;

// v1 magics (8-byte overhead: 4B nonce + 4B tag)
const SINGLE_V1 = 0xd1;
const DUAL_V1 = 0xd2;

// v2 compact magics (5-byte overhead: 2B nonce + 3B tag)
const SINGLE_V2 = 0xc1;
const DUAL_V2 = 0xc2;

// 63-char compact texting alphabet (index 63 = 0b111111 reserved as stop/padding)
const PACK6_CHARS =
  "abcdefghijklmnopqrstuvwxyz0123456789 .,!?'-:\n/@()+$&*_\"#;=%~[]";

const PACK6_MAP = new Map([...PACK6_CHARS].map((c, i) => [c, i]));

function getSubtle() {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error(
      "Web Crypto API requires HTTPS or localhost. Please open via a local server or hosted HTTPS URL."
    );
  }
  return globalThis.crypto.subtle;
}

function pack6Bit(text) {
  const indices = [];
  for (const ch of text) {
    const idx = PACK6_MAP.get(ch);
    if (idx === undefined) return null;
    indices.push(idx);
  }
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
  // If 6 leftover bits remain, fill with 63 (0b111111) so decoder stops cleanly
  const extraBits = byteLen * 8 - totalBits;
  if (extraBits === 6) {
    for (let b = 5; b >= 0; b--) {
      out[bitPos >> 3] |= 1 << (7 - (bitPos & 7));
      bitPos++;
    }
  }
  return out;
}

function unpack6Bit(bytes) {
  const maxChars = Math.floor((bytes.length * 8) / 6);
  let out = "";
  let bitPos = 0;
  for (let i = 0; i < maxChars; i++) {
    let val = 0;
    for (let b = 0; b < 6; b++) {
      const bit = (bytes[bitPos >> 3] >> (7 - (bitPos & 7))) & 1;
      val = (val << 1) | bit;
      bitPos++;
    }
    if (val === 63) break;
    out += PACK6_CHARS[val];
  }
  return out;
}

async function compressText(text) {
  const raw = new TextEncoder().encode(text);
  let best = concatBytes([new Uint8Array([0x00]), raw]);

  const packed6 = pack6Bit(text);
  if (packed6 && packed6.length + 1 < best.length) {
    best = concatBytes([new Uint8Array([0x02]), packed6]);
  }

  if (typeof CompressionStream !== "undefined") {
    try {
      const cs = new CompressionStream("deflate-raw");
      const writer = cs.writable.getWriter();
      writer.write(raw);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      const compressed = new Uint8Array(buf);
      if (compressed.length + 1 < best.length) {
        best = concatBytes([new Uint8Array([0x01]), compressed]);
      }
    } catch {
      // Keep best candidate
    }
  }
  return best;
}

async function decompressText(payload) {
  if (payload.length < 1) throw new Error("Corrupted payload.");
  const flag = payload[0];
  const body = payload.slice(1);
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

async function encryptPacket(plaintext, passphrase) {
  const subtle = getSubtle();
  const { encKey, macKey } = await deriveKeys(passphrase);
  const payload = await compressText(plaintext);
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(2));
  const counter = buildCounterBlock(nonce);

  const ctBuf = await subtle.encrypt(
    { name: "AES-CTR", counter, length: 64 },
    encKey,
    payload
  );
  const ciphertext = new Uint8Array(ctBuf);

  const macInput = concatBytes([nonce, ciphertext]);
  const fullMac = new Uint8Array(await subtle.sign("HMAC", macKey, macInput));
  const tag = fullMac.slice(0, 3);

  return concatBytes([nonce, tag, ciphertext]);
}

async function decryptPacket(packet, passphrase, nonceLen = 2, tagLen = 3) {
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
  return decompressText(new Uint8Array(ptBuf));
}

export async function encryptMessage(
  plaintext,
  passphrase,
  decoyOptions = null
) {
  if (!plaintext) throw new Error("Type a secret message first!");
  if (!passphrase) throw new Error("Enter a shared secret key!");

  const realPacket = await encryptPacket(plaintext, passphrase);

  if (
    decoyOptions &&
    decoyOptions.enabled &&
    decoyOptions.passphrase &&
    decoyOptions.message
  ) {
    if (decoyOptions.passphrase === passphrase) {
      throw new Error("Decoy key must be different from your real secret key!");
    }
    const decoyPacket = await encryptPacket(
      decoyOptions.message,
      decoyOptions.passphrase
    );
    const lenBytes = new Uint8Array([
      (realPacket.length >> 8) & 0xff,
      realPacket.length & 0xff,
    ]);
    return concatBytes([
      new Uint8Array([DUAL_V2]),
      lenBytes,
      realPacket,
      decoyPacket,
    ]);
  }

  return concatBytes([new Uint8Array([SINGLE_V2]), realPacket]);
}

export async function decryptMessage(envelope, passphrase) {
  if (!passphrase) throw new Error("Enter your shared secret key to decode!");
  if (!envelope || envelope.length < 7) {
    throw new Error("That doesn't look like a valid encoded message.");
  }

  const magic = envelope[0];
  if (magic === SINGLE_V2 || magic === SINGLE_V1) {
    const isV2 = magic === SINGLE_V2;
    const result = await decryptPacket(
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

  if (magic === DUAL_V2 || magic === DUAL_V1) {
    if (envelope.length < 10) {
      throw new Error("Corrupted dual-key message.");
    }
    const isV2 = magic === DUAL_V2;
    const nonceLen = isV2 ? 2 : 4;
    const tagLen = isV2 ? 3 : 4;
    const realLen = (envelope[1] << 8) | envelope[2];
    const realPacket = envelope.slice(3, 3 + realLen);
    const decoyPacket = envelope.slice(3 + realLen);

    const realResult = await decryptPacket(realPacket, passphrase, nonceLen, tagLen);
    if (realResult !== null) {
      return { text: realResult, isDecoy: false };
    }
    const decoyResult = await decryptPacket(decoyPacket, passphrase, nonceLen, tagLen);
    if (decoyResult !== null) {
      return { text: decoyResult, isDecoy: true };
    }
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
