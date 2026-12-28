/**
 * StudyCalc Scientific Disguise Controller
 * Working scientific calculator (sin/cos/tan, log/ln, sqrt, powers, π/e, DEG/RAD)
 * + zero-memory secret unlock triggers:
 *   1) Type "777=" on the calculator
 *   2) Or triple-tap the "StudyCalc" sticker title
 */

const SECRET_PIN = "777";

export function evaluateSciExpression(rawInput, isDeg = true, ansVal = 0) {
  let s = rawInput.trim();
  if (!s) throw new Error("Empty");

  // Auto-close any open parentheses so e.g. "sin(30" evaluates cleanly
  const openCount = (s.match(/\(/g) || []).length;
  const closeCount = (s.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    s += ")".repeat(openCount - closeCount);
  }

  // Insert implicit multiplication (e.g., 2π -> 2*π, 3sin(30) -> 3*sin(30), )2 -> )*2)
  s = s
    .replace(/(\d|\)|π|e|Ans)(?=(π|e|Ans|sin|cos|tan|log|ln|sqrt|abs|\())/g, "$1*")
    .replace(/(\)|π|e|Ans)(?=\d)/g, "$1*");

  // Replace constants & operators
  s = s
    .replace(/Ans/g, `(${Number(ansVal) || 0})`)
    .replace(/π/g, "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .replace(/%/g, "/100")
    .replace(/\^/g, "**");

  // Map scientific functions
  const toRad = isDeg ? "*(Math.PI/180)" : "";
  const sinFn = (x) => Math.sin(isDeg ? (x * Math.PI) / 180 : x);
  const cosFn = (x) => Math.cos(isDeg ? (x * Math.PI) / 180 : x);
  const tanFn = (x) => Math.tan(isDeg ? (x * Math.PI) / 180 : x);
  const logFn = (x) => Math.log10(x);
  const lnFn = (x) => Math.log(x);
  const sqrtFn = (x) => Math.sqrt(x);
  const absFn = (x) => Math.abs(x);

  const jsExpr = s
    .replace(/\bsin\(/g, "__sin(")
    .replace(/\bcos\(/g, "__cos(")
    .replace(/\btan\(/g, "__tan(")
    .replace(/\blog\(/g, "__log(")
    .replace(/\bln\(/g, "__ln(")
    .replace(/\bsqrt\(/g, "__sqrt(")
    .replace(/\babs\(/g, "__abs(");

  // Strict whitelist check after mapping
  const stripped = jsExpr
    .replace(/__(sin|cos|tan|log|ln|sqrt|abs)/g, "")
    .replace(/Math\.(PI|E)/g, "");
  if (!/^[0-9+\-*/.()\s]+$/.test(stripped)) {
    throw new Error("Invalid expression");
  }
  void toRad;

  const fn = new Function(
    "__sin",
    "__cos",
    "__tan",
    "__log",
    "__ln",
    "__sqrt",
    "__abs",
    `"use strict"; return (${jsExpr});`
  );
  const res = fn(sinFn, cosFn, tanFn, logFn, lnFn, sqrtFn, absFn);
  if (typeof res !== "number" || !Number.isFinite(res)) {
    throw new Error("Math error");
  }
  const rounded = Math.abs(res) < 1e-12 ? 0 : Math.round(res * 1e10) / 1e10;
  return String(rounded);
}

export function initCalculator(onUnlock) {
  const display = document.getElementById("calcDisplay");
  const history = document.getElementById("calcHistory");
  const grid = document.getElementById("calcGrid");
  const sciGrid = document.getElementById("calcSciGrid");
  const degRadBtn = document.getElementById("degRadBtn");
  const logoBtn = document.getElementById("disguiseLogoBtn");
  const calcBagiraBtn = document.getElementById("calcBagiraBtn");

  let expr = "";
  let ansVal = 0;
  let isDeg = true;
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

  function handleButtonClick(e) {
    const btn = e.target.closest("button");
    if (!btn) return;
    const val = btn.dataset.val;
    const fn = btn.dataset.fn;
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
        expr = evaluateSciExpression(expr, isDeg, ansVal);
        ansVal = Number(expr);
        render();
      } catch {
        history.textContent = "\u00a0";
        display.textContent = "Error";
        expr = "";
      }
      return;
    }
    if (fn && expr.length < 40) {
      expr += fn;
      render();
      return;
    }
    if (val && expr.length < 40) {
      expr += val;
      render();
    }
  }

  grid.addEventListener("click", handleButtonClick);
  if (sciGrid) sciGrid.addEventListener("click", handleButtonClick);

  if (degRadBtn) {
    degRadBtn.addEventListener("click", () => {
      isDeg = !isDeg;
      degRadBtn.textContent = isDeg ? "DEG" : "RAD";
    });
  }

  // Secret double-tap on the "StudyCalc" sticker
  logoBtn.addEventListener("click", () => {
    titleTaps += 1;
    clearTimeout(tapTimer);
    if (titleTaps >= 2) {
      titleTaps = 0;
      reset();
      onUnlock();
      return;
    }
    tapTimer = setTimeout(() => {
      titleTaps = 0;
    }, 600);
  });

  // Instant 1-tap secret door on Bagira
  if (calcBagiraBtn) {
    calcBagiraBtn.addEventListener("click", () => {
      reset();
      onUnlock();
    });
  }

  return { reset };
}
