// Bar models: part-whole and comparison bars. The child sets the unknown length.

import { button, checkButton, el, listenKeys, setDisabled, svg } from "./dom.js";
import { copyProblem } from "./format.js";

function knownNumber(value) {
    return Number.isInteger(value) && value >= 0;
}

export function validateBarModel(spec) {
    const copy = copyProblem(spec);
    if (copy) return copy;
    if (!knownNumber(spec.answer) || !knownNumber(spec.max) || !knownNumber(spec.start)) return "answer, max, and start must be whole numbers";
    if (spec.max < 1 || spec.max > 12) return "the bar shows at most 12 parts";
    if (spec.answer > spec.max || spec.start > spec.max) return "the bar is too short for that number";
    if (spec.start === spec.answer) return "the bar already shows the answer";
    if (spec.model === "part-whole") {
        if (!Array.isArray(spec.parts) || spec.parts.length < 2 || spec.parts.length > 3) return "a part-whole bar needs 2 or 3 parts";
        if (spec.unknown === "whole") {
            if (!spec.parts.every((part) => part && typeof part.label === "string" && knownNumber(part.value))) return "each part needs a label and a number";
            const sum = spec.parts.reduce((total, part) => total + part.value, 0);
            if (sum !== spec.answer) return "the parts do not add up to the whole";
            return null;
        }
        if (spec.unknown === "part") {
            if (!knownNumber(spec.whole)) return "the whole needs a number";
            const open = spec.parts.filter((part) => part && part.value == null);
            const known = spec.parts.filter((part) => part && knownNumber(part.value));
            if (open.length !== 1 || known.length + open.length !== spec.parts.length) return "mark exactly one part as unknown";
            if (!spec.parts.every((part) => part && typeof part.label === "string" && part.label.trim())) return "each part needs a label";
            const sum = known.reduce((total, part) => total + part.value, 0);
            if (spec.whole - sum !== spec.answer) return "the missing part does not match the whole";
            return null;
        }
        return "unknown must be whole or part";
    }
    if (spec.model === "comparison") {
        if (!spec.left || !spec.right) return "a comparison needs two labels";
        if (typeof spec.left.label !== "string" || typeof spec.right.label !== "string") return "each bar needs a label";
        if (!knownNumber(spec.left.value) || !knownNumber(spec.difference)) return "the known bar and the difference need numbers";
        if (spec.difference < 1) return "the difference must be at least 1";
        if (spec.relation !== "more" && spec.relation !== "fewer") return "relation must be more or fewer";
        const expected = spec.relation === "more" ? spec.left.value + spec.difference : spec.left.value - spec.difference;
        if (expected !== spec.answer || expected < 0) return "the comparison does not match the answer";
        return null;
    }
    return "model must be part-whole or comparison";
}

export function prepareBarModel(spec) {
    const question = {
        type: "bar-model",
        model: spec.model,
        text: spec.text.trim(),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
        correct: String(spec.answer),
        answer: spec.answer,
        max: spec.max,
        start: spec.start,
    };
    if (spec.model === "part-whole") {
        question.unknown = spec.unknown;
        question.wholeLabel = spec.wholeLabel || "whole";
        question.whole = spec.unknown === "part" ? spec.whole : null;
        question.parts = spec.parts.map((part) => ({ label: part.label.trim(), value: part.value == null ? null : part.value }));
    } else {
        question.left = { label: spec.left.label.trim(), value: spec.left.value };
        question.right = { label: spec.right.label.trim() };
        question.relation = spec.relation;
        question.difference = spec.difference;
    }
    return question;
}

export function helpBarModel() {
    return "Change the unknown bar with the arrow keys or by tapping a length. Then press Check.";
}

export function captionBar(question, value) {
    if (question.model === "comparison") {
        const word = question.relation === "more" ? "more" : "fewer";
        return `${question.left.label} has ${question.left.value}. ${question.right.label} is set to ${value}. The story says ${question.difference} ${word}.`;
    }
    if (question.unknown === "whole") {
        const bits = question.parts.map((part) => `${part.label} ${part.value}`).join(" and ");
        return `${bits}. The whole bar is set to ${value}.`;
    }
    const bits = question.parts.map((part) => (part.value == null ? `${part.label} is set to ${value}` : `${part.label} ${part.value}`)).join(". ");
    return `The whole is ${question.whole}. ${bits}.`;
}

export function describeBar(question, state) {
    const value = state?.value ?? question.start;
    return `Bar model. ${captionBar(question, value)}`;
}

export function createBarState(question) {
    return { value: question.start, held: false, hinted: false, hintSegment: false };
}

export function reduceBar(question, state, key) {
    const next = { ...state };
    if (key === "ArrowRight" || key === "ArrowUp") {
        next.value = Math.min(question.max, state.value + 1);
        const live = next.value === state.value
            ? `The bar stays at ${state.value}, the longest it can be.`
            : `The bar shows ${next.value}.`;
        return { state: next, live, handled: true };
    }
    if (key === "ArrowLeft" || key === "ArrowDown") {
        next.value = Math.max(0, state.value - 1);
        const live = next.value === state.value ? "The bar stays at 0." : `The bar shows ${next.value}.`;
        return { state: next, live, handled: true };
    }
    if (key === "Home") return { state: { ...state, value: 0 }, live: "The bar shows 0.", handled: true };
    if (key === "End") return { state: { ...state, value: question.max }, live: `The bar shows ${question.max}.`, handled: true };
    if (key === "Enter" || key === " ") {
        next.held = !state.held;
        const live = next.held
            ? `Picked up the bar at ${state.value}. Use the arrow keys to change it, then press Enter to drop it.`
            : `Dropped the bar at ${state.value}.`;
        return { state: next, live, handled: true };
    }
    return { state, live: "", handled: false };
}

export function checkBar(question, state) {
    return Boolean(state) && state.value === question.answer;
}

export function hintBar(question, state) {
    if (state.hinted && state.hintSegment) return { state, live: "One part of the bar is still marked." };
    return { state: { ...state, hinted: true, hintSegment: true }, live: "One part of the bar is marked as a hint." };
}

export function solvedBar(question) {
    return { value: question.answer, held: false, hinted: false, hintSegment: false };
}

function barRow(doc, label, value, max, fill) {
    const width = 36 + max * 28;
    const picture = svg(doc, "svg", {
        viewBox: `0 0 ${width} 36`,
        class: "hands-on-svg",
        role: "presentation",
        "aria-hidden": "true",
        focusable: "false",
    });
    picture.append(svg(doc, "rect", { x: 0, y: 4, width: max * 28, height: 28, rx: 4, fill: "#2a2160", stroke: "#9af7ff", "stroke-width": 2 }));
    if (value > 0) {
        picture.append(svg(doc, "rect", { x: 2, y: 6, width: Math.max(0, value * 28 - 4), height: 24, rx: 3, fill }));
    }
    return picture;
}

export function createBarView(doc, question, actions) {
    const root = el(doc, "div", "hands-on");
    root.dataset.type = "bar-model";
    const note = el(doc, "p", "hands-on-note");
    const pictures = el(doc, "div", "bar-pictures");
    const slider = button(doc, {
        key: "bar",
        text: "0",
        label: "Bar length",
        className: "hands-button bar-slider",
    });
    slider.setAttribute("role", "slider");
    slider.dataset.handsActivate = "model";
    slider.setAttribute("aria-orientation", "horizontal");
    slider.setAttribute("aria-valuemin", "0");
    slider.setAttribute("aria-valuemax", String(question.max));
    slider.setAttribute("aria-valuenow", String(question.start));
    slider.setAttribute("aria-valuetext", String(question.start));
    slider.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Enter Space");
    const steps = el(doc, "div", "hands-row");
    const down = button(doc, { key: "step-down", text: "Shorter" });
    const up = button(doc, { key: "step-up", text: "Longer" });
    steps.append(down, up);
    down.addEventListener("click", () => nudge("ArrowLeft"));
    up.addEventListener("click", () => nudge("ArrowRight"));

    const lengths = el(doc, "div", "hands-row");
    lengths.setAttribute("role", "group");
    lengths.setAttribute("aria-label", "Choose a length");
    const lengthButtons = [];
    for (let value = 0; value <= question.max; value += 1) {
        const choice = button(doc, { key: `len-${value}`, text: String(value), label: `Set the bar to ${value}` });
        choice.addEventListener("click", () => {
            if (actions.locked()) return;
            actions.commit({ ...actions.getState(), value, held: false }, `The bar shows ${value}.`);
        });
        lengthButtons.push(choice);
        lengths.append(choice);
    }

    function nudge(key) {
        if (actions.locked()) return;
        const result = reduceBar(question, actions.getState(), key);
        actions.commit(result.state, result.live);
    }

    root.append(note, pictures, slider, steps, lengths, checkButton(doc, actions));
    listenKeys(root, actions, question, reduceBar);

    function sync(state, { locked }) {
        note.textContent = describeBar(question, state);
        pictures.replaceChildren();
        if (question.model === "comparison") {
            pictures.append(labelled(doc, question.left.label, barRow(doc, question.left.label, question.left.value, question.max, "#9af7ff")));
            pictures.append(labelled(doc, question.right.label, barRow(doc, question.right.label, state.value, question.max, "#ffe14a")));
        } else if (question.unknown === "whole") {
            for (const part of question.parts) {
                pictures.append(labelled(doc, part.label, barRow(doc, part.label, part.value, question.max, "#9af7ff")));
            }
            pictures.append(labelled(doc, question.wholeLabel, barRow(doc, question.wholeLabel, state.value, question.max, "#ffe14a")));
        } else {
            pictures.append(labelled(doc, "whole", barRow(doc, "whole", question.whole, question.max, "#7ef6ff")));
            for (const part of question.parts) {
                const amount = part.value == null ? state.value : part.value;
                pictures.append(labelled(doc, part.label, barRow(doc, part.label, amount, question.max, part.value == null ? "#ffe14a" : "#9af7ff")));
            }
        }
        slider.textContent = String(state.value);
        slider.dataset.value = String(state.value);
        slider.setAttribute("aria-valuenow", String(state.value));
        slider.setAttribute("aria-valuetext", String(state.value));
        slider.setAttribute("aria-label", state.held ? `Bar picked up at ${state.value}` : `Bar length, currently ${state.value}`);
        lengthButtons.forEach((choice, value) => {
            choice.setAttribute("aria-pressed", value === state.value ? "true" : "false");
            const hinted = state.hintSegment && value === 1 && state.value !== question.answer;
            choice.classList.toggle("is-hint", hinted);
            if (hinted) choice.dataset.hint = "true";
            else delete choice.dataset.hint;
        });
        setDisabled(root, locked);
    }

    return { root, sync };
}

function labelled(doc, label, picture) {
    const wrap = el(doc, "div", "bar-block");
    wrap.append(el(doc, "p", "bar-label", label), picture);
    return wrap;
}

export const barModelType = {
    id: "bar-model",
    validate: validateBarModel,
    prepare: prepareBarModel,
    createState: createBarState,
    reduce: reduceBar,
    check: checkBar,
    applyHint: hintBar,
    solvedState: solvedBar,
    help: helpBarModel,
    describe(question) {
        return describeBar(question, createBarState(question));
    },
    createView: createBarView,
};
