// Drag a word into a sentence, or into the gap. Click-to-place is the pointer path
// that does not need a drag. Enter picks up and drops. Arrow keys move.

import { shuffle } from "../shuffle.js";
import { button, checkButton, el, listenKeys, sentenceStrip, setDisabled } from "./dom.js";
import { copyProblem } from "./format.js";

function cleanWords(list) {
    if (!Array.isArray(list) || list.length < 2) return null;
    const words = [];
    for (const item of list) {
        if (typeof item !== "string" || !item.trim()) return null;
        words.push(item.trim());
    }
    if (new Set(words).size !== words.length) return null;
    return words;
}

export function validateDragWord(spec) {
    const copy = copyProblem(spec);
    if (copy) return copy;
    if (spec.mode === "order") {
        const words = cleanWords(spec.words);
        if (!words || words.length < 3 || words.length > 8) return "an order sentence needs 3 to 8 different words";
        return null;
    }
    if (spec.mode === "gap") {
        const choices = cleanWords(spec.choices);
        if (!choices || choices.length < 3 || choices.length > 4) return "a gap needs 3 or 4 different words";
        if (typeof spec.answer !== "string" || !choices.includes(spec.answer.trim())) return "the answer must be one of the words";
        if (typeof spec.lead !== "string" || typeof spec.tail !== "string") return "a gap needs the words before and after it";
        if (typeof spec.sentence !== "string" || !spec.sentence.includes(spec.answer.trim())) return "the finished sentence must contain the answer";
        return null;
    }
    return "mode must be order or gap";
}

export function prepareDragWord(spec) {
    if (spec.mode === "order") {
        const words = spec.words.map((text, index) => ({ id: `w${index}`, text: text.trim() }));
        return {
            type: "drag-word",
            mode: "order",
            text: spec.text.trim(),
            hint: spec.hint.trim(),
            explanation: spec.explanation.trim(),
            correct: words.map((word) => word.text).join(" "),
            words,
            solution: words.map((word) => word.id),
            lead: "",
            tail: "",
        };
    }
    const choices = spec.choices.map((text, index) => ({ id: `c${index}`, text: text.trim() }));
    const answer = choices.find((word) => word.text === spec.answer.trim());
    return {
        type: "drag-word",
        mode: "gap",
        text: spec.text.trim(),
        hint: spec.hint.trim(),
        explanation: spec.explanation.trim(),
        correct: spec.sentence.trim(),
        words: choices,
        solution: [answer.id],
        lead: spec.lead.trim(),
        tail: spec.tail.trim(),
    };
}

export function helpDragWord() {
    return "Tap a word, then tap a space. Or press Enter to pick up a word, move with the arrow keys, and press Enter to drop it. Then press Check.";
}

function textOf(question, id) {
    return question.words.find((word) => word.id === id)?.text || "";
}

export function describeDrag(question, state) {
    if (!state) return question.mode === "gap" ? "Choose a word for the gap." : "Put the words in order.";
    const holding = state.picked ? ` Holding ${textOf(question, state.picked)}.` : "";
    const built = state.slots.map((id) => (id ? textOf(question, id) : "blank")).join(", ");
    return `Sentence spaces: ${built}.${holding}`;
}

export function createDragState(question) {
    return {
        bank: shuffle(question.words.map((word) => word.id)),
        slots: question.solution.map(() => null),
        zone: "bank",
        index: 0,
        picked: null,
        hinted: false,
        hintId: null,
    };
}

function focusFor(question, state) {
    if (state.zone === "slots") return `slot-${state.index}`;
    const id = state.bank[state.index];
    return id ? `bank-${id}` : "bank";
}

function cloneDrag(state) {
    return { ...state, bank: [...state.bank], slots: [...state.slots] };
}

export function reduceDrag(question, state, key) {
    const next = cloneDrag(state);
    const zoneLength = () => (next.zone === "bank" ? next.bank.length : next.slots.length);
    if (key === "ArrowRight") {
        if (zoneLength() === 0) return { state, live: "Nothing in this row.", handled: true };
        next.index = Math.min(zoneLength() - 1, state.index + 1);
        return { state: next, live: describeDrag(question, next), handled: true, focus: focusFor(question, next) };
    }
    if (key === "ArrowLeft") {
        if (zoneLength() === 0) return { state, live: "Nothing in this row.", handled: true };
        next.index = Math.max(0, state.index - 1);
        return { state: next, live: describeDrag(question, next), handled: true, focus: focusFor(question, next) };
    }
    if (key === "ArrowDown") {
        next.zone = "slots";
        next.index = Math.min(Math.max(0, state.zone === "slots" ? state.index : 0), next.slots.length - 1);
        return { state: next, live: describeDrag(question, next), handled: true, focus: focusFor(question, next) };
    }
    if (key === "ArrowUp") {
        next.zone = "bank";
        next.index = Math.min(state.index, Math.max(0, next.bank.length - 1));
        return { state: next, live: describeDrag(question, next), handled: true, focus: focusFor(question, next) };
    }
    if (key === "Enter" || key === " ") return activateDrag(question, next);
    return { state, live: "", handled: false };
}

function activateDrag(question, state) {
    const next = state.bank === undefined ? cloneDrag(state) : state;
    if (next.zone === "bank") {
        if (next.picked) {
            if (!next.bank.includes(next.picked)) next.bank.push(next.picked);
            const returned = textOf(question, next.picked);
            next.picked = null;
            next.index = Math.max(0, next.bank.length - 1);
            return { state: next, live: `Put ${returned} back.`, handled: true, focus: focusFor(question, next) };
        }
        const id = next.bank[next.index];
        if (!id) return { state: next, live: "No word here.", handled: true };
        next.picked = id;
        next.bank = next.bank.filter((item) => item !== id);
        const slot = next.slots.findIndex((item) => item == null);
        next.zone = "slots";
        next.index = slot === -1 ? 0 : slot;
        return { state: next, live: `Picked up ${textOf(question, id)}.`, handled: true, focus: `slot-${next.index}` };
    }
    if (next.picked) {
        const previous = next.slots[next.index];
        next.slots[next.index] = next.picked;
        const dropped = textOf(question, next.picked);
        next.picked = null;
        if (previous) next.bank.push(previous);
        return { state: next, live: `Dropped ${dropped}.`, handled: true, focus: `slot-${next.index}` };
    }
    const id = next.slots[next.index];
    if (!id) return { state: next, live: "This space is empty.", handled: true, focus: `slot-${next.index}` };
    next.slots[next.index] = null;
    next.picked = id;
    return { state: next, live: `Picked up ${textOf(question, id)}.`, handled: true, focus: `slot-${next.index}` };
}

export function checkDrag(question, state) {
    if (!state || !Array.isArray(state.slots) || state.slots.some((id) => !id)) return false;
    const built = state.slots.map((id) => textOf(question, id)).join(" ");
    const answer = question.solution.map((id) => textOf(question, id)).join(" ");
    return built === answer;
}

export function hintDrag(question, state) {
    if (question.mode === "gap") {
        if (state.hinted && state.hintId) return { state, live: "One word is still marked." };
        return {
            state: { ...state, hinted: true, hintId: question.solution[0] },
            live: "One word in the bank is marked as a hint.",
        };
    }
    if (state.hinted && state.slots[0] === question.solution[0]) {
        return { state, live: "The first word is still in place." };
    }
    const id = question.solution[0];
    const slots = [...state.slots];
    let bank = state.bank.filter((item) => item !== id);
    for (let index = 0; index < slots.length; index += 1) {
        if (slots[index] === id) slots[index] = null;
    }
    if (slots[0] && slots[0] !== id) bank = [...bank, slots[0]];
    slots[0] = id;
    const picked = state.picked === id ? null : state.picked;
    return {
        state: { ...state, slots, bank, picked, hinted: true, hintId: id, zone: "slots", index: 0 },
        live: `Hint: the first word is ${textOf(question, id)}.`,
    };
}

export function solvedDrag(question) {
    const used = new Set(question.solution);
    return {
        slots: [...question.solution],
        bank: question.words.map((word) => word.id).filter((id) => !used.has(id)),
        zone: "slots",
        index: 0,
        picked: null,
        hinted: false,
        hintId: null,
    };
}

export function createDragView(doc, question, actions) {
    const root = el(doc, "div", "hands-on");
    root.dataset.type = "drag-word";
    const note = el(doc, "p", "hands-on-note");
    const holding = el(doc, "p", "hands-on-holding");
    const bankRow = el(doc, "div", "hands-row");
    bankRow.setAttribute("role", "group");
    bankRow.setAttribute("aria-label", "Word bank");
    const sentence = el(doc, "div", "sentence-row");
    sentence.setAttribute("role", "group");
    sentence.setAttribute("aria-label", "Sentence");
    if (question.lead) sentence.append(el(doc, "span", "sentence-text", question.lead));
    const slotButtons = question.solution.map((_, index) => {
        const slot = button(doc, { key: `slot-${index}`, text: "Empty", label: `Position ${index + 1}, empty` });
        slot.dataset.index = String(index);
        slot.addEventListener("click", () => activateAt(actions, question, "slots", index));
        slot.addEventListener("focus", () => follow(actions, "slots", index));
        return slot;
    });
    for (const slot of slotButtons) sentence.append(slot);
    if (question.tail) sentence.append(el(doc, "span", "sentence-text", question.tail));

    const bankButtons = new Map();
    for (const word of question.words) {
        const tile = button(doc, { key: `bank-${word.id}`, text: word.text, label: `Word ${word.text}` });
        tile.addEventListener("click", () => {
            const current = actions.getState();
            const index = current.bank.indexOf(word.id);
            if (index < 0) return;
            activateAt(actions, question, "bank", index);
        });
        tile.addEventListener("focus", () => {
            const current = actions.getState();
            const index = current.bank.indexOf(word.id);
            if (index < 0) return;
            follow(actions, "bank", index);
        });
        bankButtons.set(word.id, tile);
        bankRow.append(tile);
    }

    root.append(note, sentenceStrip(doc), holding, bankRow, sentence, checkButton(doc, actions));
    listenKeys(root, actions, question, reduceDrag);

    function sync(state, { locked }) {
        note.textContent = describeDrag(question, state);
        holding.textContent = state.picked ? `Holding ${textOf(question, state.picked)}.` : "Nothing picked up.";
        for (const word of question.words) {
            const tile = bankButtons.get(word.id);
            const inBank = state.bank.includes(word.id);
            tile.hidden = !inBank;
            tile.disabled = locked || !inBank;
            const hinted = state.hintId === word.id && question.mode === "gap" && inBank;
            tile.classList.toggle("is-hint", hinted);
            tile.setAttribute("aria-pressed", state.picked === word.id ? "true" : "false");
            if (hinted) tile.dataset.hint = "true";
            else delete tile.dataset.hint;
        }
        state.slots.forEach((id, index) => {
            const slot = slotButtons[index];
            const word = id ? textOf(question, id) : "";
            slot.textContent = word || "Empty";
            slot.setAttribute("aria-label", word ? `Position ${index + 1}, ${word}` : `Position ${index + 1}, empty`);
            const hinted = question.mode === "order" && state.hinted && index === 0 && id === question.solution[0];
            slot.classList.toggle("is-hint", hinted);
            if (hinted) slot.dataset.hint = "true";
            else delete slot.dataset.hint;
        });
        if (!locked) {
            for (const control of root.querySelectorAll("button")) {
                if (control.hidden) control.disabled = true;
                else if (control.dataset.handsKey !== "check") control.disabled = false;
            }
        } else {
            setDisabled(root, true);
        }
    }

    return { root, sync };
}

function follow(actions, zone, index) {
    if (actions.locked()) return;
    const current = actions.getState();
    if (current.zone === zone && current.index === index) return;
    actions.commit({ ...current, zone, index }, "");
}

function activateAt(actions, question, zone, index) {
    if (actions.locked()) return;
    const result = reduceDrag(question, { ...actions.getState(), zone, index }, "Enter");
    actions.commit(result.state, result.live);
    if (result.focus) {
        const next = actions.root?.querySelector?.(`[data-hands-key="${result.focus}"]`);
        if (next && !next.hidden) next.focus();
    }
}

export const dragWordType = {
    id: "drag-word",
    validate: validateDragWord,
    prepare: prepareDragWord,
    createState: createDragState,
    reduce: reduceDrag,
    check: checkDrag,
    applyHint: hintDrag,
    solvedState: solvedDrag,
    help: helpDragWord,
    describe(question) {
        return describeDrag(question, null);
    },
    createView(doc, question, actions) {
        const view = createDragView(doc, question, actions);
        actions.root = view.root;
        return view;
    },
};
