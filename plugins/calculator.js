export function openCalculator() {
  const dialog = document.createElement("dialog");
  dialog.className = "calculator";
  dialog.setAttribute("aria-label", "Calculadora");

  dialog.innerHTML = `
    <header class="calc-header">
      <strong>Calculadora</strong>
      <button type="button" data-key="close" aria-label="Cerrar">×</button>
    </header>
    <output class="calc-display" aria-live="polite">0</output>
    <div class="calc-keys"></div>
  `;

  const display = dialog.querySelector("output");
  const keys = dialog.querySelector(".calc-keys");
  let current = "0";
  let previous = null;
  let operation = null;
  let fresh = false;

  const show = () => { display.textContent = current; };

  function calculate() {
    const a = previous;
    const b = Number(current);
    let result;
    switch (operation) {
      case "+": result = a + b; break;
      case "−": result = a - b; break;
      case "×": result = a * b; break;
      case "÷": result = b === 0 ? NaN : a / b; break;
      default: return;
    }
    current = Number.isFinite(result)
      ? String(Number(result.toPrecision(12)))
      : "Error";
  }

  function press(key) {
    if (key === "close") return dialog.close();
    if (key === "C" || current === "Error") {
      current = "0";
      previous = null;
      operation = null;
      fresh = false;
      if (key === "C") return show();
    }
    if (/^\d$/.test(key)) {
      if (fresh || current === "0") current = key;
      else if (current.length < 16) current += key;
      fresh = false;
    } else if (key === ".") {
      if (fresh) current = "0";
      if (!current.includes(".")) current += ".";
      fresh = false;
    } else if (["+", "−", "×", "÷"].includes(key)) {
      if (operation && !fresh) calculate();
      if (current === "Error") return show();
      previous = Number(current);
      operation = key;
      fresh = true;
    } else if (key === "=" && operation && !fresh) {
      calculate();
      previous = null;
      operation = null;
      fresh = true;
    }
    show();
  }

  for (const key of [
    "C", "÷", "×", "−",
    "7", "8", "9", "+",
    "4", "5", "6", "=",
    "1", "2", "3", "0", "."
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = key;
    button.addEventListener("click", () => press(key));
    keys.append(button);
  }

  dialog.querySelector("[data-key='close']")
    .addEventListener("click", () => press("close"));

  dialog.addEventListener("keydown", event => {
    const map = { "*": "×", "/": "÷", "-": "−", Enter: "=", Backspace: "C" };
    const key = map[event.key] ?? event.key;
    if (event.key === "Enter" && document.activeElement?.tagName === "BUTTON") return;
    if (/^\d$/.test(key) || [".", "+", "−", "×", "÷", "=", "C"].includes(key)) {
      event.preventDefault();
      press(key);
    }
  });

  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}