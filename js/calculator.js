/**
 * StudyCalc Disguise Controller
 * Working basic calculator + zero-memory secret unlock triggers:
 *   1) Type "777=" on the calculator
 *   2) Or triple-tap the "StudyCalc" sticker title
 */

const SECRET_PIN = "777";

export function initCalculator(onUnlock) {
  const display = document.getElementById("calcDisplay");
  const history = document.getElementById("calcHistory");
  const grid = document.getElementById("calcGrid");
  const logoBtn = document.getElementById("disguiseLogoBtn");

  let expr = "";
  let titleTaps = 0;
  let tapTimer = null;

  function render() {
    display.textContent = expr || "0";
  }

  function reset() {
    expr = "";
    history.textContent = "\u00a0";
    render();
  }

  function safeEval(input) {
    // Allow only digits, operators, decimal points, spaces, and %
    const cleaned = input.replace(/%/g, "/100");
    if (!/^[0-9+\-*/.()\s]+$/.test(cleaned)) {
      throw new Error("Invalid");
    }
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const res = fn();
    if (typeof res !== "number" || !Number.isFinite(res)) {
      throw new Error("Error");
    }
    return String(Math.round(res * 1e8) / 1e8);
  }

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const val = btn.dataset.val;
    const act = btn.dataset.act;

    if (act === "clear") {
      reset();
      return;
    }
    if (act === "back") {
      expr = expr.slice(0, -1);
      render();
      return;
    }
    if (act === "equals") {
      if (expr === SECRET_PIN) {
        reset();
        onUnlock();
        return;
      }
      if (!expr) return;
      try {
        history.textContent = expr + " =";
        expr = safeEval(expr);
        render();
      } catch {
        history.textContent = "\u00a0";
        display.textContent = "Error";
        expr = "";
      }
      return;
    }
    if (val) {
      if (expr.length < 24) {
        expr += val;
        render();
      }
    }
  });

  // Secret triple-tap on the "StudyCalc" sticker
  logoBtn.addEventListener("click", () => {
    titleTaps += 1;
    clearTimeout(tapTimer);
    if (titleTaps >= 3) {
      titleTaps = 0;
      reset();
      onUnlock();
      return;
    }
    tapTimer = setTimeout(() => {
      titleTaps = 0;
    }, 800);
  });

  return { reset };
}
