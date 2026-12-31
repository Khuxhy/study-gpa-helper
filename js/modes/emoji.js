/**
 * Mode 2: Emoji Salad (Compact 9-bit / 512-Emoji Encoding)
 * Uses 512 clean single-codepoint emojis (9 bits per emoji) with v1 (256-emoji) decode fallback.
 */

// 256 original v1 emojis + 256 additional clean single-codepoint emojis = 512 total
const EMOJIS_V1 = [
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

const EMOJIS_EXTRA = [
  "🥙","🧆","🥗","🥘","🍝","🍜","🍲","🍛","🍣","🍱","🥟","🍤","🍙","🍚","🍘","🍥",
  "🥠","🥮","🍢","🍡","🍧","🍨","🍦","🥧","🧁","🍰","🎂","🍮","🍭","🍬","🍫","🍿",
  "🍩","🍪","🌰","🥜","🍯","🥛","🍼","☕","🍵","🧃","🥤","🍶","🍺","🍻","🥂","🍷",
  "🥃","🍸","🍹","🧉","🍾","🧊","🥄","🍴","🍽","🥣","🥡","🥢","🧂","⚽","🏀","🏈",
  "⚾","🥎","🎾","🏐","🏉","🥏","🎱","🪀","🏓","🏸","🏒","🏑","🥍","🏏","🥅","⛳",
  "🪁","🏹","🎣","🤿","🥊","🥋","🎽","🛹","🛷","⛸","🥌","🎿","🎯","🎮","🕹","🎲",
  "🧩","🧸","♠","♥","♦","♣","♟","🃏","🀄","🎴","🎭","🎨","🧵","🧶","👓","🕶",
  "🥽","🥼","🦺","👔","👕","👖","🧣","🧤","🧥","🧦","👗","👘","🥻","🩱","🩲","🩳",
  "👙","👚","👛","👜","👝","🎒","👞","👟","🥾","🥿","👠","👡","🩰","👢","👑","👒",
  "🎩","🎓","🧢","⛑","💄","💍","💎","🔇","🔈","🔉","🔊","📢","📣","📯","🔔","🔕",
  "🎼","🎵","🎶","🎤","🎧","📻","🎷","🎸","🎹","🎺","🎻","🪕","🥁","📱","📲","💻",
  "🖥","🖨","🖱","🖲","📸","💾","💿","📀","📼","📷","📹","🎥","📽","📞","☎","📺",
  "📟","📠","⏰","⏱","⏲","🕰","⏳","⌛","📡","🔋","🔌","💡","🔦","🕯","🧯","🛢",
  "💸","💵","💴","💶","💷","💰","💳","⚖","🔧","🔨","⚒","🛠","⛏","🔩","⚙","🧱",
  "⚙","🧱","⛓","🧲","🔫","💣","🧨","🔪","🗡","⚔","🛡","🚬","⚰","⚱","🏺","🔮",
  "📿","🧿","💈","⚗","🔭","🔬","🕳","💊","💉","🩸","🩹","🩺","🧬","🦠","🧫","🧪"
];

const EMOJIS_V2 = [...EMOJIS_V1, ...EMOJIS_EXTRA];
const V1_MAP = new Map(EMOJIS_V1.map((e, i) => [e, i]));
const V2_MAP = new Map(EMOJIS_V2.map((e, i) => [e, i]));
const VALID_MAGICS = new Set([0xb0, 0xb1, 0xb2, 0xb3, 0xb4, 0xc1, 0xc2, 0xd1, 0xd2]);

export function encodeEmoji(bytes) {
  const totalBits = 1 + bytes.length * 8;
  const count = Math.ceil(totalBits / 9);
  const extraBits = count * 9 - totalBits;
  const dropLastByte = extraBits >= 8 ? 1 : 0;

  const bits = [dropLastByte];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) bits.push((bytes[i] >> b) & 1);
  }
  while (bits.length < count * 9) bits.push(0);

  let out = "";
  for (let i = 0; i < count; i++) {
    let idx = 0;
    for (let b = 0; b < 9; b++) {
      idx = (idx << 1) | bits[i * 9 + b];
    }
    out += EMOJIS_V2[idx];
  }
  return out;
}

export function looksLikeEmoji(text) {
  const chars = [...text.trim()].filter((c) => !/\s/.test(c));
  if (chars.length < 5) return false;
  return chars.every((c) => V2_MAP.has(c));
}

function decodeV2(chars) {
  const bits = [];
  for (const ch of chars) {
    const idx = V2_MAP.get(ch);
    if (idx === undefined) throw new Error("Unknown emoji in message.");
    for (let b = 8; b >= 0; b--) bits.push((idx >> b) & 1);
  }
  const dropLast = bits[0];
  const payloadBits = bits.slice(1);
  const byteCount = Math.floor(payloadBits.length / 8) - dropLast;
  if (byteCount < 5) throw new Error("Message too short.");
  const out = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | payloadBits[i * 8 + b];
    out[i] = val;
  }
  return out;
}

export function decodeEmoji(text) {
  const chars = [...text.trim()].filter((c) => !/\s/.test(c));
  if (chars.length === 0) throw new Error("No emojis found.");

  // Try v2 (9-bit) first
  try {
    const v2 = decodeV2(chars);
    if (v2.length >= 5 && VALID_MAGICS.has(v2[0])) return v2;
  } catch {
    // Fallback to v1
  }

  // Backwards-compatible v1 (8-bit)
  if (chars.every((c) => V1_MAP.has(c))) {
    const out = new Uint8Array(chars.length);
    for (let i = 0; i < chars.length; i++) out[i] = V1_MAP.get(chars[i]);
    if (out.length >= 6 && VALID_MAGICS.has(out[0])) return out;
  }

  return decodeV2(chars);
}
