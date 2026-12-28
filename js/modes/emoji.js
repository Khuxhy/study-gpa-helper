/**
 * Mode 2: Emoji Salad (Base256)
 * Maps each byte (0..255) 1-to-1 to 256 clean, single-codepoint emojis
 * that survive copy-paste across iMessage, WhatsApp, Instagram, and Discord.
 */

// 256 distinct single-codepoint emojis (no ZWJ or variation-selector traps)
const EMOJIS = [
  "😀","😃","😄","😁","😆","😅","😂","🤣","😊","😇","🙂","🙃","😉","😌","😍","🥰",
  "😘","😗","😙","😚","😋","😛","😝","😜","🤪","🤨","🧐","🤓","😎","🥸","🤩","🥳",
  "😏","😒","😞","😔","😟","😕","🙁","😣","😖","😫","😩","🥺","😢","😭","😤","😠",
  "😡","🤬","🤯","😳","🥵","🥶","😱","😨","😰","😥","😓","🤗","🤔","🤭","🤫","🤥",
  "😶","😐","😑","😬","🙄","😯","😦","😧","😮","😲","🥱","😴","🤤","😪","😵","🤐",
  "🥴","🤢","🤮","🤧","😷","🤒","🤕","🤑","🤠","😈","👿","👹","👺","🤡","💩","👻",
  "💀","👽","👾","🤖","🎃","😺","😸","😹","😻","😼","😽","🙀","😿","😾","🐶","🐱",
  "🐭","🐹","🐰","🦊","🐻","🐼","🐨","🐯","🦁","🐮","🐷","🐸","🐵","🙈","🙉","🙊",
  "🐒","🐔","🐧","🐦","🐤","🐣","🐥","🦆","🦅","🦉","🦇","🐺","🐗","🐴","🦄","🐝",
  "🐛","🦋","🐌","🐞","🐜","🦟","🦗","🐢","🐍","🦎","🦖","🦕","🐙","🦑","🦐","🦞",
  "🦀","🐡","🐠","🐟","🐬","🐳","🐋","🦈","🐊","🐅","🐆","🦓","🦍","🦧","🐘","🦛",
  "🦏","🐪","🐫","🦒","🦘","🐃","🐂","🐄","🐎","🐖","🐏","🐑","🦙","🐐","🦌","🐕",
  "🐩","🐈","🐓","🦃","🦚","🦜","🦢","🦩","🕊","🐇","🦝","🦨","🦡","🦦","🦥","🐁",
  "🍎","🍐","🍊","🍋","🍌","🍉","🍇","🍓","🍈","🍒","🍑","🥭","🍍","🥥","🥝","🍅",
  "🥑","🥦","🥬","🥒","🌶","🌽","🥕","🧄","🧅","🥔","🍠","🥐","🥯","🍞","🥖","🥨",
  "🧀","🥚","🍳","🥞","🧇","🥓","🥩","🍗","🍖","🦴","🌭","🍔","🍟","🍕","🌮","🌯"
];

const EMOJI_MAP = new Map(EMOJIS.map((e, i) => [e, i]));

export function encodeEmoji(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += EMOJIS[bytes[i]];
  }
  return out;
}

export function looksLikeEmoji(text) {
  const chars = [...text.trim()].filter((c) => !/\s/.test(c));
  if (chars.length < 10) return false;
  return chars.every((c) => EMOJI_MAP.has(c));
}

export function decodeEmoji(text) {
  const chars = [...text.trim()].filter((c) => !/\s/.test(c));
  if (chars.length === 0) {
    throw new Error("No emojis found.");
  }
  const out = new Uint8Array(chars.length);
  for (let i = 0; i < chars.length; i++) {
    const val = EMOJI_MAP.get(chars[i]);
    if (val === undefined) {
      throw new Error("Unknown emoji in message.");
    }
    out[i] = val;
  }
  return out;
}
