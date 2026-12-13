// Tap the word that answers the question: a noun, a verb, the mistake, or the
// place where punctuation is missing.

import { button, checkButton, el, sentenceStrip, setDisabled } from "./dom.js";
import { copyProblem } from "./format.js";

const MODES = new Set(["noun", "verb", "error", "punctuation", "tense"]);

function tokensOf(spec) {
    if (!Array.isArray(spec.tokens) || spec.tokens.length < 3 || spec.tokens.length > 10) return null;
    const tokens = [];
    const ids = new Set();
    for (const token of spec.tokens) {
        if (!token || typeof token.id !== "string" || !token.id.trim()) return null;
        if (typeof token.text !== "string" || !token.text.trim()) return null;
        if (ids.has(token.id)) return null;
        ids.add(token.id);
        tokens.push({ id: token.id.trim(), text: token.text.trim() });
    }
    return tokens;
}

export function validateTapWord(spec) {
    const copy = copyProblem(spec);
    if (copy) return copy;
    if (!MODES.has(spec.mode)) return "needs a mode";
    const tokens = tokensOf(spec);
    if (!tokens) return "needs 3 to 10 different words";
    if (typeof spec.answer !== "string" || !tokens.some((token) => token.id === spec.answer)) return "the answer must be one of the words";
    return null;
}

export function prepareTapWord(spec) {
    const tokens = spec.tokens.map((token) => ({ id: token.id.trim(), text: token.text.trim() }));
    const answer = tokens.find((token) => token.id === spec.answer);
    return {
        type: "tap-word",
        mode: spec.mode,
        text: spec.text.trim(),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
        correct: answer.text,
        tokens,
        answer: answer.id,
    };
}

export function helpTapWord() {
    return "Tap a word, or move with the arrow keys and press Enter to select it. Then press Check.";
}

export function describeTap(question, state) {
    const sentence = question.tokens.map((token) => token.text).join(" ");
    const selected = question.tokens.find((token) => token.id === state?.selected);
    const choice = selected ? ` Selected ${selected.text}.` : " Nothing selected yet.";
    return `${sentence}.${choice}`;
}

export function createTapState() {
    return { cursor: 0, selected: null, hinted: false, hintId: null, held: false };
}

export function reduceTap(question, state, key) {
    const last = question.tokens.length - 1;
    if (key === "ArrowRight" || key === "ArrowDown") {
        const cursor = Math.min(last, state.cursor + 1);
        const token = question.tokens[cursor];
        return { state: { ...state, cursor }, live: token.text, handled: true, focus: `token-${token.id}` };
    }
    if (key === "ArrowLeft" || key === "ArrowUp") {
        const cursor = Math.max(0, state.cursor - 1);
        const token = question.tokens[cursor];
        return { state: { ...state, cursor }, live: token.text, handled: true, focus: `token-${token.id}` };
    }
    if (key === "Enter" || key === " ") {
        const token = question.tokens[state.cursor];
        return {
            state: { ...state, selected: token.id, held: false },
            live: `Selected ${token.text}.`,
            handled: true,
            focus: `token-${token.id}`,
        };
    }
    return { state, live: "", handled: false };
}

export function checkTap(question, state) {
    return Boolean(state) && state.selected === question.answer;
}

export function hintTap(question, state) {
    if (state.hinted && state.hintId === question.answer) return { state, live: "The hint is still on that word." };
    const token = question.tokens.find((item) => item.id === question.answer);
    return {
        state: { ...state, hinted: true, hintId: question.answer },
        live: `A hint mark is on ${token.text}. It is not selected until you tap it.`,
    };
}

export function solvedTap(question) {
    const cursor = Math.max(0, question.tokens.findIndex((token) => token.id === question.answer));
    return { cursor, selected: question.answer, hinted: false, hintId: null, held: false };
}

export function createTapView(doc, question, actions) {
    const root = el(doc, "div", "hands-on");
    root.dataset.type = "tap-word";
    const note = el(doc, "p", "hands-on-note");
    const row = el(doc, "div", "hands-row sentence-row");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Sentence");
    for (const [index, token] of question.tokens.entries()) {
        const word = button(doc, { key: `token-${token.id}`, text: token.text, label: token.text });
        word.addEventListener("click", () => {
            if (actions.locked()) return;
            actions.commit({ ...actions.getState(), cursor: index, selected: token.id, held: false }, `Selected ${token.text}.`);
        });
        word.addEventListener("focus", () => {
            if (actions.locked()) return;
            const current = actions.getState();
            if (current.cursor === index) return;
            actions.commit({ ...current, cursor: index }, "");
        });
        row.append(word);
    }
    root.append(note, sentenceStrip(doc), row, checkButton(doc, actions));
    root.addEventListener("keydown", (event) => {
        if (actions.locked()) return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.target?.dataset?.handsKey === "check") return;
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        const result = reduceTap(question, actions.getState(), event.key);
        if (!result.handled) return;
        event.preventDefault();
        event.stopPropagation();
        actions.commit(result.state, result.live);
        if (result.focus) {
            const next = root.querySelector(`[data-hands-key="${result.focus}"]`);
            if (next) next.focus();
        }
    });

    function sync(state, { locked }) {
        note.textContent = describeTap(question, state);
        for (const token of question.tokens) {
            const word = root.querySelector(`[data-hands-key="token-${token.id}"]`);
            const selected = state.selected === token.id;
            const hinted = state.hintId === token.id && !selected;
            word.setAttribute("aria-pressed", selected ? "true" : "false");
            word.classList.toggle("is-hint", hinted);
            if (hinted) word.dataset.hint = "true";
            else delete word.dataset.hint;
        }
        setDisabled(root, locked);
    }

    return { root, sync };
}

export const tapWordType = {
    id: "tap-word",
    validate: validateTapWord,
    prepare: prepareTapWord,
    createState: createTapState,
    reduce: reduceTap,
    check: checkTap,
    applyHint: hintTap,
    solvedState: solvedTap,
    help: helpTapWord,
    describe(question) {
        return describeTap(question, createTapState());
    },
    createView: createTapView,
};
