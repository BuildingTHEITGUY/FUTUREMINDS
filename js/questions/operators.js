// The four keys on a missing-operator question. "x" and "÷" match the
// symbols kids see on the buttons.
export const OPERATORS = ["+", "-", "x", "÷"];

export function applyOperator(op, a, b) {
    switch (op) {
        case "+":
            return a + b;
        case "-":
            return a - b;
        case "x":
            return a * b;
        case "÷":
            return b !== 0 && a % b === 0 ? a / b : Number.NaN;
        default:
            return Number.NaN;
    }
}

// The result of `op`, when it is a whole number >= 0 and no other operator
// on the same two numbers produces it. Null means "don't ask this".
//
// Two collisions show up inside 2..6:
//   2 ? 2 = 4 is both + and x
//   4 ? 2 = 2 is both - and ÷
export function soleResult(a, b, op) {
    const result = applyOperator(op, a, b);
    if (!Number.isInteger(result) || result < 0) return null;
    const winners = OPERATORS.filter((other) => applyOperator(other, a, b) === result);
    if (winners.length !== 1 || winners[0] !== op) return null;
    return result;
}
