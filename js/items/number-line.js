// Number line: drag or step a marker. Whole numbers, negatives, fractions, decimals.
// The marker value is an integer count of steps of size 1/denom.

import { button, checkButton, el, listenKeys, setDisabled, svg } from "./dom.js";
import { copyProblem, formatAmount } from "./format.js";

const STYLES = new Set(["integer", "decimal", "fraction"]);

export function validateNumberLine(spec) {
    const copy = copyProblem(spec);
    if (copy) return copy;
    if (!STYLES.has(spec.style)) return "needs a style of integer, decimal, or fraction";
    for (const key of ["min", "max", "step", "start", "target", "denom"]) {
        if (!Number.isInteger(spec[key])) return `${key} must be a whole number`;
    }
    if (spec.denom < 1) return "denom must be at least 1";
    if (spec.step < 1) return "step must be at least 1";
    if (spec.min >= spec.max) return "the line needs a higher end than the start";
    if ((spec.max - spec.min) % spec.step !== 0) return "the line does not end on a step";
    if (spec.target < spec.min || spec.target > spec.max) return "the answer is off the line";
    if ((spec.target - spec.min) % spec.step !== 0) return "the answer is not on a step";
    if (spec.start < spec.min || spec.start > spec.max) return "the marker starts off the line";
    if ((spec.start - spec.min) % spec.step !== 0) return "the marker does not start on a step";
    if (spec.start === spec.target) return "the marker already shows the answer";
    if (spec.style === "integer" && spec.denom !== 1) return "whole numbers use denom 1";
    if (spec.style === "decimal" && spec.denom !== 10 && spec.denom !== 100) return "decimals use tenths or hundredths";
    return null;
}

export function prepareNumberLine(spec) {
    return {
        type: "number-line",
        text: spec.text.trim(),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
        correct: formatAmount(spec.target, spec.denom, spec.style),
        min: spec.min,
        max: spec.max,
        step: spec.step,
        denom: spec.denom,
        style: spec.style,
        start: spec.start,
        target: spec.target,
    };
}

export function helpNumberLine() {
    return "Move the marker with the arrow keys, the Lower and Higher buttons, or by tapping a mark. Then press Check.";
}

export function describeNumberLine(question, state) {
    const from = formatAmount(question.min, question.denom, question.style);
    const to = formatAmount(question.max, question.denom, question.style);
    const at = formatAmount(state?.index ?? question.start, question.denom, question.style);
    const held = state?.held ? " The marker is picked up." : "";
    const guide = state?.guide == null ? "" : ` A hint mark is on ${formatAmount(state.guide, question.denom, question.style)}.`;
    return `Number line from ${from} to ${to}. The marker is on ${at}.${held}${guide}`;
}

export function createNumberLineState(question) {
    return { index: question.start, held: false, hinted: false, guide: null };
}

export function tickValues(question) {
    const values = [];
    for (let value = question.min; value <= question.max; value += question.step) values.push(value);
    return values;
}

function say(question, index) {
    return formatAmount(index, question.denom, question.style);
}

export function reduceNumberLine(question, state, key) {
    const next = { ...state };
    if (key === "ArrowRight" || key === "ArrowUp") {
        next.index = Math.min(question.max, state.index + question.step);
        const live = next.index === state.index
            ? `Marker stays on ${say(question, state.index)}, the end of the line.`
            : `Marker on ${say(question, next.index)}.`;
        return { state: next, live, handled: true };
    }
    if (key === "ArrowLeft" || key === "ArrowDown") {
        next.index = Math.max(question.min, state.index - question.step);
        const live = next.index === state.index
            ? `Marker stays on ${say(question, state.index)}, the start of the line.`
            : `Marker on ${say(question, next.index)}.`;
        return { state: next, live, handled: true };
    }
    if (key === "Home") {
        next.index = question.min;
        return { state: next, live: `Marker on ${say(question, next.index)}.`, handled: true };
    }
    if (key === "End") {
        next.index = question.max;
        return { state: next, live: `Marker on ${say(question, next.index)}.`, handled: true };
    }
    if (key === "Enter" || key === " ") {
        next.held = !state.held;
        const at = say(question, state.index);
        const live = next.held
            ? `Picked up the marker on ${at}. Use the arrow keys to move it, then press Enter to drop it.`
            : `Dropped the marker on ${at}.`;
        return { state: next, live, handled: true };
    }
    return { state, live: "", handled: false };
}

export function checkNumberLine(question, state) {
    return Boolean(state) && state.index === question.target;
}

export function hintNumberLine(question, state) {
    if (state.hinted && state.guide != null) {
        return { state, live: `The hint mark is still on ${say(question, state.guide)}.` };
    }
    const earlier = question.target - question.step;
    const guide = earlier < question.min ? question.target : earlier;
    const live = guide === question.target
        ? `A hint mark is on ${say(question, guide)}.`
        : `A hint mark is on ${say(question, guide)}. The answer is one step from there.`;
    return { state: { ...state, hinted: true, guide }, live };
}

export function solvedNumberLine(question) {
    return { index: question.target, held: false, hinted: false, guide: null };
}

function xFor(question, value) {
    const ratio = (value - question.min) / (question.max - question.min);
    return 48 + ratio * (592 - 48);
}

function indexFromClientX(clientX, stage, question) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return question.min;
    const x = ((clientX - rect.left) / rect.width) * 640;
    const raw = question.min + ((x - 48) / (592 - 48)) * (question.max - question.min);
    const steps = Math.round((raw - question.min) / question.step);
    const index = question.min + steps * question.step;
    return Math.min(question.max, Math.max(question.min, index));
}

function drawLine(doc, question, state) {
    const picture = svg(doc, "svg", {
        viewBox: "0 0 640 150",
        class: "hands-on-svg",
        role: "presentation",
        "aria-hidden": "true",
        focusable: "false",
    });
    picture.append(svg(doc, "line", { x1: 48, y1: 78, x2: 592, y2: 78, stroke: "#9af7ff", "stroke-width": 8, "stroke-linecap": "round" }));
    for (const value of tickValues(question)) {
        const x = xFor(question, value);
        const major = value === question.min || value === question.max || state.guide === value;
        picture.append(svg(doc, "line", {
            x1: x,
            y1: major ? 58 : 66,
            x2: x,
            y2: major ? 98 : 90,
            stroke: state.guide === value ? "#ffe14a" : "#ffffff",
            "stroke-width": state.guide === value ? 6 : 3,
        }));
    }
    if (state.guide != null) {
        const hx = xFor(question, state.guide);
        picture.append(svg(doc, "circle", { cx: hx, cy: 78, r: 14, fill: "none", stroke: "#ffe14a", "stroke-width": 4 }));
    }
    for (const value of [question.min, question.max]) {
        const label = svg(doc, "text", {
            x: xFor(question, value),
            y: 132,
            fill: "#ffffff",
            "font-size": 28,
            "font-weight": 700,
            "text-anchor": "middle",
            "font-family": "Outfit, sans-serif",
        });
        label.textContent = say(question, value);
        picture.append(label);
    }
    return picture;
}

export function createNumberLineView(doc, question, actions) {
    const root = el(doc, "div", "hands-on");
    root.dataset.type = "number-line";
    const note = el(doc, "p", "hands-on-note");
    const stage = el(doc, "div", "number-line");
    const svgHost = el(doc, "div", "number-line-svg");
    const marker = button(doc, {
        key: "marker",
        text: "",
        label: "Marker on the number line",
        className: "number-line-marker",
    });
    marker.setAttribute("role", "slider");
    marker.dataset.handsActivate = "model";
    marker.setAttribute("aria-orientation", "horizontal");
    marker.setAttribute("aria-valuemin", String(question.min));
    marker.setAttribute("aria-valuemax", String(question.max));
    marker.setAttribute("aria-valuenow", String(question.start));
    marker.setAttribute("aria-valuetext", say(question, question.start));
    marker.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Enter Space");
    stage.append(svgHost, marker);

    const steps = el(doc, "div", "hands-row");
    const down = button(doc, { key: "step-down", text: "Lower" });
    const up = button(doc, { key: "step-up", text: "Higher" });
    steps.append(down, up);
    down.addEventListener("click", () => nudge("ArrowLeft"));
    up.addEventListener("click", () => nudge("ArrowRight"));

    const ticks = el(doc, "div", "hands-row");
    ticks.setAttribute("role", "group");
    ticks.setAttribute("aria-label", "Jump to a mark");
    const tickButtons = new Map();
    for (const value of tickValues(question)) {
        const formatted = say(question, value);
        const tick = button(doc, { key: `tick-${value}`, text: formatted, label: `Jump to ${formatted}` });
        tick.addEventListener("click", () => {
            if (actions.locked()) return;
            const current = actions.getState();
            actions.commit({ ...current, index: value, held: false }, `Marker on ${formatted}.`);
        });
        tickButtons.set(value, tick);
        ticks.append(tick);
    }

    function nudge(key) {
        if (actions.locked()) return;
        const result = reduceNumberLine(question, actions.getState(), key);
        actions.commit(result.state, result.live);
    }

    let dragging = false;
    marker.addEventListener("pointerdown", (event) => {
        if (actions.locked()) return;
        if (marker.setPointerCapture) marker.setPointerCapture(event.pointerId);
        dragging = true;
        const current = actions.getState();
        actions.commit(
            { ...current, held: true },
            `Picked up the marker on ${say(question, current.index)}. Drag it, or use the arrow keys.`,
        );
    });
    marker.addEventListener("pointermove", (event) => {
        if (!dragging || actions.locked()) return;
        const index = indexFromClientX(event.clientX, stage, question);
        const current = actions.getState();
        if (index === current.index) return;
        actions.commit({ ...current, index, held: true }, "");
    });
    function endDrag() {
        if (!dragging) return;
        dragging = false;
        const current = actions.getState();
        actions.commit({ ...current, held: false }, `Dropped the marker on ${say(question, current.index)}.`);
    }
    marker.addEventListener("pointerup", endDrag);
    marker.addEventListener("pointercancel", endDrag);

    root.append(note, stage, steps, ticks, checkButton(doc, actions));
    listenKeys(root, actions, question, reduceNumberLine);

    function sync(state, { locked }) {
        const formatted = say(question, state.index);
        note.textContent = describeNumberLine(question, state);
        svgHost.replaceChildren(drawLine(doc, question, state));
        marker.style.left = `${(xFor(question, state.index) / 640) * 100}%`;
        marker.textContent = formatted;
        marker.dataset.value = formatted;
        marker.setAttribute("aria-valuenow", String(state.index));
        marker.setAttribute("aria-valuetext", formatted);
        marker.setAttribute("aria-label", state.held ? `Marker picked up on ${formatted}` : `Marker on the number line, currently ${formatted}`);
        for (const [value, tick] of tickButtons) {
            tick.setAttribute("aria-pressed", value === state.index ? "true" : "false");
            const hinted = state.guide === value;
            tick.classList.toggle("is-hint", hinted);
            if (hinted) tick.dataset.hint = "true";
            else delete tick.dataset.hint;
        }
        setDisabled(root, locked);
    }

    return { root, sync };
}

export const numberLineType = {
    id: "number-line",
    validate: validateNumberLine,
    prepare: prepareNumberLine,
    createState: createNumberLineState,
    reduce: reduceNumberLine,
    check: checkNumberLine,
    applyHint: hintNumberLine,
    solvedState: solvedNumberLine,
    help: helpNumberLine,
    describe(question) {
        return describeNumberLine(question, createNumberLineState(question));
    },
    createView: createNumberLineView,
};
