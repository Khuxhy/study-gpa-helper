/**
 * ZAPPER! Main Application Controller (100% RAM-Only, Zero Persistence)
 */

import { encryptMessage, decryptMessage } from "./crypto.js";
import {
  getConlangDialects,
  encodeConlang,
  decodeConlang,
  looksLikeConlang,
} from "./modes/conlang.js";
import { encodeEmoji, decodeEmoji, looksLikeEmoji } from "./modes/emoji.js";
import {
  getCoverThemes,
  encodeCover,
  decodeCover,
  looksLikeCover,
} from "./modes/cover.js";
import { encodeGhost, decodeGhost, looksLikeGhost } from "./modes/ghost.js";
import { initCalculator } from "./calculator.js";

// Set to false if you want Zapper! to open directly without the StudyCalc disguise
const START_IN_DISGUISE = true;
const AUTO_WIPE_SECONDS = 30;

const state = {
  direction: "encode", // "encode" | "decode"
  mode: "conlang", // "conlang" | "emoji" | "cover" | "ghost"
  wipeInterval: null,
  wipeRemaining: 0,
};

const el = {
  comicToast: document.getElementById("comicToast"),
  studyView: document.getElementById("studyView"),
  zapperView: document.getElementById("zapperView"),
  panicBtn: document.getElementById("panicBtn"),
  tabEncode: document.getElementById("tabEncode"),
  tabDecode: document.getElementById("tabDecode"),
  secretKey: document.getElementById("secretKey"),
  toggleKeyVis: document.getElementById("toggleKeyVis"),
  encodeControls: document.getElementById("encodeControls"),
  decodeBanner: document.getElementById("decodeBanner"),
  modeGrid: document.getElementById("modeGrid"),
  subOptionConlang: document.getElementById("subOptionConlang"),
  subOptionCover: document.getElementById("subOptionCover"),
  subOptionGhost: document.getElementById("subOptionGhost"),
  dialectSelect: document.getElementById("dialectSelect"),
  coverThemeSelect: document.getElementById("coverThemeSelect"),
  ghostCoverInput: document.getElementById("ghostCoverInput"),
  decoyDrawer: document.getElementById("decoyDrawer"),
  decoyKey: document.getElementById("decoyKey"),
  decoyMessage: document.getElementById("decoyMessage"),
  inputLabel: document.getElementById("inputLabel"),
  mainInput: document.getElementById("mainInput"),
  pasteBtn: document.getElementById("pasteBtn"),
  runBtn: document.getElementById("runBtn"),
  wipeBtn: document.getElementById("wipeBtn"),
  outputLabel: document.getElementById("outputLabel"),
  outputBox: document.getElementById("outputBox"),
  copyBtn: document.getElementById("copyBtn"),
  wipeTimerBadge: document.getElementById("wipeTimerBadge"),
  statusMeta: document.getElementById("statusMeta"),
  bagiraBtn: document.getElementById("bagiraBtn"),
  bagiraSpeech: document.getElementById("bagiraSpeech"),
};

function showToast(text) {
  el.comicToast.textContent = text;
  el.comicToast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    el.comicToast.classList.add("hidden");
  }, 1300);
}

function populateSelects() {
  getConlangDialects().forEach((d) => {
    const opt = document.createElement("option");
    opt.value = d.id;
    opt.textContent = d.label;
    el.dialectSelect.appendChild(opt);
  });
  getCoverThemes().forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.label;
    el.coverThemeSelect.appendChild(opt);
  });
}

function setDirection(dir) {
  state.direction = dir;
  el.tabEncode.classList.toggle("active", dir === "encode");
  el.tabDecode.classList.toggle("active", dir === "decode");
  el.encodeControls.classList.toggle("hidden", dir === "decode");
  el.decodeBanner.classList.toggle("hidden", dir === "encode");

  if (dir === "encode") {
    el.inputLabel.textContent = "SAY IT (Secret Message)";
    el.mainInput.placeholder = "Type your secret here...";
    el.runBtn.textContent = "ZAP IT!";
    el.outputLabel.textContent = "READY TO PASTE";
  } else {
    el.inputLabel.textContent = "PASTE WHAT THEY SENT";
    el.mainInput.placeholder = "Paste Zep-Zap, Emojis, Boring Text, or Ghost Text...";
    el.runBtn.textContent = "CRACK IT!";
    el.outputLabel.textContent = "DECODED SECRET";
  }
  el.mainInput.value = "";
  clearOutputOnly();
}

function setMode(mode) {
  state.mode = mode;
  el.modeGrid.querySelectorAll(".mode-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });
  el.subOptionConlang.classList.toggle("hidden", mode !== "conlang");
  el.subOptionCover.classList.toggle("hidden", mode !== "cover");
  el.subOptionGhost.classList.toggle("hidden", mode !== "ghost");
}

function clearOutputOnly() {
  stopAutoWipe();
  el.outputBox.textContent = "Your translated message will pop up here...";
  el.outputBox.classList.add("placeholder");
  el.statusMeta.classList.add("hidden");
  el.statusMeta.classList.remove("error");
  el.statusMeta.textContent = "";
}

function wipeAll(silent = false) {
  stopAutoWipe();
  el.secretKey.value = "";
  el.secretKey.type = "password";
  el.mainInput.value = "";
  el.ghostCoverInput.value = "";
  el.decoyKey.value = "";
  el.decoyMessage.value = "";
  el.decoyDrawer.open = false;
  clearOutputOnly();
  if (!silent) showToast("POOF!");
}

function stopAutoWipe() {
  clearInterval(state.wipeInterval);
  state.wipeInterval = null;
  el.wipeTimerBadge.classList.add("hidden");
}

function startAutoWipe() {
  stopAutoWipe();
  state.wipeRemaining = AUTO_WIPE_SECONDS;
  el.wipeTimerBadge.textContent = `${state.wipeRemaining}s`;
  el.wipeTimerBadge.classList.remove("hidden");

  state.wipeInterval = setInterval(() => {
    state.wipeRemaining -= 1;
    if (state.wipeRemaining <= 0) {
      wipeAll(true);
      showToast("AUTO-WIPED!");
      return;
    }
    el.wipeTimerBadge.textContent = `${state.wipeRemaining}s`;
  }, 1000);
}

function autoDetectDecodeBytes(rawText) {
  if (looksLikeGhost(rawText)) {
    return { bytes: decodeGhost(rawText), detected: "Ghost Text" };
  }
  if (looksLikeEmoji(rawText)) {
    return { bytes: decodeEmoji(rawText), detected: "Emoji Salad" };
  }
  if (looksLikeConlang(rawText)) {
    const res = decodeConlang(rawText);
    return { bytes: res.bytes, detected: `Zep-Zap (${res.dialectId})` };
  }
  if (looksLikeCover(rawText)) {
    const res = decodeCover(rawText);
    return { bytes: res.bytes, detected: `Boring Cover (${res.themeId})` };
  }
  throw new Error(
    "Couldn't recognize format. Make sure you copied the entire message!"
  );
}

async function handleRun() {
  el.statusMeta.classList.add("hidden");
  el.statusMeta.classList.remove("error");

  try {
    const key = el.secretKey.value;
    const input = el.mainInput.value;

    if (state.direction === "encode") {
      const decoyOptions = {
        enabled:
          el.decoyDrawer.open &&
          el.decoyKey.value.trim().length > 0 &&
          el.decoyMessage.value.trim().length > 0,
        passphrase: el.decoyKey.value,
        message: el.decoyMessage.value,
      };
      const envelope = await encryptMessage(input, key, decoyOptions);

      let output = "";
      if (state.mode === "conlang") {
        output = encodeConlang(envelope, el.dialectSelect.value);
      } else if (state.mode === "emoji") {
        output = encodeEmoji(envelope);
      } else if (state.mode === "cover") {
        output = encodeCover(envelope, el.coverThemeSelect.value);
      } else if (state.mode === "ghost") {
        output = encodeGhost(envelope, el.ghostCoverInput.value);
      }

      el.outputBox.textContent = output;
      el.outputBox.classList.remove("placeholder");
      el.statusMeta.textContent =
        state.mode === "ghost"
          ? `HIDDEN inside "${(el.ghostCoverInput.value || "").trim() || "omw home now, ttyl!"}"`
          : `LOCKED in ${state.mode.toUpperCase()} (${envelope.length} bytes)`;
      el.statusMeta.classList.remove("hidden");
      showToast("ZAP!");
      startAutoWipe();
    } else {
      if (!input.trim()) throw new Error("Paste the message you received first!");
      const { bytes, detected } = autoDetectDecodeBytes(input);
      const { text, isDecoy } = await decryptMessage(bytes, key);

      el.outputBox.textContent = text;
      el.outputBox.classList.remove("placeholder");
      el.statusMeta.textContent = isDecoy
        ? `DECOY unlocked (${detected})`
        : `CRACKED from ${detected}`;
      el.statusMeta.classList.remove("hidden");
      showToast("DECODED!");
      startAutoWipe();
    }
  } catch (err) {
    el.statusMeta.textContent = `ERROR: ${err.message}`;
    el.statusMeta.classList.remove("hidden");
    el.statusMeta.classList.add("error");
  }
}

function enterZapper() {
  el.studyView.classList.add("hidden");
  el.zapperView.classList.remove("hidden");
  showToast("UNLOCKED!");
}

function triggerPanic() {
  wipeAll(true);
  el.zapperView.classList.add("hidden");
  el.studyView.classList.remove("hidden");
  showToast("POOF!");
}

function init() {
  populateSelects();
  const calc = initCalculator(enterZapper);

  if (!START_IN_DISGUISE) {
    el.studyView.classList.add("hidden");
    el.zapperView.classList.remove("hidden");
  }

  el.tabEncode.addEventListener("click", () => setDirection("encode"));
  el.tabDecode.addEventListener("click", () => setDirection("decode"));

  el.modeGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-pill");
    if (btn) setMode(btn.dataset.mode);
  });

  el.toggleKeyVis.addEventListener("click", () => {
    const isHidden = el.secretKey.type === "password";
    el.secretKey.type = isHidden ? "text" : "password";
    el.toggleKeyVis.textContent = isHidden ? "HIDE" : "SHOW";
  });

  el.runBtn.addEventListener("click", handleRun);
  el.wipeBtn.addEventListener("click", () => {
    wipeAll(false);
    if (el.bagiraSpeech) el.bagiraSpeech.textContent = "poof!";
  });
  el.panicBtn.addEventListener("click", () => {
    calc.reset();
    triggerPanic();
  });

  if (el.bagiraBtn && el.bagiraSpeech) {
    const lines = ["mrrp!", "purr~", "bagira guards secrets", "zep zap!", "meow?"];
    let idx = 0;
    el.bagiraBtn.addEventListener("click", () => {
      el.bagiraSpeech.textContent = lines[idx % lines.length];
      idx += 1;
    });
  }

  el.copyBtn.addEventListener("click", async () => {
    if (el.outputBox.classList.contains("placeholder")) return;
    try {
      await navigator.clipboard.writeText(el.outputBox.textContent);
      showToast("COPIED!");
    } catch {
      showToast("COPY MANUALLY");
    }
  });

  el.pasteBtn.addEventListener("click", async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        el.mainInput.value = clip;
        showToast("PASTED!");
      }
    } catch {
      showToast("PASTE MANUALLY");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.zapperView.classList.contains("hidden")) {
      calc.reset();
      triggerPanic();
    }
  });
}

init();
