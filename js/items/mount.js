// Mount one hands-on question into a container. The same mount is used by a
// normal round and by a Leader Mission question step.

import { getType, isHandsOn, itemHelp } from "./registry.js";

export { isHandsOn, itemHelp };

export function mountItem(doc, container, question, { onCheck }) {
    const type = getType(question.type);
    let state = type.createState(question);
    let locked = false;
    const live = doc.createElement("p");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    const actions = {
        root: null,
        getState: () => state,
        locked: () => locked,
        commit(next, announcement) {
            if (locked) return;
            state = next;
            view.sync(state, { locked });
            if (announcement) live.textContent = announcement;
        },
        check() {
            if (locked) return;
            onCheck(state);
        },
    };
    const view = type.createView(doc, question, actions);
    actions.root = view.root;
    container.replaceChildren(view.root, live);
    view.sync(state, { locked: false });
    return {
        getState: () => state,
        showHint() {
            const result = type.applyHint(question, state);
            state = result.state;
            view.sync(state, { locked });
            if (result.live) live.textContent = result.live;
        },
        reveal() {
            state = type.solvedState(question);
            locked = true;
            view.sync(state, { locked: true, reveal: true });
            live.textContent = `The answer is ${question.correct}.`;
        },
        lock() {
            locked = true;
            view.sync(state, { locked: true });
        },
    };
}
