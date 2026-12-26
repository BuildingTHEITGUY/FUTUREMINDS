// Original inline SVG cues. Decorative icons stay aria-hidden.

const ICONS = {
    listen: '<path fill="currentColor" d="M4 9v6h3.2L12 19.5V4.5L7.2 9H4zm11.2.2a3.4 3.4 0 0 1 0 5.6l-1.3-1.5a1.6 1.6 0 0 0 0-2.6l1.3-1.5zm2.5-2.6a6.6 6.6 0 0 1 0 10.8l-1.3-1.5a4.7 4.7 0 0 0 0-7.8l1.3-1.5z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
    soundOn: '<path fill="currentColor" d="M4 9v6h3.2L12 19.5V4.5L7.2 9H4zm11.2.2a3.4 3.4 0 0 1 0 5.6l-1.3-1.5a1.6 1.6 0 0 0 0-2.6l1.3-1.5z"/>',
    muted: '<path fill="currentColor" d="M4 9v6h3.2L12 19.5V4.5L7.2 9H4zm11.1 1.1 1.4-1.4 1.8 1.8 1.8-1.8 1.4 1.4-1.8 1.8 1.8 1.8-1.4 1.4-1.8-1.8-1.8 1.8-1.4-1.4 1.8-1.8-1.8-1.8z"/>',
    start: '<path fill="currentColor" d="M12 2.5l2.1 6.4h6.7l-5.4 4 2.1 6.4L12 15.4 6.5 19.3l2.1-6.4-5.4-4h6.7z"/>',
    hint: '<path fill="currentColor" d="M12 3a6 6 0 0 1 3.4 10.9c-.6.4-1 1-1.1 1.7H9.7c-.1-.7-.5-1.3-1.1-1.7A6 6 0 0 1 12 3zm-2.2 14.2h4.4V19a1.2 1.2 0 0 1-1.2 1.2h-2A1.2 1.2 0 0 1 9.8 19v-1.8z"/>',
    example: '<path fill="currentColor" d="M6 4h9.5A2.5 2.5 0 0 1 18 6.5V20l-6-2.4L6 20V4zm2 2v10.6l4-1.6 4 1.6V6.5a.5.5 0 0 0-.5-.5H8z"/>',
    next: '<path fill="currentColor" d="M5 11h10.2l-3.6-3.6L13 6l6 6-6 6-1.4-1.4 3.6-3.6H5v-2z"/>',
    back: '<path fill="currentColor" d="M19 11H8.8l3.6-3.6L11 6l-6 6 6 6 1.4-1.4L8.8 13H19v-2z"/>',
    map: '<path fill="currentColor" d="M4 6.2 9.2 4l5.6 2.2L20 4v13.8L14.8 20l-5.6-2.2L4 20V6.2zm5.2.3v11.1l5.6 2.2V8.7L9.2 6.5z"/>',
    number: '<rect x="3.5" y="5" width="17" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M8 9h2.2v6H8V9zm4.2 0H16v1.6h-2.2l1.8 1.5c.6.5.9 1 .9 1.7 0 1.3-1.1 2.2-2.7 2.2-1.2 0-2.2-.5-2.7-1.3l1.4-1c.3.5.7.7 1.3.7.6 0 1-.3 1-.8 0-.3-.2-.6-.6-.9L12.2 11V9z"/>',
    calculate: '<path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z"/>',
    minus: '<path fill="currentColor" d="M5 11h14v2H5z"/>',
    fractions: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M12 4a8 8 0 0 1 0 16V4z"/>',
    ratio: '<circle cx="8" cy="12" r="3" fill="currentColor"/><circle cx="16" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
    algebra: '<path fill="currentColor" d="M6 17 10.2 7h2.1L16.5 17h-2.2l-.8-2.1H9l-.8 2.1H6zm3.6-3.8h3.3L11.2 9.4 9.6 13.2z"/>',
    word: '<path fill="currentColor" d="M5 6h14v2.2H5V6zm0 4.9h10V13H5v-2.1zm0 4.9h14V18H5v-2.2z"/>',
    noun: '<circle cx="12" cy="8" r="3" fill="currentColor"/><path fill="currentColor" d="M6.5 19c.8-3.2 2.8-4.8 5.5-4.8s4.7 1.6 5.5 4.8H6.5z"/>',
    verb: '<path fill="currentColor" d="M13 4 6 13h5l-1 7 8-10h-5l0-6z"/>',
    sentence: '<path fill="currentColor" d="M4 6h16v3H4V6zm0 5h12v3H4v-3zm0 5h16v3H4v-3z"/>',
    punctuation: '<path fill="currentColor" d="M8 7h3v6.2c0 2.2-1.1 3.6-3.2 4.3L7 16c1.2-.4 1.8-1.2 1.8-2.4H8V7zm7 0h3v6.2c0 2.2-1.1 3.6-3.2 4.3L14 16c1.2-.4 1.8-1.2 1.8-2.4H15V7z"/>',
    text: '<path fill="currentColor" d="M6 4h9l3 3v13H6V4zm8 1.8V8h2.2L14 5.8zM8 11h8v1.6H8V11zm0 3.2h8V16H8v-1.8z"/>',
    geometry: '<path fill="currentColor" d="M12 3.5 20.5 19h-17L12 3.5zm0 4.2L7.4 17h9.2L12 7.7z"/>',
    measure: '<path fill="currentColor" d="M4 8h16v8H4V8zm2 2v4h1.4v-2H9v2h1.4v-3H12v3h1.4v-2H15v2h1.4v-4H6z"/>',
    money: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M11 7h2v1.2c1.3.3 2.2 1.1 2.2 2.3 0 1.4-1.1 2.1-2.6 2.4l-.6.1c-.7.1-1 .3-1 .7 0 .4.4.7 1.2.7.7 0 1.2-.2 1.6-.6l1.2 1.1c-.6.7-1.5 1.1-2.8 1.2V17h-2v-1.1c-1.4-.3-2.4-1.2-2.4-2.5h2c0 .6.5 1 1.4 1 .8 0 1.2-.3 1.2-.7 0-.4-.3-.6-1.1-.8l-.7-.1C8.8 12.4 8 11.6 8 10.4c0-1.2.9-2 2.2-2.3V7z"/>',
    data: '<path fill="currentColor" d="M5 18V10h3v8H5zm5.5 0V6h3v12h-3zM16 18v-5h3v5h-3z"/>',
    animal: '<circle cx="8" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="8" r="1.6" fill="currentColor"/><circle cx="6.2" cy="12.2" r="1.5" fill="currentColor"/><circle cx="17.8" cy="12.2" r="1.5" fill="currentColor"/><ellipse cx="12" cy="14.5" rx="4.2" ry="3.4" fill="currentColor"/>',
};

export const STRAND_ICON = {
    number: "number",
    calculate: "calculate",
    fractions: "fractions",
    ratio: "ratio",
    algebra: "algebra",
    geometry: "geometry",
    measure: "measure",
    money: "money",
    data: "data",
    word: "word",
    sentence: "sentence",
    punctuation: "punctuation",
    text: "text",
};

export function iconMarkup(name) {
    const body = ICONS[name] || ICONS.word;
    return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function iconNode(doc, name) {
    const wrap = doc.createElement("span");
    wrap.className = "ui-icon-wrap";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = iconMarkup(name);
    return wrap;
}

export function setButtonIcon(button, name, label) {
    if (!button) return;
    const text = label == null ? button.textContent.trim() : String(label);
    button.replaceChildren();
    button.append(iconNode(button.ownerDocument, name));
    const span = button.ownerDocument.createElement("span");
    span.className = "btn-label";
    span.textContent = text;
    button.append(span);
}

export function cueKind({ year, strand, name, text, topic } = {}) {
    const schoolYear = Number(year);
    if (!(schoolYear >= 1 && schoolYear <= 2)) return null;
    const blob = `${strand || ""} ${name || ""} ${text || ""} ${topic || ""}`.toLowerCase();
    if (/\b(cat|dog|bird|animal|horse|fish|fox)\b/.test(blob)) return "animal";
    if (/\b(noun|naming word|plural)\b/.test(blob) || topic === "noun") return "noun";
    if (/\b(verb|doing word)\b/.test(blob) || topic === "verb") return "verb";
    if (strand === "punctuation" || /\b(full stop|question mark|capital letter|exclamation)\b/.test(blob)) {
        return "punctuation";
    }
    if (strand === "sentence") return "sentence";
    if (strand === "calculate" || /\b(take away|shares|plus|minus|add|subtract)\b/.test(blob)) return "calculate";
    if (strand === "number" || /\b(count|how many|stickers|steps)\b/.test(blob)) return "number";
    if (strand === "word") return "word";
    if (strand && STRAND_ICON[strand]) return STRAND_ICON[strand];
    return "number";
}

export function cueLabel(kind) {
    const labels = {
        number: "A counting picture",
        calculate: "An adding and taking away picture",
        minus: "A taking away picture",
        noun: "A naming word picture",
        verb: "A doing word picture",
        animal: "An animal picture",
        sentence: "A sentence picture",
        punctuation: "A punctuation picture",
        word: "A word picture",
        fractions: "A fractions picture",
        ratio: "A ratio picture",
        algebra: "An algebra picture",
        text: "A text picture",
        geometry: "A shapes picture",
        measure: "A measuring picture",
        money: "A money and time picture",
        data: "A chart picture",
    };
    return labels[kind] || "A picture cue";
}
