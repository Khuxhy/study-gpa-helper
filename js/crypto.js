/**
 * Zero-memory client-side encryption engine using Web Crypto API (AES-CTR + HMAC-SHA256)
 * with optional native deflate-raw compression and dual-key decoy support.
 */

const APP_SALT = new TextEncoder().encode("studycalc-zapper-v1-salt");
const PBKDF2_ITERS = 50000;
const SINGLE_MAGIC = 0xd1;
const DUAL_MAGIC = 0xd2;

function getSubtle() {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error(
      "Web Crypto API requires HTTPS or localhost. Please open via a local server or hosted HTTPS URL."
    );
  }
  return globalThis.crypto.subtle;
}

async function compressText(text) {
  const raw = new TextEncoder().encode(text);
  if (typeof CompressionStream === "undefined") {
    return concatBytes([new Uint8Array([0x00]), raw]);
  }
  try {
    const cs = new CompressionStream("deflate-raw");
    const writer = cs.writable.getWriter();
    writer.write(raw);
    writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    const compressed = new Uint8Array(buf);
    if (compressed.length < raw.length) {
      return concatBytes([new Uint8Array([0x01]), compressed]);
    }
  } catch {
    // Fallback to uncompressed UTF-8
  }
  return concatBytes([new Uint8Array([0x00]), raw]);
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

function buildCounterBlock(nonce4) {
  const counter = new Uint8Array(16);
  counter.set(nonce4, 0);
  return counter;
}

async function encryptPacket(plaintext, passphrase) {
  const subtle = getSubtle();
  const { encKey, macKey } = await deriveKeys(passphrase);
  const payload = await compressText(plaintext);
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(4));
  const counter = buildCounterBlock(nonce);

  const ctBuf = await subtle.encrypt(
    { name: "AES-CTR", counter, length: 64 },
    encKey,
    payload
  );
  const ciphertext = new Uint8Array(ctBuf);

  const macInput = concatBytes([nonce, ciphertext]);
  const fullMac = new Uint8Array(await subtle.sign("HMAC", macKey, macInput));
  const tag = fullMac.slice(0, 4);

  return concatBytes([nonce, tag, ciphertext]);
}

async function decryptPacket(packet, passphrase) {
  if (packet.length < 9) return null;
  const subtle = getSubtle();
  const { encKey, macKey } = await deriveKeys(passphrase);
  const nonce = packet.slice(0, 4);
  const tag = packet.slice(4, 8);
  const ciphertext = packet.slice(8);

  const macInput = concatBytes([nonce, ciphertext]);
  const expectedMac = new Uint8Array(
    await subtle.sign("HMAC", macKey, macInput)
  ).slice(0, 4);

  // Constant-time comparison
  let diff = 0;
  for (let i = 0; i < 4; i++) {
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
      new Uint8Array([DUAL_MAGIC]),
      lenBytes,
      realPacket,
      decoyPacket,
    ]);
  }

  return concatBytes([new Uint8Array([SINGLE_MAGIC]), realPacket]);
}

export async function decryptMessage(envelope, passphrase) {
  if (!passphrase) throw new Error("Enter your shared secret key to decode!");
  if (!envelope || envelope.length < 10) {
    throw new Error("That doesn't look like a valid encoded message.");
  }

  const magic = envelope[0];
  if (magic === SINGLE_MAGIC) {
    const result = await decryptPacket(envelope.slice(1), passphrase);
    if (result === null) {
      throw new Error("Wrong secret key or message was cut off!");
    }
    return { text: result, isDecoy: false };
  }

  if (magic === DUAL_MAGIC) {
    if (envelope.length < 13) {
      throw new Error("Corrupted dual-key message.");
    }
    const realLen = (envelope[1] << 8) | envelope[2];
    const realPacket = envelope.slice(3, 3 + realLen);
    const decoyPacket = envelope.slice(3 + realLen);

    const realResult = await decryptPacket(realPacket, passphrase);
    if (realResult !== null) {
      return { text: realResult, isDecoy: false };
    }
    const decoyResult = await decryptPacket(decoyPacket, passphrase);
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
