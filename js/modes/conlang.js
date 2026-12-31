/**
 * Mode 1: Fictional Language ("Zep-Zap" Conlang)
 * Compact v2: 10 bits per word (1,024-word vocab per dialect) + v1 (8-bit, 256-word) decode fallback.
 */

function buildVocab(onsets, middles, codas, count, heroOverrides = []) {
  const seen = new Set(heroOverrides);
  const list = [...heroOverrides];
  for (const o of onsets) {
    for (const m of middles) {
      for (const c of codas) {
        const word = `${o}${m}${c}`;
        if (!seen.has(word)) {
          seen.add(word);
          list.push(word);
          if (list.length === count) return list;
        }
      }
    }
  }
  return list;
}

const DIALECTS = {
  alien: {
    label: "Alien Gibberish",
    vocabV1: buildVocab(
      ["z", "v", "k", "bl", "gl", "kr", "tr", "qu", "m", "n", "f", "p", "w", "y", "x", "dr"],
      ["e", "a", "o", "i"],
      ["p", "x", "k", "m", "rb", "z", "t", "n"],
      256,
      ["zep", "zap", "zop", "vrop", "blorp", "glorb", "kex", "mora", "quaz", "trok"]
    ),
    vocabV2: buildVocab(
      ["z", "v", "k", "bl", "gl", "kr", "tr", "qu", "m", "n", "f", "p", "w", "y", "x", "dr", "pl", "fr"],
      ["e", "a", "o", "i", "u"],
      ["p", "x", "k", "m", "rb", "z", "t", "n", "l", "s", "g", "d"],
      1024,
      ["zep", "zap", "zop", "vrop", "blorp", "glorb", "kex", "mora", "quaz", "trok"]
    ),
  },
  goblin: {
    label: "Simlish / Goblin",
    vocabV1: buildVocab(
      ["s", "d", "n", "ch", "sn", "gr", "b", "w", "sh", "pl", "fr", "gl", "sk", "br", "th", "kl"],
      ["u", "a", "oo", "i"],
      ["l", "g", "b", "m", "k", "f", "p", "z"],
      256,
      ["sul", "dag", "noob", "chum", "snik", "grak", "boof", "wump", "shmee", "blarg"]
    ),
    vocabV2: buildVocab(
      ["s", "d", "n", "ch", "sn", "gr", "b", "w", "sh", "pl", "fr", "gl", "sk", "br", "th", "kl", "cr", "fl"],
      ["u", "a", "oo", "i", "e"],
      ["l", "g", "b", "m", "k", "f", "p", "z", "t", "n", "x", "d"],
      1024,
      ["sul", "dag", "noob", "chum", "snik", "grak", "boof", "wump", "shmee", "blarg"]
    ),
  },
};

const REVERSE_V1 = Object.fromEntries(
  Object.entries(DIALECTS).map(([k, d]) => [
    k,
    new Map(d.vocabV1.map((w, i) => [w, i])),
  ])
);

const REVERSE_V2 = Object.fromEntries(
  Object.entries(DIALECTS).map(([k, d]) => [
    k,
    new Map(d.vocabV2.map((w, i) => [w, i])),
  ])
);

const PUNCT_MARKS = ["!", ",", "?", "...", "!"];
const VALID_MAGICS = new Set([0xb0, 0xb1, 0xb2, 0xb3, 0xb4, 0xc1, 0xc2, 0xd1, 0xd2]);

export function getConlangDialects() {
  return Object.entries(DIALECTS).map(([id, d]) => ({ id, label: d.label }));
}

export function encodeConlang(bytes, dialectId = "alien") {
  const dialect = DIALECTS[dialectId] || DIALECTS.alien;
  const totalBits = 1 + bytes.length * 8;
  const wordCount = Math.ceil(totalBits / 10);
  const extraBits = wordCount * 10 - totalBits;
  const dropLastByte = extraBits >= 8 ? 1 : 0;

  const bits = [dropLastByte];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) bits.push((bytes[i] >> b) & 1);
  }
  while (bits.length < wordCount * 10) bits.push(0);

  const words = [];
  for (let i = 0; i < wordCount; i++) {
    let idx = 0;
    for (let b = 0; b < 10; b++) {
      idx = (idx << 1) | bits[i * 10 + b];
    }
    let w = dialect.vocabV2[idx];
    if (i === 0) {
      w = w.charAt(0).toUpperCase() + w.slice(1);
    } else if (i % 6 === 5 && i < wordCount - 1) {
      w += PUNCT_MARKS[i % PUNCT_MARKS.length];
    }
    words.push(w);
  }
  return words.join(" ") + "!";
}

function decodeV2Tokens(tokens, map) {
  const bits = [];
  for (const t of tokens) {
    const idx = map.get(t);
    if (idx === undefined) return null;
    for (let b = 9; b >= 0; b--) bits.push((idx >> b) & 1);
  }
  const dropLast = bits[0];
  const payloadBits = bits.slice(1);
  const byteCount = Math.floor(payloadBits.length / 8) - dropLast;
  if (byteCount < 5) return null;
  const out = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | payloadBits[i * 8 + b];
    out[i] = val;
  }
  return out;
}

export function looksLikeConlang(text) {
  const tokens = tokenizeConlang(text);
  if (tokens.length < 5) return false;
  for (const map of Object.values(REVERSE_V2)) {
    if (tokens.every((t) => map.has(t))) return true;
  }
  for (const map of Object.values(REVERSE_V1)) {
    if (tokens.every((t) => map.has(t))) return true;
  }
  return false;
}

export function decodeConlang(text) {
  const tokens = tokenizeConlang(text);
  if (tokens.length === 0) {
    throw new Error("No fictional words found.");
  }

  // Try v2 (10-bit) first
  for (const [dialectId, map] of Object.entries(REVERSE_V2)) {
    if (tokens.every((t) => map.has(t))) {
      const bytes = decodeV2Tokens(tokens, map);
      if (bytes && VALID_MAGICS.has(bytes[0])) {
        return { bytes, dialectId };
      }
    }
  }

  // Backwards-compatible v1 (8-bit) fallback
  for (const [dialectId, map] of Object.entries(REVERSE_V1)) {
    if (tokens.every((t) => map.has(t))) {
      const out = new Uint8Array(tokens.length);
      for (let i = 0; i < tokens.length; i++) out[i] = map.get(tokens[i]);
      if (out.length >= 6 && VALID_MAGICS.has(out[0])) {
        return { bytes: out, dialectId };
      }
    }
  }

  throw new Error("Words don't match any Zapper dialect.");
}

function tokenizeConlang(text) {
  return text
    .toLowerCase()
    .replace(/[.,!?…]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
