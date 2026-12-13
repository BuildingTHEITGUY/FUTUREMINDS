// Fraction bars: shade parts, match an equivalent bar, or choose the larger bar.

import { button, checkButton, el, listenKeys, setDisabled, svg } from "./dom.js";
import { copyProblem, gcd } from "./format.js";

function fractionText(numerator, denominator) {
    const divisor = gcd(numerator, denominator);
    return `${numerator / divisor}/${denominator / divisor}`;
}

function goodFraction(numerator, denominator) {
    return Number.isInteger(numerator) && Number.isInteger(denominator) && denominator >= 2 && denominator <= 10 && numerator >= 1 && numerator < denominator;
}

export function validateFractionBar(spec) {
    const copy = copyProblem(spec);
    if (copy) return copy;
    if (spec.mode === "shade" || spec.mode === "equivalent") {
        if (!goodFraction(spec.numerator, spec.denominator)) return "shade between 1 and one less than the number of parts";
        if (spec.mode === "equivalent") {
            if (!spec.given || !goodFraction(spec.given.numerator, spec.given.denominator)) return "the given fraction is not shaded as a proper fraction";
            if (spec.given.denominator === spec.denominator) return "an equivalent bar needs a different number of parts";
            if (spec.numerator * spec.given.denominator !== spec.given.numerator * spec.denominator) return "the shaded amount is not equivalent";
        }
        return null;
    }
    if (spec.mode === "compare") {
        if (!Array.isArray(spec.bars) || spec.bars.length !== 2) return "compare two bars";
        const ids = new Set();
        for (const bar of spec.bars) {
            if (!bar || typeof bar.id !== "string" || !bar.id.trim()) return "each bar needs an id";
            if (ids.has(bar.id)) return "bar ids must be different";
            ids.add(bar.id);
            if (!goodFraction(bar.numerator, bar.denominator)) return "each compared fraction must be a proper fraction";
        }
        if (!ids.has(spec.answer)) return "the answer is not one of the bars";
        const [left, right] = spec.bars;
        const leftValue = left.numerator / left.denominator;
        const rightValue = right.numerator / right.denominator;
        if (leftValue === rightValue) return "the fractions are equal";
        const winner = leftValue > rightValue ? left.id : right.id;
        if (winner !== spec.answer) return "the answer is not the larger fraction";
        return null;
    }
    return "mode must be shade, equivalent, or compare";
}

export function prepareFractionBar(spec) {
    if (spec.mode === "compare") {
        const bars = spec.bars.map((bar) => ({
            id: bar.id,
            numerator: bar.numerator,
            denominator: bar.denominator,
            label: fractionText(bar.numerator, bar.denominator),
        }));
        const winner = bars.find((bar) => bar.id === spec.answer);
        return {
            type: "fraction-bar",
            mode: "compare",
            text: spec.text.trim(),
            hint: spec.hint.trim(),
            explanation: spec.explanation.trim(),
            correct: winner.label,
            bars,
            answer: spec.answer,
        };
    }
    const question = {
        type: "fraction-bar",
        mode: spec.mode,
        text: spec.text.trim(),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
        correct: fractionText(spec.numerator, spec.denominator),
        numerator: spec.numerator,
        denominator: spec.denominator,
        given: null,
    };
    if (spec.mode === "equivalent") {
        question.given = { numerator: spec.given.numerator, denominator: spec.given.denominator };
    }
    return question;
}

export function helpFractionBar(question) {
    if (question.mode === "compare") return "Tap the larger bar, or move with the arrow keys and press Enter to choose it. Then press Check.";
    return "Shade parts with the arrow keys and Enter, or tap a part. Then press Check.";
}

export function describeFraction(question, state) {
    if (question.mode === "compare") {
        const names = question.bars.map((bar) => bar.label).join(" and ");
        const chosen = question.bars.find((bar) => bar.id === state?.selected);
        return `Two fraction bars: ${names}. ${chosen ? `Selected ${chosen.label}.` : "None selected yet."}`;
    }
    const shaded = state?.shaded ? state.shaded.filter(Boolean).length : 0;
    const given = question.given ? ` The top bar shows ${fractionText(question.given.numerator, question.given.denominator)}.` : "";
    return `A bar split into ${question.denominator} equal parts. ${shaded} shaded.${given}`;
}

export function createFractionState(question) {
    if (question.mode === "compare") return { cursor: 0, selected: null, hinted: false, hintId: null, held: false };
    return {
        shaded: Array(question.denominator).fill(false),
        cursor: 0,
        hinted: false,
        held: false,
    };
}

export function reduceFraction(question, state, key) {
    if (question.mode === "compare") return reduceCompare(question, state, key);
    const last = question.denominator - 1;
    if (key === "ArrowRight" || key === "ArrowUp") {
        const cursor = Math.min(last, state.cursor + 1);
        return { state: { ...state, cursor }, live: `Part ${cursor + 1} of ${question.denominator}.`, handled: true, focus: `part-${cursor}` };
    }
    if (key === "ArrowLeft" || key === "ArrowDown") {
        const cursor = Math.max(0, state.cursor - 1);
        return { state: { ...state, cursor }, live: `Part ${cursor + 1} of ${question.denominator}.`, handled: true, focus: `part-${cursor}` };
    }
    if (key === "Enter" || key === " ") {
        const shaded = [...state.shaded];
        shaded[state.cursor] = !shaded[state.cursor];
        const live = shaded[state.cursor]
            ? `Shaded part ${state.cursor + 1} of ${question.denominator}.`
            : `Cleared part ${state.cursor + 1} of ${question.denominator}.`;
        return { state: { ...state, shaded, held: false }, live, handled: true, focus: `part-${state.cursor}` };
    }
    return { state, live: "", handled: false };
}

function reduceCompare(question, state, key) {
    if (key === "ArrowRight" || key === "ArrowDown") {
        const cursor = Math.min(question.bars.length - 1, state.cursor + 1);
        const bar = question.bars[cursor];
        return { state: { ...state, cursor }, live: `${bar.label}.`, handled: true, focus: `bar-${bar.id}` };
    }
    if (key === "ArrowLeft" || key === "ArrowUp") {
        const cursor = Math.max(0, state.cursor - 1);
        const bar = question.bars[cursor];
        return { state: { ...state, cursor }, live: `${bar.label}.`, handled: true, focus: `bar-${bar.id}` };
    }
    if (key === "Enter" || key === " ") {
        const bar = question.bars[state.cursor];
        return { state: { ...state, selected: bar.id, held: false }, live: `Selected ${bar.label}.`, handled: true, focus: `bar-${bar.id}` };
    }
    return { state, live: "", handled: false };
}

export function checkFraction(question, state) {
    if (!state) return false;
    if (question.mode === "compare") return state.selected === question.answer;
    if (!Array.isArray(state.shaded) || state.shaded.length !== question.denominator) return false;
    return state.shaded.filter(Boolean).length === question.numerator;
}

export function hintFraction(question, state) {
    if (question.mode === "compare") {
        if (state.hinted && state.hintId) return { state, live: "The larger bar is still marked." };
        return { state: { ...state, hinted: true, hintId: question.answer }, live: "One bar is marked as a hint. It is not selected until you choose it." };
    }
    if (state.hinted) return { state, live: "One part is still shaded as a hint." };
    const shaded = [...state.shaded];
    const index = shaded.findIndex((part) => !part);
    if (index >= 0 && shaded.filter(Boolean).length < question.numerator) shaded[index] = true;
    return { state: { ...state, shaded, hinted: true, cursor: Math.max(0, index) }, live: "One part is shaded as a hint." };
}

export function solvedFraction(question) {
    if (question.mode === "compare") {
        const cursor = Math.max(0, question.bars.findIndex((bar) => bar.id === question.answer));
        return { cursor, selected: question.answer, hinted: false, hintId: null, held: false };
    }
    const shaded = Array(question.denominator).fill(false).map((_, index) => index < question.numerator);
    return { shaded, cursor: 0, hinted: false, held: false };
}

function fractionPicture(doc, numerator, denominator, active) {
    const width = denominator * 36;
    const picture = svg(doc, "svg", {
        viewBox: `0 0 ${width} 48`,
        class: "hands-on-svg",
        role: "presentation",
        "aria-hidden": "true",
        focusable: "false",
    });
    for (let index = 0; index < denominator; index += 1) {
        picture.append(svg(doc, "rect", {
            x: index * 36 + 2,
            y: 6,
            width: 32,
            height: 36,
            rx: 4,
            fill: index < numerator ? (active ? "#ffe14a" : "#9af7ff") : "#2a2160",
            stroke: "#ffffff",
            "stroke-width": 2,
        }));
    }
    picture.style.maxWidth = `${denominator * 64}px`;
    return picture;
}

export function createFractionView(doc, question, actions) {
    const root = el(doc, "div", "hands-on");
    root.dataset.type = "fraction-bar";
    const note = el(doc, "p", "hands-on-note");
    const pictures = el(doc, "div", "bar-pictures");
    const parts = el(doc, "div", "segment-row");
    parts.setAttribute("role", "group");
    parts.setAttribute("aria-label", question.mode === "compare" ? "Fraction bars" : "Parts of the bar");

    if (question.mode === "compare") {
        for (const [index, bar] of question.bars.entries()) {
            const choice = button(doc, { key: `bar-${bar.id}`, text: null, className: "hands-button fraction-choice" });
            choice.append(fractionPicture(doc, bar.numerator, bar.denominator, false), el(doc, "span", "option-label", bar.label));
            choice.addEventListener("click", () => {
                if (actions.locked()) return;
                actions.commit({ ...actions.getState(), cursor: index, selected: bar.id, held: false }, `Selected ${bar.label}.`);
            });
            choice.addEventListener("focus", () => {
                const current = actions.getState();
                if (current.cursor === index) return;
                actions.commit({ ...current, cursor: index }, "");
            });
            parts.append(choice);
        }
    } else {
        if (question.given) {
            const given = el(doc, "div", "bar-block");
            given.append(
                el(doc, "p", "bar-label", `Shown: ${fractionText(question.given.numerator, question.given.denominator)}`),
                fractionPicture(doc, question.given.numerator, question.given.denominator, false),
            );
            pictures.append(given);
        }
        for (let index = 0; index < question.denominator; index += 1) {
            const part = button(doc, { key: `part-${index}`, text: String(index + 1), className: "hands-button segment-button" });
            part.addEventListener("click", () => {
                if (actions.locked()) return;
                const current = actions.getState();
                const shaded = [...current.shaded];
                shaded[index] = !shaded[index];
                const live = shaded[index]
                    ? `Shaded part ${index + 1} of ${question.denominator}.`
                    : `Cleared part ${index + 1} of ${question.denominator}.`;
                actions.commit({ ...current, shaded, cursor: index, held: false }, live);
            });
            part.addEventListener("focus", () => {
                const current = actions.getState();
                if (current.cursor === index) return;
                actions.commit({ ...current, cursor: index }, "");
            });
            parts.append(part);
        }
    }

    root.append(note, pictures, parts, checkButton(doc, actions));
    listenKeys(root, actions, question, reduceFraction);

    function sync(state, { locked }) {
        note.textContent = describeFraction(question, state);
        if (question.mode === "compare") {
            for (const bar of question.bars) {
                const choice = root.querySelector(`[data-hands-key="bar-${bar.id}"]`);
                const selected = state.selected === bar.id;
                const hinted = state.hintId === bar.id && !selected;
                choice.setAttribute("aria-pressed", selected ? "true" : "false");
                choice.setAttribute("aria-label", `${bar.label}${selected ? ", selected" : ""}`);
                choice.classList.toggle("is-hint", hinted);
                if (hinted) choice.dataset.hint = "true";
                else delete choice.dataset.hint;
            }
        } else {
            const shadedCount = state.shaded.filter(Boolean).length;
            pictures.querySelectorAll(".child-fraction").forEach((node) => node.remove());
            let child = pictures.querySelector(".child-fraction");
            if (!child) {
                child = el(doc, "div", "bar-block child-fraction");
                pictures.append(child);
            }
            child.replaceChildren(
                el(doc, "p", "bar-label", `Your bar: ${shadedCount}/${question.denominator}`),
                fractionPicture(doc, shadedCount, question.denominator, true),
            );
            state.shaded.forEach((on, index) => {
                const part = root.querySelector(`[data-hands-key="part-${index}"]`);
                part.setAttribute("aria-pressed", on ? "true" : "false");
                part.setAttribute("aria-label", `Part ${index + 1} of ${question.denominator}${on ? ", shaded" : ", not shaded"}`);
                const hinted = state.hinted && on && index === state.shaded.indexOf(true);
                part.classList.toggle("is-hint", hinted);
                if (hinted) part.dataset.hint = "true";
                else delete part.dataset.hint;
            });
        }
        setDisabled(root, locked);
    }

    return { root, sync };
}

export const fractionBarType = {
    id: "fraction-bar",
    validate: validateFractionBar,
    prepare: prepareFractionBar,
    createState: createFractionState,
    reduce: reduceFraction,
    check: checkFraction,
    applyHint: hintFraction,
    solvedState: solvedFraction,
    help: helpFractionBar,
    describe(question) {
        return describeFraction(question, createFractionState(question));
    },
    createView: createFractionView,
};
