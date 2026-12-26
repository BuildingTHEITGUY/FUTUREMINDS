// Shared builders for authored banks. Multiple choice keeps four different
// choices. Typed items are for Years 5 to 8 practice, not the warm-up.

export function numberChoices(answer, extras = []) {
    const options = [String(answer)];
    const push = (value) => {
        if (value == null || value === "") return;
        const text = String(value);
        if (!options.includes(text)) options.push(text);
    };
    for (const extra of extras) push(extra);
    const numeric = Number(answer);
    let bump = 1;
    while (options.length < 4 && bump < 16) {
        if (Number.isFinite(numeric)) {
            push(numeric + bump);
            if (numeric - bump >= 0) push(numeric - bump);
        } else {
            push(`${answer} ${bump}`);
        }
        bump += 1;
    }
    if (options.length < 4) throw new Error(`Not enough choices for ${answer}`);
    return options.slice(0, 4);
}

export function mc(text, correct, wrong, hint, explanation) {
    const options = [String(correct), ...wrong.map(String)];
    if (options.length !== 4 || new Set(options).size !== 4) {
        throw new Error(`Need 4 different choices: ${text} [${options.join(" | ")}]`);
    }
    if (!hint || !explanation) throw new Error(`Need a hint and an explanation: ${text}`);
    return { text, correct: String(correct), options, hint, explanation };
}

export function typed(text, correct, hint, explanation, extras = {}) {
    const item = {
        type: "typed",
        text,
        correct: String(correct),
        hint,
        explanation,
        input: extras.input || (Number.isFinite(Number(String(correct).replace(/,/g, ""))) ? "decimal" : "text"),
    };
    if (extras.accept) item.accept = extras.accept.map(String);
    return item;
}

export function withTopic(topic, item) {
    return { ...item, topic };
}
