// One literacy item: four different choices, one key, a hint that does not
// give that key away, and an explanation that names it.
export function q(topic, text, answer, wrong, hint, explanation) {
    if (!topic) throw new Error(`Missing topic: ${text}`);
    if (typeof text !== "string" || text.trim() !== text || !text.trim()) {
        throw new Error(`Bad stem: ${text}`);
    }
    if (typeof answer !== "string" || answer.trim() !== answer || !answer) {
        throw new Error(`Bad answer: ${text}`);
    }
    if (!Array.isArray(wrong) || wrong.length !== 3) {
        throw new Error(`Need 3 wrong answers: ${text}`);
    }
    const options = [answer, ...wrong];
    if (new Set(options).size !== 4) {
        throw new Error(`Options not unique for: ${text} [${options.join(" | ")}]`);
    }
    for (const option of options) {
        if (typeof option !== "string" || option.trim() !== option || option === "") {
            throw new Error(`Blank or padded option for: ${text}`);
        }
    }
    if (typeof hint !== "string" || hint.trim() !== hint || hint.length < 12) {
        throw new Error(`Hint too short for: ${text}`);
    }
    if (typeof explanation !== "string" || explanation.trim() !== explanation || explanation.length < 20) {
        throw new Error(`Explanation too short for: ${text}`);
    }
    if (answer.length >= 4 && hint.toLowerCase().includes(answer.toLowerCase())) {
        throw new Error(`Hint gives away the answer for: ${text}`);
    }
    if (answer.length >= 4 && !explanation.toLowerCase().includes(answer.toLowerCase())) {
        throw new Error(`Explanation does not name the answer for: ${text}`);
    }
    return { topic, text, answer, options, hint, explanation };
}
