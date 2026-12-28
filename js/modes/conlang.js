/**
 * Mode 1: Fictional Language ("Zapper Conlang")
 * Maps each byte (0..255) 1-to-1 to a unique pronounceable word in 3 fun dialects.
 */

function buildVocab(onsets, middles, codas, heroOverrides = []) {
  const seen = new Set(heroOverrides);
  const list = [...heroOverrides];
  for (const o of onsets) {
    for (const m of middles) {
      for (const c of codas) {
        const word = `${o}${m}${c}`;
        if (!seen.has(word)) {
          seen.add(word);
          list.push(word);
          if (list.length === 256) return list;
        }
      }
    }
  }
  return list;
}

const DIALECTS = {
  alien: {
    label: "Alien Gibberish",
    vocab: buildVocab(
      ["z", "v", "k", "bl", "gl", "kr", "tr", "qu", "m", "n", "f", "p", "w", "y", "x", "dr"],
      ["e", "a", "o", "i"],
      ["p", "x", "k", "m", "rb", "z", "t", "n"],
      ["zep", "zap", "zop", "vrop", "blorp", "glorb", "kex", "mora", "quaz", "trok"]
    ),
  },
  goblin: {
    label: "Simlish / Goblin",
    vocab: buildVocab(
      ["s", "d", "n", "ch", "sn", "gr", "b", "w", "sh", "pl", "fr", "gl", "sk", "br", "th", "kl"],
      ["u", "a", "oo", "i"],
      ["l", "g", "b", "m", "k", "f", "p", "z"],
      ["sul", "dag", "noob", "chum", "snik", "grak", "boof", "wump", "shmee", "blarg"]
    ),
  },
  brainrot: {
    label: "Gen-Z Brainrot",
    vocab: buildVocab(
      ["rizz", "skib", "gyat", "yeet", "slay", "buss", "drip", "vibe", "stan", "goat", "sus", "flex", "zonk", "boop", "oomf", "fr"],
      ["a", "o", "i", "u"],
      ["x", "z", "p", "k"],
      ["rizzlo", "skibbi", "yeetza", "slayko", "bussin", "dripzy", "vibra", "susko", "booply", "zonkax"]
    ),
  },
};

const REVERSE_MAPS = Object.fromEntries(
  Object.entries(DIALECTS).map(([key, { vocab }]) => {
    const map = new Map();
    vocab.forEach((w, idx) => map.set(w, idx));
    return [key, map];
  })
);

const PUNCT_MARKS = ["!", ",", "?", "...", "!"];

export function getConlangDialects() {
  return Object.entries(DIALECTS).map(([id, d]) => ({ id, label: d.label }));
}

export function encodeConlang(bytes, dialectId = "alien") {
  const dialect = DIALECTS[dialectId] || DIALECTS.alien;
  const words = [];
  for (let i = 0; i < bytes.length; i++) {
    let w = dialect.vocab[bytes[i]];
    // Add comic dialogue punctuation every few words (ignored during decode)
    if (i === 0) {
      w = w.charAt(0).toUpperCase() + w.slice(1);
    } else if (i % 6 === 5 && i < bytes.length - 1) {
      w += PUNCT_MARKS[i % PUNCT_MARKS.length];
    }
    words.push(w);
  }
  return words.join(" ") + "!";
}

export function looksLikeConlang(text) {
  const tokens = tokenizeConlang(text);
  if (tokens.length < 10) return false;
  for (const map of Object.values(REVERSE_MAPS)) {
    if (tokens.every((t) => map.has(t))) return true;
  }
  return false;
}

export function decodeConlang(text) {
  const tokens = tokenizeConlang(text);
  if (tokens.length === 0) {
    throw new Error("No fictional words found.");
  }
  for (const [dialectId, map] of Object.entries(REVERSE_MAPS)) {
    if (tokens.every((t) => map.has(t))) {
      const out = new Uint8Array(tokens.length);
      for (let i = 0; i < tokens.length; i++) {
        out[i] = map.get(tokens[i]);
      }
      return { bytes: out, dialectId };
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
