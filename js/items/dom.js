// Small DOM helpers for the hands-on views. No framework and no new dependencies.

export function el(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

export function button(doc, { key, text, label, className, place }) {
    const node = el(doc, "button", className || "hands-button", text);
    node.type = "button";
    node.dataset.handsKey = key;
    if (label) node.setAttribute("aria-label", label);
    if (place) node.dataset.place = place;
    return node;
}

export function sentenceStrip(doc) {
    const picture = svg(doc, "svg", {
        viewBox: "0 0 640 36",
        class: "hands-on-svg",
        role: "presentation",
        "aria-hidden": "true",
        focusable: "false",
    });
    picture.append(svg(doc, "rect", {
        x: 4,
        y: 4,
        width: 632,
        height: 28,
        rx: 14,
        fill: "#2a2160",
        stroke: "#9af7ff",
        "stroke-width": 3,
    }));
    return picture;
}

export function svg(doc, name, attrs) {
    const node = doc.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs || {})) {
        if (value != null) node.setAttribute(key, String(value));
    }
    return node;
}

export function checkButton(doc, actions) {
    const check = button(doc, { key: "check", text: "Check", className: "btn-large hands-check" });
    check.addEventListener("click", () => {
        if (!actions.locked()) actions.check();
    });
    return check;
}

export function setDisabled(root, locked) {
    for (const control of root.querySelectorAll("button")) control.disabled = Boolean(locked);
}

// Arrow keys always drive the model. Enter and Space do too, but only on the
// control marked data-hands-activate="model", so a normal button still clicks.
export function listenKeys(root, actions, question, reduce) {
    root.addEventListener("keydown", (event) => {
        if (actions.locked()) return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.target?.dataset?.handsKey === "check") return;
        if ((event.key === "Enter" || event.key === " ") && event.target?.dataset?.handsActivate !== "model") return;
        const result = reduce(question, actions.getState(), event.key);
        if (!result.handled) return;
        event.preventDefault();
        event.stopPropagation();
        actions.commit(result.state, result.live);
        if (result.focus) {
            const next = root.querySelector(`[data-hands-key="${result.focus}"]`);
            if (next && !next.hidden && !next.disabled) next.focus();
        }
    });
}
