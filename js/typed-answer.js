// Forgiving, deterministic checks for typed answers.
// Years 5 to 8 can type a number, a simplified value, a corrected word, or a
// punctuation mark. The warm-up stays on multiple choice.

const INPUT_MODES = new Set(["numeric", "decimal", "text"]);

export function collapseTyped(value) {
    return String(value ?? "").replace(/\s+/g, " ").trim();
}

function stripNumeric(value) {
    let text = collapseTyped(value).replace(/,/g, "");
    if (text.startsWith("+")) text = text.slice(1).trim();
    if (/^\.\d+$/.test(text)) text = `0${text}`;
    if (/^-\.\d+$/.test(text)) text = `-0${text.slice(1)}`;
    return text;
}

export function parseTypedNumber(value) {
    const text = stripNumeric(value);
    if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
    const number = Number(text);
    return Number.isFinite(number) ? number : null;
}

export function typedKeys(question) {
    const keys = [question?.correct, ...(Array.isArray(question?.accept) ? question.accept : [])];
    const seen = new Set();
    const list = [];
    for (const key of keys) {
        const text = collapseTyped(key);
        if (!text || seen.has(text.toLowerCase())) continue;
        seen.add(text.toLowerCase());
        list.push(text);
    }
    return list;
}

export function typedInputMode(question) {
    const mode = question?.input;
    if (INPUT_MODES.has(mode)) return mode;
    return parseTypedNumber(question?.correct) == null ? "text" : "decimal";
}

export function isTyped(question) {
    return Boolean(question && question.type === "typed");
}

export function typedAnswerMatches(given, question) {
    const raw = collapseTyped(given);
    if (!raw) return false;
    const keys = typedKeys(question);
    if (keys.length === 0) return false;
    const numeric = typedInputMode(question) !== "text";
    const givenNumber = numeric ? parseTypedNumber(raw) : null;
    for (const key of keys) {
        if (raw.toLowerCase() === key.toLowerCase()) return true;
        if (!numeric) continue;
        const keyNumber = parseTypedNumber(key);
        if (givenNumber != null && keyNumber != null && givenNumber === keyNumber) return true;
    }
    return false;
}

export function typedProblem(spec) {
    if (!spec || spec.type !== "typed") return null;
    if (typeof spec.text !== "string" || !spec.text.trim()) return "typed question needs text";
    if (typeof spec.correct !== "string" || !collapseTyped(spec.correct)) return "typed question needs a correct answer";
    if (typeof spec.hint !== "string" || !spec.hint.trim()) return "typed question needs a hint";
    if (typeof spec.explanation !== "string" || !spec.explanation.trim()) return "typed question needs an explanation";
    if (spec.input != null && !INPUT_MODES.has(spec.input)) return `typed question has a bad input mode ${spec.input}`;
    if (spec.accept != null) {
        if (!Array.isArray(spec.accept)) return "typed accept list must be an array";
        for (const item of spec.accept) {
            if (typeof item !== "string" || !collapseTyped(item)) return "typed accept list has a blank answer";
        }
    }
    return null;
}

export function prepareTyped(spec) {
    const problem = typedProblem(spec);
    if (problem) throw new Error(`${problem}: ${spec?.text || ""}`);
    const prepared = {
        type: "typed",
        text: spec.text,
        correct: collapseTyped(spec.correct),
        accept: typedKeys(spec).filter((key) => key.toLowerCase() !== collapseTyped(spec.correct).toLowerCase()),
        input: typedInputMode(spec),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
    };
    if (spec.visual) prepared.visual = spec.visual;
    return prepared;
}

export function typedHelp(question) {
    const mode = typedInputMode(question);
    if (mode === "text") return "Type your answer, then press Enter or Check.";
    return "Type the number, then press Enter or Check.";
}
