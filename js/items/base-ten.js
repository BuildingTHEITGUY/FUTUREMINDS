// Base-ten blocks: add, remove, and trade hundreds, tens, and ones.

import { button, checkButton, el, listenKeys, setDisabled, svg } from "./dom.js";
import { blockValue, copyProblem, placesText, samePlaces } from "./format.js";

const PLACES = ["hundreds", "tens", "ones"];
const SINGULAR = { hundreds: "hundred", tens: "ten", ones: "one" };
const NEXT_UP = { ones: "tens", tens: "hundreds" };
const NEXT_DOWN = { tens: "ones", hundreds: "tens" };

function placeBag(value) {
    if (!value || typeof value !== "object") return null;
    const bag = {};
    for (const place of PLACES) {
        if (!Number.isInteger(value[place]) || value[place] < 0) return null;
        bag[place] = value[place];
    }
    return bag;
}

export function placesFor(question) {
    return PLACES.filter((place) => question.max[place] > 0);
}

export function validateBaseTen(spec) {
    const copy = copyProblem(spec);
    if (copy) return copy;
    if (spec.mode !== "value" && spec.mode !== "places") return "needs a mode of value or places";
    const start = placeBag(spec.start);
    const target = placeBag(spec.target);
    const max = placeBag(spec.max);
    if (!start || !target || !max) return "start, target, and max need hundreds, tens, and ones";
    if (max.ones < 1 && max.tens < 1 && max.hundreds < 1) return "at least one place can hold a block";
    for (const place of PLACES) {
        if (start[place] > max[place] || target[place] > max[place]) return `${place} does not fit the tray`;
    }
    if (samePlaces(start, target)) return "the blocks already show the answer";
    if (spec.mode === "places" && blockValue(start) !== blockValue(target)) return "a trade must keep the same number";
    if (spec.mode === "value" && PLACES.some((place) => target[place] > 9)) return "build the number with at most 9 in each place";
    return null;
}

export function prepareBaseTen(spec) {
    const target = placeBag(spec.target);
    return {
        type: "base-ten",
        mode: spec.mode,
        text: spec.text.trim(),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
        correct: placesText(target),
        start: placeBag(spec.start),
        target,
        max: placeBag(spec.max),
        hintPlace: PLACES.includes(spec.hintPlace) ? spec.hintPlace : "tens",
    };
}

export function helpBaseTen() {
    return "Add or remove blocks with the buttons. Arrow keys change the selected place. Press T to trade up and B to break a block. Then press Check.";
}

export function describeBaseTen(question, state) {
    const places = state || question.start;
    return `Base-ten blocks. ${placesText(places)}. ${question.mode === "places" ? "Trade until the blocks match the story." : "Build the number with the blocks."}`;
}

export function createBaseTenState(question) {
    const visible = placesFor(question);
    return {
        hundreds: question.start.hundreds,
        tens: question.start.tens,
        ones: question.start.ones,
        place: visible[0] || "ones",
        held: false,
        hinted: false,
        highlight: null,
    };
}

function placeName(place) {
    return place.charAt(0).toUpperCase() + place.slice(1);
}

function announce(state) {
    return `${placeName(state.place)} selected. ${state[state.place]} ${state.place}. The number is ${blockValue(state)}.`;
}

export function reduceBaseTen(question, state, key) {
    const visible = placesFor(question);
    const next = { ...state };
    const index = Math.max(0, visible.indexOf(state.place));
    if (key === "ArrowRight") {
        next.place = visible[Math.min(visible.length - 1, index + 1)];
        return { state: next, live: announce(next), handled: true };
    }
    if (key === "ArrowLeft") {
        next.place = visible[Math.max(0, index - 1)];
        return { state: next, live: announce(next), handled: true };
    }
    if (key === "ArrowUp") {
        if (state[state.place] >= question.max[state.place]) {
            return { state, live: `No more ${state.place} fit in the tray.`, handled: true };
        }
        next[state.place] += 1;
        return { state: next, live: announce(next), handled: true };
    }
    if (key === "ArrowDown") {
        if (state[state.place] <= 0) {
            return { state, live: `There are no ${state.place} to remove.`, handled: true };
        }
        next[state.place] -= 1;
        return { state: next, live: announce(next), handled: true };
    }
    if (key === "t" || key === "T") {
        const up = NEXT_UP[state.place];
        if (!up || state[state.place] < 10 || state[up] >= question.max[up]) {
            return { state, live: `You need 10 ${state.place} to trade, and room for the next block.`, handled: true };
        }
        next[state.place] -= 10;
        next[up] += 1;
        return { state: next, live: `Traded 10 ${state.place} for 1 ${SINGULAR[up]}. ${announce(next)}`, handled: true };
    }
    if (key === "b" || key === "B") {
        const down = NEXT_DOWN[state.place];
        if (!down || state[state.place] < 1 || state[down] + 10 > question.max[down]) {
            return { state, live: `There is no ${SINGULAR[state.place]} you can break here.`, handled: true };
        }
        next[state.place] -= 1;
        next[down] += 10;
        return { state: next, live: `Broke 1 ${SINGULAR[state.place]} into 10 ${down}. ${announce(next)}`, handled: true };
    }
    if (key === "Enter" || key === " ") {
        next.held = !state.held;
        const live = next.held
            ? `Picked up the ${state.place}. Press T to trade 10 for the next place, or B to break one block.`
            : `Dropped the ${state.place}. ${announce(next)}`;
        return { state: next, live, handled: true };
    }
    return { state, live: "", handled: false };
}

export function checkBaseTen(question, state) {
    if (!state) return false;
    return PLACES.every((place) => state[place] === question.target[place]);
}

export function hintBaseTen(question, state) {
    const place = placesFor(question).includes(question.hintPlace) ? question.hintPlace : placesFor(question)[0];
    if (state.hinted && state.highlight === place) {
        return { state, live: `The ${place} are still marked.` };
    }
    return {
        state: { ...state, hinted: true, highlight: place, place },
        live: `Hint: look at the ${place}.`,
    };
}

export function solvedBaseTen(question) {
    return {
        hundreds: question.target.hundreds,
        tens: question.target.tens,
        ones: question.target.ones,
        place: placesFor(question)[0] || "ones",
        held: false,
        hinted: false,
        highlight: null,
    };
}

function drawBlocks(doc, place, count) {
    const shown = Math.min(count, 10);
    const across = place === "ones" ? 5 : place === "tens" ? 5 : 4;
    const cell = place === "hundreds" ? 36 : place === "tens" ? 18 : 28;
    const tall = place === "tens" ? 44 : cell;
    const cols = Math.max(1, Math.min(across, Math.max(shown, 1)));
    const rows = Math.max(1, Math.ceil(Math.max(shown, 1) / cols));
    const width = Math.max(72, cols * cell);
    const height = Math.max(48, rows * tall);
    const picture = svg(doc, "svg", {
        viewBox: `0 0 ${width} ${height}`,
        class: "hands-on-svg",
        role: "presentation",
        "aria-hidden": "true",
        focusable: "false",
    });
    picture.style.maxWidth = `${Math.max(96, width * 2)}px`;
    for (let index = 0; index < shown; index += 1) {
        const x = (index % cols) * cell;
        const y = Math.floor(index / cols) * tall;
        if (place === "hundreds") {
            picture.append(svg(doc, "rect", { x, y, width: cell - 4, height: cell - 4, rx: 3, fill: "#9af7ff", stroke: "#1a1440", "stroke-width": 2 }));
        } else if (place === "tens") {
            picture.append(svg(doc, "rect", { x, y, width: cell - 4, height: tall - 6, rx: 2, fill: "#ffe14a", stroke: "#1a1440", "stroke-width": 2 }));
        } else {
            picture.append(svg(doc, "rect", { x: x + 2, y: y + 2, width: cell - 8, height: cell - 8, rx: 3, fill: "#ffffff", stroke: "#40368a", "stroke-width": 2 }));
        }
    }
    if (shown === 0) {
        picture.append(svg(doc, "rect", { x: 1, y: 1, width: width - 2, height: height - 2, rx: 8, fill: "none", stroke: "#7ef6ff", "stroke-width": 2, "stroke-dasharray": "6 6" }));
    }
    return picture;
}

export function createBaseTenView(doc, question, actions) {
    const root = el(doc, "div", "hands-on");
    root.dataset.type = "base-ten";
    const note = el(doc, "p", "hands-on-note");
    const total = el(doc, "p", "block-total");
    const columns = el(doc, "div", "place-columns");
    const hosts = new Map();
    const columnNodes = new Map();

    function act(place, key) {
        if (actions.locked()) return;
        const result = reduceBaseTen(question, { ...actions.getState(), place }, key);
        actions.commit(result.state, result.live);
    }

    for (const place of placesFor(question)) {
        const column = el(doc, "div", "place-column");
        column.dataset.place = place;
        const label = el(doc, "p", "place-label", placeName(place));
        const host = el(doc, "div", "place-picture");
        const count = el(doc, "p", "place-count", "0");
        count.dataset.countFor = place;
        const add = button(doc, { key: `add-${place}`, text: `Add a ${SINGULAR[place]}`, place });
        const remove = button(doc, { key: `remove-${place}`, text: `Remove a ${SINGULAR[place]}`, place });
        add.addEventListener("click", () => act(place, "ArrowUp"));
        remove.addEventListener("click", () => act(place, "ArrowDown"));
        for (const control of [add, remove]) {
            control.addEventListener("focus", () => {
                if (actions.locked()) return;
                const current = actions.getState();
                if (current.place === place) return;
                actions.commit({ ...current, place }, `${placeName(place)} selected. ${current[place]} ${place}.`);
            });
        }
        column.append(label, host, count, add, remove);
        columns.append(column);
        hosts.set(place, host);
        columnNodes.set(place, column);
    }

    const trades = el(doc, "div", "hands-row");
    const tradeSpecs = [
        ["ones", "t", "Trade 10 ones for 1 ten", question.max.tens > 0 && question.max.ones >= 10],
        ["tens", "b", "Trade 1 ten for 10 ones", question.max.tens > 0 && question.max.ones >= 10],
        ["tens", "t", "Trade 10 tens for 1 hundred", question.max.hundreds > 0 && question.max.tens >= 10],
        ["hundreds", "b", "Trade 1 hundred for 10 tens", question.max.hundreds > 0 && question.max.tens >= 10],
    ];
    for (const [place, key, text, show] of tradeSpecs) {
        if (!show) continue;
        const trade = button(doc, { key: `trade-${place}-${key}`, text });
        trade.addEventListener("click", () => act(place, key));
        trades.append(trade);
    }

    const workspace = button(doc, {
        key: "blocks",
        text: "Blocks",
        label: "Blocks",
        className: "hands-button hands-workspace",
    });
    workspace.dataset.handsActivate = "model";
    workspace.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight ArrowUp ArrowDown Enter Space");

    root.append(note, total, columns, trades, workspace, checkButton(doc, actions));
    listenKeys(root, actions, question, reduceBaseTen);

    function sync(state, { locked }) {
        note.textContent = describeBaseTen(question, state);
        total.textContent = `The number is ${blockValue(state)}.`;
        const summary = state.held ? `Holding ${state.place}` : `${placeName(state.place)}: ${state[state.place]}`;
        workspace.textContent = summary;
        workspace.setAttribute("aria-label", `${summary}. Arrow keys change place and count. T trades up. B breaks a block.`);
        for (const place of placesFor(question)) {
            const host = hosts.get(place);
            host.replaceChildren(drawBlocks(doc, place, state[place]));
            const count = columnNodes.get(place).querySelector("[data-count-for]");
            count.textContent = String(state[place]);
            const column = columnNodes.get(place);
            const hinted = state.highlight === place;
            column.classList.toggle("is-hint", hinted);
            column.classList.toggle("is-selected", state.place === place);
            if (hinted) column.dataset.hint = "true";
            else delete column.dataset.hint;
        }
        setDisabled(root, locked);
    }

    return { root, sync };
}

export const baseTenType = {
    id: "base-ten",
    validate: validateBaseTen,
    prepare: prepareBaseTen,
    createState: createBaseTenState,
    reduce: reduceBaseTen,
    check: checkBaseTen,
    applyHint: hintBaseTen,
    solvedState: solvedBaseTen,
    help: helpBaseTen,
    describe(question) {
        return describeBaseTen(question, createBaseTenState(question));
    },
    createView: createBaseTenView,
};
