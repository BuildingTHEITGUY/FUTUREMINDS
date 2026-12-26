import { prepareItem } from "./items/registry.js";
import { shuffle } from "./shuffle.js";
import { isTyped, prepareTyped } from "./typed-answer.js";

const MAX_DRAW_ATTEMPTS = 48;

// A question the page can show. Multiple choice keeps four different choices.
// Any other declared type is prepared by the hands-on item registry.
export function present(spec) {
    if (isTyped(spec)) return prepareTyped(spec);
    if (spec && typeof spec.type === "string" && spec.type !== "multiple-choice") return prepareItem(spec);
    const correct = String(spec.correct);
    const options = shuffle(spec.options.map((option) => String(option)));
    const copies = options.filter((option) => option === correct).length;
    if (options.length !== 4 || new Set(options).size !== 4 || copies !== 1) {
        throw new Error(`Unfair question: ${spec.text} [${options.join(", ")}] key ${correct}`);
    }
    const hint = typeof spec.hint === "string" ? spec.hint.trim() : "";
    const explanation = typeof spec.explanation === "string" ? spec.explanation.trim() : "";
    if (!hint || !explanation) {
        throw new Error(`Question needs a hint and an explanation: ${spec.text}`);
    }
    const shown = { text: spec.text, correct, options, hint, explanation };
    if (spec.visual) shown.visual = spec.visual;
    return shown;
}

// `sample` draws one spec the way the grade's dice do (it may return null
// when that roll is not a fair question). `pool` lists every fair spec.
// Recent stems are skipped. When the dice keep hitting those, the draw
// falls back to a uniform pick among the ones still allowed, so a small
// bank cannot loop and cannot repeat inside the recent window.
export function drawFair(sample, exclude, pool) {
    const blocked = new Set(exclude ?? []);
    for (let attempt = 0; attempt < MAX_DRAW_ATTEMPTS; attempt += 1) {
        const spec = sample();
        if (spec && !blocked.has(spec.text)) return present(spec);
    }

    const all = pool().filter(Boolean);
    const fresh = all.filter((spec) => !blocked.has(spec.text));
    const source = fresh.length > 0 ? fresh : all;
    if (source.length === 0) {
        throw new Error("No question available");
    }
    return present(source[Math.floor(Math.random() * source.length)]);
}
