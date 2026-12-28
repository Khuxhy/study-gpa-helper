/**
 * Mode 4: Ghost Text (Zero-Width Unicode Steganography)
 * Hides encrypted bytes invisibly inside any normal cover sentence
 * using U+200B, U+200C, U+200D, and U+2060 (2 bits per invisible char).
 */

const ZW_CHARS = ["\u200b", "\u200c", "\u200d", "\u2060"];
const ZW_MAP = new Map(ZW_CHARS.map((c, i) => [c, i]));

export function encodeGhost(bytes, coverText = "") {
  const visible = (coverText || "").trim() || "omw home now, ttyl!";
  let invisible = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    invisible += ZW_CHARS[(b >> 6) & 0x03];
    invisible += ZW_CHARS[(b >> 4) & 0x03];
    invisible += ZW_CHARS[(b >> 2) & 0x03];
    invisible += ZW_CHARS[b & 0x03];
  }

  // Tuck invisible stream right after the first space so it's harder to trim
  const spaceIdx = visible.indexOf(" ");
  if (spaceIdx !== -1) {
    return (
      visible.slice(0, spaceIdx + 1) + invisible + visible.slice(spaceIdx + 1)
    );
  }
  return visible + invisible;
}

export function looksLikeGhost(text) {
  let count = 0;
  for (const ch of text) {
    if (ZW_MAP.has(ch)) count++;
  }
  return count >= 40 && count % 4 === 0;
}

export function decodeGhost(text) {
  const crumbs = [];
  for (const ch of text) {
    const val = ZW_MAP.get(ch);
    if (val !== undefined) crumbs.push(val);
  }
  if (crumbs.length === 0) {
    throw new Error(
      "No invisible Ghost Text found (your chat app may have stripped it)."
    );
  }
  if (crumbs.length % 4 !== 0) {
    throw new Error("Ghost Text was partially cut off.");
  }
  const out = new Uint8Array(crumbs.length / 4);
  for (let i = 0; i < out.length; i++) {
    const j = i * 4;
    out[i] =
      (crumbs[j] << 6) |
      (crumbs[j + 1] << 4) |
      (crumbs[j + 2] << 2) |
      crumbs[j + 3];
  }
  return out;
}
