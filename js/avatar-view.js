// The look builder. Every body, hair, covering, and mobility aid is here
// from the start. Pins, a cape, and a backpack appear after they grow.

import {
    BOTTOMS,
    BOTTOM_COLORS,
    CLOTH_COLORS,
    COVERS,
    GLASSES,
    HAIR,
    HAIR_COLORS,
    MOBILITY,
    SKINS,
    TOPS,
    avatarSvg,
} from "./avatar.js";
import { REWARDS, growingLine } from "./rewards.js";

const FIELDS = [
    ["skin", "Skin", SKINS, true],
    ["hair", "Hair", HAIR, false],
    ["hairColor", "Hair colour", HAIR_COLORS, true],
    ["cover", "Head covering", COVERS, false],
    ["glasses", "Glasses", GLASSES, false],
    ["mobility", "How you move", MOBILITY, false],
    ["top", "Top", TOPS, false],
    ["topColor", "Top colour", CLOTH_COLORS, true],
    ["bottom", "Bottom", BOTTOMS, false],
    ["bottomColor", "Bottom colour", BOTTOM_COLORS, true],
];

function option(doc, name, item, checked, swatch) {
    const label = doc.createElement("label");
    label.className = "choice";
    const input = doc.createElement("input");
    input.type = "radio";
    input.name = name;
    input.value = item.id;
    input.checked = checked;
    label.append(input);
    if (swatch) {
        const chip = doc.createElement("span");
        chip.className = "swatch";
        chip.style.background = item.hex;
        chip.setAttribute("aria-hidden", "true");
        label.append(chip);
    }
    const text = doc.createElement("span");
    text.textContent = item.label;
    label.append(text);
    return label;
}

function fieldset(doc, name, legend, items, current, swatch) {
    const group = doc.createElement("fieldset");
    const caption = doc.createElement("legend");
    caption.textContent = legend;
    const grid = doc.createElement("div");
    grid.className = "choice-grid";
    for (const item of items) grid.append(option(doc, name, item, item.id === current, swatch));
    group.append(caption, grid);
    return group;
}

function wearBox(doc, name, label, checked) {
    const wrap = doc.createElement("label");
    wrap.className = "choice";
    const input = doc.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.checked = checked;
    const text = doc.createElement("span");
    text.textContent = label;
    wrap.append(input, text);
    return wrap;
}

export function renderAvatarBuilder(doc, { avatar, rewards, evidence, onChange }) {
    const form = doc.getElementById("avatar-form");
    const preview = doc.getElementById("avatar-preview");
    if (!form || !preview) return;
    preview.innerHTML = avatarSvg(avatar, "avatar-preview-title");
    form.replaceChildren();
    for (const [name, legend, items, swatch] of FIELDS) {
        form.append(fieldset(doc, name, legend, items, avatar[name], swatch));
    }
    const note = doc.createElement("p");
    note.className = "look-note";
    note.textContent = "A hijab, headscarf, cap, or kufi uses your top colour. These choices are yours from the start.";
    form.append(note);

    const extras = doc.createElement("fieldset");
    const extrasLegend = doc.createElement("legend");
    extrasLegend.textContent = "Extras that grow from practice";
    extras.append(extrasLegend);
    const unlocked = new Set(Object.keys(rewards.unlocked || {}));
    const pins = REWARDS.filter((item) => item.kind === "pin");
    const pinGrid = doc.createElement("div");
    pinGrid.className = "choice-grid";
    pinGrid.append(option(doc, "pin", { id: "none", label: "No pin" }, avatar.pin === "none", false));
    const waiting = doc.createElement("ul");
    waiting.className = "reward-waiting";
    for (const item of pins) {
        if (unlocked.has(item.id)) {
            pinGrid.append(option(doc, "pin", { id: item.id, label: item.name }, avatar.pin === item.id, false));
        } else {
            const line = doc.createElement("li");
            line.textContent = growingLine(item, evidence);
            waiting.append(line);
        }
    }
    extras.append(pinGrid);
    const wear = doc.createElement("div");
    wear.className = "choice-grid";
    if (unlocked.has("cape")) wear.append(wearBox(doc, "cape", "Wear the cape", avatar.cape));
    else waiting.append(waitingLine(doc, "cape", evidence));
    if (unlocked.has("backpack")) wear.append(wearBox(doc, "backpack", "Wear the backpack", avatar.backpack));
    else waiting.append(waitingLine(doc, "backpack", evidence));
    extras.append(wear, waiting);
    form.append(extras);

    form.__avatar = avatar;
    form.__onChange = onChange;
    if (form.dataset.bound === "true") return;
    form.dataset.bound = "true";
    form.addEventListener("change", () => {
        form.__onChange(readLook(form, form.__avatar));
    });
}

function waitingLine(doc, id, evidence) {
    const line = doc.createElement("li");
    line.textContent = growingLine(REWARDS.find((item) => item.id === id), evidence);
    return line;
}

function readLook(form, previous) {
    const data = { ...previous };
    for (const input of form.querySelectorAll("input")) {
        if (input.type === "radio" && input.checked) data[input.name] = input.value;
        if (input.type === "checkbox") data[input.name] = input.checked;
    }
    if (!form.querySelector('input[name="cape"]')) data.cape = false;
    if (!form.querySelector('input[name="backpack"]')) data.backpack = false;
    if (!form.querySelector("input[name=\"pin\"]:checked")) data.pin = "none";
    return data;
}
