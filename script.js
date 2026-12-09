
const display = document.getElementById("display");
const historyDisplay = document.getElementById("history");
const angleModeDisplay = document.getElementById("angle-mode");
const angleButton = document.querySelector('[data-action="angle"]');
const controls = document.querySelector(".controls");

let expression = "";
let degrees = true;
let justCalculated = false;
let showingHistory = false;
let history = [];

// Mostrar expresión en pantalla
function updateDisplay() {
    display.value = expression || "0";
    historyDisplay.textContent = expression || "";
}

// Agregar valores
function addValue(value) {
    if (justCalculated && /[0-9.πe]/.test(value)) {
        expression = "";
    }

    if (justCalculated && /[+\-*/^]/.test(value)) {
        justCalculated = false;
    } else if (justCalculated) {
        expression = "";
    }

    justCalculated = false;
    expression += value;
    showingHistory = false;
    updateDisplay();
}

// Limpiar
function clearCalculator() {
    expression = "";
    justCalculated = false;
    showingHistory = false;
    updateDisplay();
}

// Borrar último carácter
function deleteLast() {
    if (justCalculated) {
        clearCalculator();
        return;
    }

    expression = expression.slice(0, -1);
    updateDisplay();
}

// Cambiar grados y radianes
function toggleAngle() {
    degrees = !degrees;

    const mode = degrees ? "DEG" : "RAD";

    angleButton.textContent = mode;
    angleModeDisplay.textContent = mode;
}

// Convertir números a radianes
function toRadians(value) {
    return degrees ? value * Math.PI / 180 : value;
}

// Factorial
function factorial(number) {
    if (!Number.isInteger(number) || number < 0 || number > 170) {
        throw new Error("Factorial no válido");
    }

    let result = 1;

    for (let i = 2; i <= number; i++) {
        result *= i;
    }

    return result;
}

// Analizador matemático
function calculateMath(input) {

    const tokens = input.match(
        /(?:\d+(?:\.\d*)?|\.\d+)|(?:sin|cos|tan|log|ln|sqrt)|[πe()+\-*/^!%]/g
    );

    if (!tokens || tokens.join("") !== input) {
        throw new Error("Expresión no válida");
    }

    let position = 0;

    function peek() {
        return tokens[position];
    }

    function consume() {
        return tokens[position++];
    }

    function expression() {
        let result = term();

        while (peek() === "+" || peek() === "-") {
            const operator = consume();
            const right = term();

            result = operator === "+"
                ? result + right
                : result - right;
        }

        return result;
    }

    function term() {
        let result = unary();

        while (peek() === "*" || peek() === "/") {
            const operator = consume();
            const right = unary();

            if (operator === "/" && right === 0) {
                throw new Error("División entre cero");
            }

            result = operator === "*"
                ? result * right
                : result / right;
        }

        return result;
    }

    function unary() {
        if (peek() === "+") {
            consume();
            return unary();
        }

        if (peek() === "-") {
            consume();
            return -unary();
        }

        return power();
    }

    function power() {
        let result = primary();

        if (peek() === "^") {
            consume();
            result = Math.pow(result, unary());
        }

        return result;
    }

    function primary() {
        let result;
        const token = consume();

        if (token === undefined) {
            throw new Error("Expresión incompleta");
        }

        if (token === "(") {
            result = expression();

            if (consume() !== ")") {
                throw new Error("Faltan paréntesis");
            }

        } else if (!isNaN(Number(token)) && token !== "") {
            result = Number(token);

        } else if (token === "π") {
            result = Math.PI;

        } else if (token === "e") {
            result = Math.E;

        } else if (
            ["sin", "cos", "tan", "log", "ln", "sqrt"].includes(token)
        ) {
            if (consume() !== "(") {
                throw new Error("Falta abrir paréntesis");
            }

            const value = expression();

            if (consume() !== ")") {
                throw new Error("Falta cerrar paréntesis");
            }

            switch (token) {
                case "sin":
                    result = Math.sin(toRadians(value));
                    break;

                case "cos":
                    result = Math.cos(toRadians(value));
                    break;

                case "tan":
                    if (degrees && Math.abs(value % 180) === 90) {
                        throw new Error("Tangente indefinida");
                    }
                    result = Math.tan(toRadians(value));
                    break;

                case "log":
                    if (value <= 0) throw new Error("Logaritmo no válido");
                    result = Math.log10(value);
                    break;

                case "ln":
                    if (value <= 0) throw new Error("Logaritmo no válido");
                    result = Math.log(value);
                    break;

                case "sqrt":
                    if (value < 0) throw new Error("Raíz no válida");
                    result = Math.sqrt(value);
                    break;
            }

        } else {
            throw new Error("Operación no válida");
        }

        while (peek() === "!" || peek() === "%") {
            const operator = consume();

            if (operator === "!") {
                result = factorial(result);
            } else {
                result /= 100;
            }
        }

        if (!Number.isFinite(result)) {
            throw new Error("Resultado no válido");
        }

        return result;
    }

    const result = expression();

    if (position !== tokens.length) {
        throw new Error("Expresión incompleta");
    }

    return result;
}

// Resolver operación
function calculate() {
    if (!expression) return;

    try {
        const original = expression;
        const result = calculateMath(expression);

        const formatted = Number(result.toPrecision(12));

        history.unshift({
            expression: original,
            result: formatted
        });

        history = history.slice(0, 10);

        expression = String(formatted);
        justCalculated = true;
        showingHistory = false;

        updateDisplay();

    } catch (error) {
        display.value = "ERROR";
        historyDisplay.textContent = error.message;
        expression = "";
        justCalculated = true;
    }
}

// Porcentaje
function percentage() {
    if (!expression || justCalculated) return;

    expression += "%";
    updateDisplay();
}

// Mostrar historial
function showHistory() {
    showingHistory = !showingHistory;

    if (showingHistory) {
        if (history.length === 0) {
            historyDisplay.textContent = "SIN OPERACIONES";
        } else {
            historyDisplay.textContent = history
                .slice(0, 3)
                .map(item => `${item.expression} = ${item.result}`)
                .join(" | ");
        }
    } else {
        updateDisplay();
    }
}

// Copiar resultado
async function copyResult() {
    try {
        await navigator.clipboard.writeText(display.value);
        historyDisplay.textContent = "¡RESULTADO COPIADO!";
    } catch {
        historyDisplay.textContent = "NO SE PUDO COPIAR";
    }
}

// Botones
controls.addEventListener("click", (event) => {
    const button = event.target.closest("button");

    if (!button) return;

    const action = button.dataset.action;
    const value = button.dataset.value;

    if (action === "clear") clearCalculator();
    else if (action === "delete") deleteLast();
    else if (action === "equals") calculate();
    else if (action === "angle") toggleAngle();
    else if (action === "history") showHistory();
    else if (action === "copy") copyResult();
    else if (action === "percent") percentage();
    else if (value !== undefined) addValue(value);
});

// Teclado
document.addEventListener("keydown", (event) => {
    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        addValue(key);
    } else if (["+", "-", "*", "/", "^", "(", ")", "!", "%"].includes(key)) {
        addValue(key);
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
    } else if (key === "Backspace") {
        deleteLast();
    } else if (key === "Escape") {
        clearCalculator();
    }
});

// Iniciar calculadora
updateDisplay();
