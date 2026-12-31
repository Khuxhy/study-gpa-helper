/**
 * Mode 3: Boring Cover Text (Compact 20-bit Mad-Libs Steganography)
 * Encodes 20 bits (2.5 bytes) per mundane sentence across 3 themes (32 choices x 4 slots),
 * cutting Boring Cover Text length by >50%, with full v1 (16-bit) decode fallback.
 */

const THEMES = {
  study: {
    label: "College Study Notes",
    slots: [
      [
        "Did you check", "Wait, did you read", "I just reviewed", "Still need to finish",
        "Quick question on", "Prof just posted", "Can you send", "Let's go over",
        "Don't forget about", "I'm highlighting", "Almost done with", "Barely started",
        "Need help on", "Compare notes for", "Double check", "Skimming through",
        "Anyone finished", "Trying to understand", "Just uploaded", "Saved a copy of",
        "Reading through", "Making flashcards for", "Confused about", "Printed out",
        "Went back to", "Highlighting key parts of", "Re-reading", "Summarizing",
        "Just downloaded", "Working through", "Quickly checking", "Stuck on",
      ],
      [
        "chapter 3", "chapter 4", "chapter 5", "chapter 6",
        "week 2", "week 7", "unit 1", "unit 2",
        "module A", "module B", "lecture 8", "lecture 9",
        "quiz 2", "lab 3", "the study guide", "the practice sheet",
        "chapter 7", "chapter 8", "week 3", "week 4",
        "unit 3", "unit 4", "module C", "lecture 10",
        "quiz 3", "lab 4", "the syllabus", "the rubric",
        "section 2", "part B", "the slide deck", "the problem set",
      ],
      [
        "bio slides", "chem notes", "econ graphs", "math problems",
        "history reading", "psych flashcards", "stats formulas", "calc worksheet",
        "physics handout", "lit essay", "CS homework", "vocab list",
        "case study", "review packet", "syllabus dates", "group outline",
        "lab report", "reading summary", "quiz prep", "exam sheet",
        "lecture recording", "class notes", "homework draft", "project brief",
        "data table", "study doc", "term paper", "citation list",
        "formula sheet", "sample questions", "mock test", "midterm guide",
      ],
      [
        "before Friday", "before Monday", "for tomorrow", "after class",
        "by tonight", "this weekend", "before the quiz", "for the midterm",
        "at the library", "in study hall", "on Canvas", "in Google Docs",
        "with the TA", "for extra credit", "before lab", "right after lunch",
        "before Tuesday", "before Thursday", "by 5pm", "later tonight",
        "in the morning", "after lecture", "before finals", "with our group",
        "on Blackboard", "in Notion", "at the cafe", "before noon",
        "for the seminar", "over the break", "by Wednesday", "this evening",
      ],
    ],
  },
  grocery: {
    label: "Errands & Groceries",
    slots: [
      [
        "Grabbed", "Picked up", "Still need", "Forgot to buy",
        "Check if we have", "Adding", "Almost out of", "We should restock",
        "Found cheap", "Got extra", "Need more", "Looking for",
        "Put down", "Remembered", "Dropped off", "Saved coupon for",
        "Ordered", "Left a note for", "Just ran out of", "Tossed in",
        "Checking prices for", "Swapped out", "Picked the last", "Doubled up on",
        "Bought two of", "Skipped", "Replaced", "Found fresh",
        "Packed", "Added extra", "Need to return", "Finished the",
      ],
      [
        "oat milk", "almond milk", "greek yogurt", "frozen berries",
        "brown rice", "pasta sauce", "olive oil", "cold brew",
        "granola bars", "garlic bread", "sparkling water", "cheddar slices",
        "tortilla chips", "peanut butter", "paper towels", "dish soap",
        "sourdough", "avocados", "iced tea", "cream cheese",
        "cherry tomatoes", "protein bars", "apple juice", "frozen pizza",
        "bagels", "hummus", "laundry pods", "trash bags",
        "olive tapenade", "green tea", "honeycrisp apples", "baby spinach",
      ],
      [
        "from Trader Joe's", "from Target", "from Costco", "at Aldi",
        "at Whole Foods", "at the corner store", "down the street", "near campus",
        "on the way back", "before closing", "for the week", "for dinner",
        "for meal prep", "in the pantry", "on the top shelf", "in the fridge",
        "from Walmart", "from Safeway", "at the market", "near the gym",
        "by the checkout", "on aisle 4", "for breakfast", "for snacks",
        "in the freezer", "on the counter", "for the weekend", "with the receipt",
        "from the bakery", "from the deli", "at the pharmacy", "by the exit",
      ],
      [
        "today", "tonight", "this morning", "this afternoon",
        "later on", "after errands", "before traffic", "on sale",
        "with rewards", "two packs", "one carton", "the big box",
        "the store brand", "if it's fresh", "when I'm out", "by 6pm",
        "tomorrow", "early morning", "after work", "before dinner",
        "with cash back", "three bags", "a small jar", "the organic one",
        "the family size", "if it's in stock", "on the way home", "by 8pm",
        "after class", "before noon", "this weekend", "if needed",
      ],
    ],
  },
  corp: {
    label: "Corporate Jargon",
    slots: [
      [
        "Let's circle back on", "Need to align", "Following up on", "Quick sync regarding",
        "Please review", "Sharing updates on", "Let's prioritize", "Flagging",
        "Action item for", "Looping you into", "Touching base on", "Revising",
        "Finalizing", "Drafting notes for", "Tracking", "Double-checking",
        "Revisit", "Escalating", "Kicking off", "Wrapping up",
        "Greenlighting", "Documenting", "Scoping out", "Streamlining",
        "Unblocking", "Polishing", "Archiving", "Auditing",
        "Benchmarking", "Consolidating", "Signing off on", "Syncing on",
      ],
      [
        "the Q1", "the Q2", "the Q3", "the Q4",
        "the weekly", "the monthly", "the client", "the internal",
        "the ops", "the product", "the budget", "the sprint",
        "the onboarding", "the stakeholder", "the vendor", "the compliance",
        "the annual", "the cross-team", "the partner", "the legal",
        "the growth", "the design", "the eng", "the support",
        "the analytics", "the security", "the release", "the hiring",
        "the retention", "the billing", "the pilot", "the exec",
      ],
      [
        "deliverable deck", "roadmap doc", "metrics sheet", "status tracker",
        "timeline", "KPI summary", "workflow", "audit log",
        "briefing", "action plan", "handoff notes", "backlog",
        "sync agenda", "proposal", "checklist", "recap email",
        "retrospective", "rollout plan", "budget memo", "risk register",
        "architecture doc", "QA report", "vendor brief", "launch tracker",
        "OKR sheet", "feedback form", "policy update", "scope doc",
        "sprint board", "postmortem", "sign-off sheet", "slide deck",
      ],
      [
        "by EOD", "before standup", "for leadership", "ahead of Friday",
        "per our last call", "in Slack", "via Notion", "as discussed",
        "when you have bandwidth", "for sign-off", "to keep momentum", "for visibility",
        "next sprint", "on the shared drive", "with the team", "ASAP",
        "by EOW", "before noon", "for the board", "ahead of Monday",
        "per the thread", "in Teams", "via email", "as agreed",
        "once approved", "for alignment", "to stay on track", "for context",
        "this quarter", "in Confluence", "with legal", "right away",
      ],
    ],
  },
};

const CASUAL_CLOSERS = [
  "thx", "lmk", "pls", "ok", "btw", "ty", "fyi", "tysm",
  "alr", "kk", "cool", "bet", "np", "gotcha", "yay", "ugh",
  "lol", "haha", "rip", "oof", "same", "true", "ikr", "fr",
  "lowkey", "honestly", "wait", "anyway", "so yeah", "nvm", "brb", "ttyl",
];

const VALID_MAGICS = new Set([0xb0, 0xb1, 0xb2, 0xb3, 0xb4, 0xc1, 0xc2, 0xd1, 0xd2]);

export function getCoverThemes() {
  return Object.entries(THEMES).map(([id, t]) => ({ id, label: t.label }));
}

export function encodeCover(bytes, themeId = "study") {
  const theme = THEMES[themeId] || THEMES.study;
  const totalBits = 2 + bytes.length * 8;
  const sentenceCount = Math.ceil(totalBits / 25);
  const extraBits = sentenceCount * 25 - totalBits;
  const dropBytes = Math.floor(extraBits / 8); // 0, 1, 2, or 3

  const bits = [(dropBytes >> 1) & 1, dropBytes & 1];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) bits.push((bytes[i] >> b) & 1);
  }
  while (bits.length < sentenceCount * 25) bits.push(0);

  const sentences = [];
  for (let i = 0; i < sentenceCount; i++) {
    const base = i * 25;
    const read5 = (offset) => {
      let val = 0;
      for (let b = 0; b < 5; b++) val = (val << 1) | bits[base + offset + b];
      return val;
    };
    const s = [
      theme.slots[0][read5(0)],
      theme.slots[1][read5(5)],
      theme.slots[2][read5(10)],
      theme.slots[3][read5(15)],
      CASUAL_CLOSERS[read5(20)],
    ].join(" ");
    sentences.push(s + ".");
  }
  return sentences.join(" ");
}

function parseSentences(sentences, theme, maxOptions, useCloser = false) {
  const parsed = [];
  const slotCount = useCloser ? 5 : 4;
  for (const rawSentence of sentences) {
    let rest = rawSentence.trim();
    if (!rest) continue;
    const indices = [];
    for (let slotIdx = 0; slotIdx < slotCount; slotIdx++) {
      const options =
        slotIdx === 4 ? CASUAL_CLOSERS : theme.slots[slotIdx].slice(0, maxOptions);
      let matchedIdx = -1;
      let matchedLen = -1;
      for (let idx = 0; idx < options.length; idx++) {
        const opt = options[idx];
        if (
          rest.startsWith(opt) &&
          (rest.length === opt.length || rest[opt.length] === " ")
        ) {
          if (opt.length > matchedLen) {
            matchedIdx = idx;
            matchedLen = opt.length;
          }
        }
      }
      if (matchedIdx === -1) return null;
      indices.push(matchedIdx);
      rest = rest.slice(matchedLen).trimStart();
    }
    if (rest.length !== 0) return null;
    parsed.push(indices);
  }
  return parsed;
}

function tryDecodeV3(sentences, theme) {
  const parsed = parseSentences(sentences, theme, 32, true);
  if (!parsed || parsed.length === 0) return null;
  const bits = [];
  for (const indices of parsed) {
    for (const idx of indices) {
      for (let b = 4; b >= 0; b--) bits.push((idx >> b) & 1);
    }
  }
  const dropBytes = (bits[0] << 1) | bits[1];
  const payloadBits = bits.slice(2);
  const byteCount = Math.floor(payloadBits.length / 8) - dropBytes;
  if (byteCount < 5) return null;
  const out = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | payloadBits[i * 8 + b];
    out[i] = val;
  }
  return VALID_MAGICS.has(out[0]) ? out : null;
}

function tryDecodeV2(sentences, theme) {
  const parsed = parseSentences(sentences, theme, 32, false);
  if (!parsed || parsed.length === 0) return null;
  const bits = [];
  for (const indices of parsed) {
    for (const idx of indices) {
      for (let b = 4; b >= 0; b--) bits.push((idx >> b) & 1);
    }
  }
  const dropBytes = (bits[0] << 1) | bits[1];
  const payloadBits = bits.slice(2);
  const byteCount = Math.floor(payloadBits.length / 8) - dropBytes;
  if (byteCount < 5) return null;
  const out = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | payloadBits[i * 8 + b];
    out[i] = val;
  }
  return VALID_MAGICS.has(out[0]) ? out : null;
}

function tryDecodeV1(sentences, theme) {
  const parsed = parseSentences(sentences, theme, 16, false);
  if (!parsed || parsed.length < 2) return null;
  const bytes = [];
  for (const nibbles of parsed) {
    bytes.push((nibbles[0] << 4) | nibbles[1]);
    bytes.push((nibbles[2] << 4) | nibbles[3]);
  }
  const declaredLen = (bytes[0] << 8) | bytes[1];
  const body = bytes.slice(2);
  if (declaredLen > body.length || declaredLen < 10) return null;
  const out = new Uint8Array(body.slice(0, declaredLen));
  return VALID_MAGICS.has(out[0]) ? out : null;
}

export function looksLikeCover(text) {
  try {
    decodeCover(text);
    return true;
  } catch {
    return false;
  }
}

export function decodeCover(text) {
  const sentences = text
    .split(".")
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length < 2) {
    throw new Error("Not enough cover sentences to decode.");
  }
  for (const [themeId, theme] of Object.entries(THEMES)) {
    const v3 = tryDecodeV3(sentences, theme);
    if (v3) return { bytes: v3, themeId };
  }
  for (const [themeId, theme] of Object.entries(THEMES)) {
    const v2 = tryDecodeV2(sentences, theme);
    if (v2) return { bytes: v2, themeId };
  }
  for (const [themeId, theme] of Object.entries(THEMES)) {
    const v1 = tryDecodeV1(sentences, theme);
    if (v1) return { bytes: v1, themeId };
  }
  throw new Error("Text does not match any Boring Cover template.");
}
