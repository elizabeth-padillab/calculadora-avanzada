
const display = document.getElementById("display");
const historyDisplay = document.getElementById("history");
const angleModeDisplay = document.getElementById("angle-mode");
const angleButton = document.getElementById("angle-button");

let expression = "";
let degrees = true;
let justCalculated = false;
let history = [];

function updateDisplay() {
  display.textContent = expression || "0";
  angleModeDisplay.textContent = degrees ? "DEG" : "RAD";
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Factorial no válido");
  }

  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function tokenize(input) {
  const tokens = [];
  const regex = /\s*(?:(\d*\.?\d+(?:e[+-]?\d+)?)|(sin|cos|tan|asin|acos|atan|sqrt|log|ln|abs|π|pi|e)|(.))/gi;
  let match;

  while ((match = regex.exec(input)) !== null) {
    if (match[1]) tokens.push({ type: "number", value: Number(match[1]) });
    else if (match[2]) {
      const value = match[2].toLowerCase();
      tokens.push({
        type: value === "π" || value === "pi" || value === "e" ? "constant" : "function",
        value
      });
    } else if (match[3]) {
      tokens.push({ type: "symbol", value: match[3] });
    }
  }

  return tokens;
}

function calculateMath(input) {
  const tokens = tokenize(input);
  let position = 0;

  function peek() {
    return tokens[position];
  }

  function consume(value) {
    if (peek()?.value === value) {
      position++;
      return true;
    }
    return false;
  }

  function parseExpression() {
    let value = parseTerm();

    while (peek()?.value === "+" || peek()?.value === "-") {
      const operator = tokens[position++].value;
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }

    return value;
  }

  function parseTerm() {
    let value = parsePower();

    while (peek()?.value === "*" || peek()?.value === "/") {
      const operator = tokens[position++].value;
      const right = parsePower();

      if (operator === "/" && right === 0) {
        throw new Error("No se puede dividir entre cero");
      }

      value = operator === "*" ? value * right : value / right;
    }

    return value;
  }

  function parsePower() {
    let value = parseUnary();

    if (consume("^")) {
      value = Math.pow(value, parsePower());
    }

    return value;
  }

  function parseUnary() {
    if (consume("+")) return parseUnary();
    if (consume("-")) return -parseUnary();
    return parsePostfix();
  }

  function parsePostfix() {
    let value = parsePrimary();

    while (true) {
      if (consume("!")) {
        value = factorial(value);
      } else if (consume("%")) {
        value /= 100;
      } else {
        break;
      }
    }

    return value;
  }

  function parsePrimary() {
    const token = peek();

    if (!token) throw new Error("Expresión incompleta");

    if (consume("(")) {
      const value = parseExpression();
      if (!consume(")")) throw new Error("Falta cerrar paréntesis");
      return value;
    }

    if (token.type === "number") {
      position++;
      return token.value;
    }

    if (token.type === "constant") {
      position++;
      return token.value === "e" ? Math.E : Math.PI;
    }

    if (token.type === "function") {
      position++;
      const name = token.value;

      if (!consume("(")) throw new Error("Falta abrir paréntesis");

      const value = parseExpression();

      if (!consume(")")) throw new Error("Falta cerrar paréntesis");

      const angle = degrees ? Math.PI / 180 : 1;

      switch (name) {
        case "sin": return Math.sin(value * angle);
        case "cos": return Math.cos(value * angle);
        case "tan":
          if (Math.abs(Math.cos(value * angle)) < 1e-12) {
            throw new Error("Tangente no definida");
          }
          return Math.tan(value * angle);
        case "asin":
          if (value < -1 || value > 1) throw new Error("Dominio no válido");
          return Math.asin(value) / angle;
        case "acos":
          if (value < -1 || value > 1) throw new Error("Dominio no válido");
          return Math.acos(value) / angle;
        case "atan": return Math.atan(value) / angle;
        case "sqrt":
          if (value < 0) throw new Error("Raíz no válida");
          return Math.sqrt(value);
        case "log":
          if (value <= 0) throw new Error("Logaritmo no válido");
          return Math.log10(value);
        case "ln":
          if (value <= 0) throw new Error("Logaritmo no válido");
          return Math.log(value);
        case "abs": return Math.abs(value);
      }
    }

    throw new Error("Operación no válida");
  }

  const result = parseExpression();

  if (position !== tokens.length || !Number.isFinite(result)) {
    throw new Error("Expresión no válida");
  }

  return result;
}

function formatNumber(number) {
  if (Math.abs(number) < 1e-12) number = 0;
  return Number(number.toPrecision(12)).toString();
}

function calculate() {
  if (!expression) return;

  try {
    const original = expression;
    const result = calculateMath(expression);
    const formatted = formatNumber(result);

    history.unshift(`${original} = ${formatted}`);
    history = history.slice(0, 10);

    historyDisplay.textContent = history[0];
    expression = formatted;
    justCalculated = true;
    updateDisplay();
  } catch (error) {
    display.textContent = error.message || "Error";
    justCalculated = true;
  }
}

function addValue(value) {
  if (justCalculated) {
    if ("0123456789.(".includes(value) || value === "π" || value === "e") {
      expression = "";
    }
    justCalculated = false;
  }

  if (expression === "0" && /^[0-9]$/.test(value)) {
    expression = value;
  } else {
    expression += value;
  }

  updateDisplay();
}

function clearAll() {
  expression = "";
  justCalculated = false;
  updateDisplay();
}

function deleteLast() {
  if (justCalculated) {
    clearAll();
    return;
  }

  expression = expression.slice(0, -1);
  updateDisplay();
}

function toggleAngle() {
  degrees = !degrees;
  updateDisplay();
}

function showHistory() {
  if (!history.length) {
    historyDisplay.textContent = "Sin operaciones todavía";
    return;
  }

  historyDisplay.textContent = history.join(" | ");
}

async function copyResult() {
  try {
    await navigator.clipboard.writeText(display.textContent);
    historyDisplay.textContent = "Resultado copiado";
  } catch {
    historyDisplay.textContent = "No se pudo copiar";
  }
}

document.querySelector(".keypad").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const action = button.dataset.action;
  const value = button.dataset.value;

  if (action === "clear") clearAll();
  else if (action === "delete") deleteLast();
  else if (action === "calculate") calculate();
  else if (action === "toggle-angle") toggleAngle();
  else if (action === "show-history") showHistory();
  else if (action === "copy") copyResult();
  else if (value !== undefined) addValue(value);
});

document.addEventListener("keydown", (event) => {
  const key = event.key;

  if (/^[0-9.]$/.test(key)) {
    addValue(key);
  } else if (["+", "-", "*", "/", "^", "(", ")", "%", "!"].includes(key)) {
    addValue(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
  } else if (key === "Backspace") {
    deleteLast();
  } else if (key === "Escape") {
    clearAll();
  }
});

updateDisplay();
