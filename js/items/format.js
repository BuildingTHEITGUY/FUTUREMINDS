// Shared number formatting for hands-on maths items.
// Indexes are whole counts of the smallest unit (ones, tenths, or fraction parts).

export function gcd(a, b) {
    let left = Math.abs(a);
    let right = Math.abs(b);
    while (right) {
        const next = left % right;
        left = right;
        right = next;
    }
    return left || 1;
}

export function copyProblem(spec) {
    if (!spec || typeof spec.text !== "string" || spec.text.trim().length < 8) return "needs a question";
    if (typeof spec.hint !== "string" || !spec.hint.trim()) return "needs a hint";
    if (typeof spec.explanation !== "string" || spec.explanation.trim().length < 20) return "needs an explanation";
    return null;
}

export function formatAmount(index, denom, style = "integer") {
    if (!Number.isInteger(index) || !Number.isInteger(denom) || denom < 1) return String(index);
    if (style === "decimal") {
        const places = denom === 100 ? 2 : 1;
        return (index / denom).toFixed(places);
    }
    if (style === "integer" || denom === 1) return String(index);
    const sign = index < 0 ? "-" : "";
    const abs = Math.abs(index);
    const whole = Math.floor(abs / denom);
    const remainder = abs % denom;
    if (remainder === 0) return `${sign}${whole}`;
    const divisor = gcd(remainder, denom);
    const numerator = remainder / divisor;
    const denominator = denom / divisor;
    if (whole === 0) return `${sign}${numerator}/${denominator}`;
    return `${sign}${whole} ${numerator}/${denominator}`;
}

export function blockValue(places) {
    return places.hundreds * 100 + places.tens * 10 + places.ones;
}

export function placesText(places) {
    const parts = [];
    if (places.hundreds) parts.push(`${places.hundreds} ${places.hundreds === 1 ? "hundred" : "hundreds"}`);
    if (places.tens) parts.push(`${places.tens} ${places.tens === 1 ? "ten" : "tens"}`);
    if (places.ones || parts.length === 0) parts.push(`${places.ones} ${places.ones === 1 ? "one" : "ones"}`);
    const body = parts.length === 1 ? parts[0] : parts.length === 2 ? `${parts[0]} and ${parts[1]}` : `${parts[0]}, ${parts[1]} and ${parts[2]}`;
    return `${body} (${blockValue(places)})`;
}

export function samePlaces(left, right) {
    return left.hundreds === right.hundreds && left.tens === right.tens && left.ones === right.ones;
}
