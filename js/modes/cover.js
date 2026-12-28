/**
 * Mode 3: Boring Cover Text (Hide-in-Plain-Sight Mad-Libs Steganography)
 * Encodes 2 bytes (16 bits) per mundane sentence across 3 snooze-worthy themes.
 */

const THEMES = {
  study: {
    label: "College Study Notes",
    slots: [
      [
        "Did you check",
        "Wait, did you read",
        "I just reviewed",
        "Still need to finish",
        "Quick question on",
        "Prof just posted",
        "Can you send",
        "Let's go over",
        "Don't forget about",
        "I'm highlighting",
        "Almost done with",
        "Barely started",
        "Need help on",
        "Compare notes for",
        "Double check",
        "Skimming through",
      ],
      [
        "chapter 3",
        "chapter 4",
        "chapter 5",
        "chapter 6",
        "week 2",
        "week 7",
        "unit 1",
        "unit 2",
        "module A",
        "module B",
        "lecture 8",
        "lecture 9",
        "quiz 2",
        "lab 3",
        "the study guide",
        "the practice sheet",
      ],
      [
        "bio slides",
        "chem notes",
        "econ graphs",
        "math problems",
        "history reading",
        "psych flashcards",
        "stats formulas",
        "calc worksheet",
        "physics handout",
        "lit essay",
        "CS homework",
        "vocab list",
        "case study",
        "review packet",
        "syllabus dates",
        "group outline",
      ],
      [
        "before Friday",
        "before Monday",
        "for tomorrow",
        "after class",
        "by tonight",
        "this weekend",
        "before the quiz",
        "for the midterm",
        "at the library",
        "in study hall",
        "on Canvas",
        "in Google Docs",
        "with the TA",
        "for extra credit",
        "before lab",
        "right after lunch",
      ],
    ],
  },
  grocery: {
    label: "Errands & Groceries",
    slots: [
      [
        "Grabbed",
        "Picked up",
        "Still need",
        "Forgot to buy",
        "Check if we have",
        "Adding",
        "Almost out of",
        "We should restock",
        "Found cheap",
        "Got extra",
        "Need more",
        "Looking for",
        "Put down",
        "Remembered",
        "Dropped off",
        "Saved coupon for",
      ],
      [
        "oat milk",
        "almond milk",
        "greek yogurt",
        "frozen berries",
        "brown rice",
        "pasta sauce",
        "olive oil",
        "cold brew",
        "granola bars",
        "garlic bread",
        "sparkling water",
        "cheddar slices",
        "tortilla chips",
        "peanut butter",
        "paper towels",
        "dish soap",
      ],
      [
        "from Trader Joe's",
        "from Target",
        "from Costco",
        "at Aldi",
        "at Whole Foods",
        "at the corner store",
        "down the street",
        "near campus",
        "on the way back",
        "before closing",
        "for the week",
        "for dinner",
        "for meal prep",
        "in the pantry",
        "on the top shelf",
        "in the fridge",
      ],
      [
        "today",
        "tonight",
        "this morning",
        "this afternoon",
        "later on",
        "after errands",
        "before traffic",
        "on sale",
        "with rewards",
        "two packs",
        "one carton",
        "the big box",
        "the store brand",
        "if it's fresh",
        "when I'm out",
        "by 6pm",
      ],
    ],
  },
  corp: {
    label: "Corporate Jargon",
    slots: [
      [
        "Let's circle back on",
        "Need to align",
        "Following up on",
        "Quick sync regarding",
        "Please review",
        "Sharing updates on",
        "Let's prioritize",
        "Flagging",
        "Action item for",
        "Looping you into",
        "Touching base on",
        "Revising",
        "Finalizing",
        "Drafting notes for",
        "Tracking",
        "Double-checking",
      ],
      [
        "the Q1",
        "the Q2",
        "the Q3",
        "the Q4",
        "the weekly",
        "the monthly",
        "the client",
        "the internal",
        "the ops",
        "the product",
        "the budget",
        "the sprint",
        "the onboarding",
        "the stakeholder",
        "the vendor",
        "the compliance",
      ],
      [
        "deliverable deck",
        "roadmap doc",
        "metrics sheet",
        "status tracker",
        "timeline",
        "KPI summary",
        "workflow",
        "audit log",
        "briefing",
        "action plan",
        "handoff notes",
        "backlog",
        "sync agenda",
        "proposal",
        "checklist",
        "recap email",
      ],
      [
        "by EOD",
        "before standup",
        "for leadership",
        "ahead of Friday",
        "per our last call",
        "in Slack",
        "via Notion",
        "as discussed",
        "when you have bandwidth",
        "for sign-off",
        "to keep momentum",
        "for visibility",
        "next sprint",
        "on the shared drive",
        "with the team",
        "ASAP",
      ],
    ],
  },
};

export function getCoverThemes() {
  return Object.entries(THEMES).map(([id, t]) => ({ id, label: t.label }));
}

export function encodeCover(bytes, themeId = "study") {
  const theme = THEMES[themeId] || THEMES.study;
  // Prefix 2-byte length so odd byte counts round-trip cleanly
  const framed = new Uint8Array(2 + bytes.length + (bytes.length % 2));
  framed[0] = (bytes.length >> 8) & 0xff;
  framed[1] = bytes.length & 0xff;
  framed.set(bytes, 2);

  const sentences = [];
  for (let i = 0; i < framed.length; i += 2) {
    const b0 = framed[i];
    const b1 = framed[i + 1];
    const n0 = (b0 >> 4) & 0x0f;
    const n1 = b0 & 0x0f;
    const n2 = (b1 >> 4) & 0x0f;
    const n3 = b1 & 0x0f;
    const s = [
      theme.slots[0][n0],
      theme.slots[1][n1],
      theme.slots[2][n2],
      theme.slots[3][n3],
    ].join(" ");
    sentences.push(s + ".");
  }
  return sentences.join(" ");
}

function tryDecodeWithTheme(sentences, theme) {
  const bytes = [];
  for (const rawSentence of sentences) {
    let rest = rawSentence.trim();
    if (!rest) continue;
    const nibbles = [];
    for (let slotIdx = 0; slotIdx < 4; slotIdx++) {
      const options = theme.slots[slotIdx];
      // Match longest prefix first to avoid any ambiguity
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
      nibbles.push(matchedIdx);
      rest = rest.slice(matchedLen).trimStart();
    }
    if (rest.length !== 0) return null;
    bytes.push((nibbles[0] << 4) | nibbles[1]);
    bytes.push((nibbles[2] << 4) | nibbles[3]);
  }
  if (bytes.length < 2) return null;
  const declaredLen = (bytes[0] << 8) | bytes[1];
  const body = bytes.slice(2);
  if (declaredLen > body.length || declaredLen < 10) return null;
  return new Uint8Array(body.slice(0, declaredLen));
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
    const res = tryDecodeWithTheme(sentences, theme);
    if (res) return { bytes: res, themeId };
  }
  throw new Error("Text does not match any Boring Cover template.");
}
