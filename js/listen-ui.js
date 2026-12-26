// Listen buttons, the sound toggle, and picture cues. Speech itself lives
// in read-aloud.js so unit tests can cover it without the page.

import { cueKind, cueLabel, iconMarkup, iconNode, setButtonIcon, STRAND_ICON } from "./icons.js";
import { createReadAloud } from "./read-aloud.js";

const hosts = new WeakMap();

function storageFor(doc, storage) {
    if (storage) return storage;
    try {
        return doc.defaultView?.localStorage || null;
    } catch {
        return null;
    }
}

export function audioFor(doc, storage) {
    if (!doc) return createReadAloud({ storage });
    const existing = hosts.get(doc);
    if (existing) return existing.audio;
    const audio = createReadAloud({ view: doc.defaultView, storage: storageFor(doc, storage) });
    hosts.set(doc, { audio, buttons: new Set() });
    return audio;
}

function hostFor(doc) {
    audioFor(doc);
    return hosts.get(doc);
}

function visible(node) {
    if (!node || node.hidden) return false;
    if (node.closest?.("[hidden], .hidden")) return false;
    return true;
}

function paintListenButton(button, audio, speakingThis) {
    if (!button) return;
    const ready = audio.available();
    button.hidden = !ready;
    button.disabled = !ready;
    if (!ready) return;
    const muted = audio.isMuted();
    const pressed = Boolean(speakingThis);
    button.setAttribute("aria-pressed", pressed ? "true" : "false");
    button.dataset.muted = muted ? "true" : "false";
    button.classList.toggle("is-speaking", pressed);
    button.classList.toggle("is-muted", muted);
    const listenLabel = button.dataset.listenLabel || "Listen";
    if (pressed) {
        setButtonIcon(button, "stop", "Stop");
        button.setAttribute("aria-label", button.dataset.stopLabel || "Stop reading");
    } else if (muted) {
        setButtonIcon(button, "muted", "Muted");
        button.setAttribute("aria-label", "Sound is muted. Turn sound on to listen.");
    } else {
        setButtonIcon(button, "listen", "Listen");
        button.setAttribute("aria-label", listenLabel);
    }
}

function paintSoundButton(button, audio) {
    if (!button) return;
    const ready = audio.available();
    button.hidden = !ready;
    button.disabled = !ready;
    if (!ready) return;
    const muted = audio.isMuted();
    button.setAttribute("aria-pressed", muted ? "true" : "false");
    button.dataset.muted = muted ? "true" : "false";
    setButtonIcon(button, muted ? "muted" : "soundOn", muted ? "Muted" : "Sound on");
    button.setAttribute("aria-label", muted ? "Muted. Turn sound on." : "Sound on. Mute reading.");
}

function refresh(doc) {
    const host = hostFor(doc);
    const audio = host.audio;
    for (const button of host.buttons) {
        const speakingThis = audio.isSpeaking() && button.dataset.speaking === "true";
        paintListenButton(button, audio, speakingThis);
    }
    for (const button of doc.querySelectorAll("[data-sound-toggle]")) {
        paintSoundButton(button, audio);
    }
    const live = doc.getElementById("audio-live");
    if (live) {
        if (!audio.available()) live.textContent = "";
        else if (audio.isMuted()) live.textContent = "Sound is muted.";
        else live.textContent = "";
    }
}

export function stopSpeech(doc) {
    const host = hosts.get(doc);
    if (!host) return;
    for (const button of host.buttons) delete button.dataset.speaking;
    host.audio.stop();
    refresh(doc);
}

export function makeListenButton(doc, { id, label, stopLabel, getText }) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "btn-listen";
    if (id) button.id = id;
    button.dataset.listenLabel = label || "Listen";
    button.dataset.stopLabel = stopLabel || "Stop reading";
    button.setAttribute("aria-pressed", "false");
    bindListenButton(doc, button, getText);
    return button;
}

export function bindListenButton(doc, button, getText) {
    if (!button) return button;
    const host = hostFor(doc);
    host.buttons.add(button);
    if (button.dataset.boundListen === "true") {
        button.__getText = getText;
        paintListenButton(button, host.audio, false);
        return button;
    }
    button.dataset.boundListen = "true";
    button.__getText = getText;
    button.addEventListener("click", () => {
        const audio = host.audio;
        if (!audio.available()) return;
        if (button.dataset.speaking === "true" && audio.isSpeaking()) {
            stopSpeech(doc);
            return;
        }
        if (audio.isMuted()) {
            refresh(doc);
            const live = doc.getElementById("audio-live");
            if (live) live.textContent = "Sound is muted. Turn sound on to listen.";
            return;
        }
        stopSpeech(doc);
        const text = typeof button.__getText === "function" ? button.__getText() : button.__getText;
        const started = audio.speak(text);
        button.dataset.speaking = started ? "true" : "false";
        refresh(doc);
    });
    paintListenButton(button, host.audio, false);
    return button;
}

export function attachListen(doc, parent, getText, options = {}) {
    if (!parent) return null;
    let button = options.id ? doc.getElementById(options.id) : parent.querySelector(":scope > .btn-listen");
    if (!button) {
        button = makeListenButton(doc, {
            id: options.id,
            label: options.label,
            stopLabel: options.stopLabel,
            getText,
        });
        parent.append(button);
    } else {
        bindListenButton(doc, button, getText);
    }
    return button;
}

function ensureSoundButton(doc, parent, id) {
    if (!parent) return null;
    let button = id ? doc.getElementById(id) : parent.querySelector("[data-sound-toggle]");
    if (!button) {
        button = doc.createElement("button");
        button.type = "button";
        button.className = "btn-sound";
        if (id) button.id = id;
        parent.append(button);
    }
    button.dataset.soundToggle = "true";
    button.classList.add("btn-sound");
    if (button.dataset.boundSound !== "true") {
        button.dataset.boundSound = "true";
        button.addEventListener("click", () => {
            const audio = audioFor(doc);
            stopSpeech(doc);
            audio.toggleMuted();
            refresh(doc);
        });
    }
    paintSoundButton(button, audioFor(doc));
    return button;
}

function decorateStaticIcons(doc) {
    const pairs = [
        ["btn-hero", "start"],
        ["btn-hint", "hint"],
        ["btn-next", "next"],
        ["btn-continue", "next"],
        ["btn-mission-next", "next"],
        ["btn-quit", "back"],
        ["btn-map-back", "map"],
        ["btn-missions-back", "back"],
        ["btn-mission-quit", "back"],
        ["btn-placement-quit", "back"],
        ["btn-look-back", "back"],
        ["btn-rewards-back", "back"],
        ["region-panel-close", "map"],
        ["btn-family-back", "back"],
        ["btn-placement-map", "map"],
        ["btn-placement-begin", "start"],
        ["btn-placement-home", "back"],
    ];
    for (const [id, icon] of pairs) {
        const button = doc.getElementById(id);
        if (!button || button.querySelector(".ui-icon")) continue;
        const label = button.id === "btn-hero"
            ? (doc.getElementById("hero-label")?.textContent || button.textContent)
            : button.textContent;
        if (button.id === "btn-hero") {
            const star = button.querySelector(".choice-icon");
            if (star) star.setAttribute("aria-hidden", "true");
            continue;
        }
        setButtonIcon(button, icon, label.trim());
    }
}

export function paintCue(doc, host, info) {
    if (!host) return;
    const kind = cueKind(info);
    host.replaceChildren();
    if (!kind) {
        host.hidden = true;
        host.removeAttribute("data-cue");
        return;
    }
    host.hidden = false;
    host.dataset.cue = kind;
    host.setAttribute("aria-hidden", "true");
    host.innerHTML = iconMarkup(kind);
    host.title = cueLabel(kind);
}

export function paintStrandIcon(doc, node, strand) {
    if (!node) return;
    const kind = STRAND_ICON[strand] || "word";
    let mark = node.querySelector(":scope > .strand-icon");
    if (!mark) {
        mark = doc.createElement("span");
        mark.className = "strand-icon";
        mark.setAttribute("aria-hidden", "true");
        node.prepend(mark);
    }
    mark.innerHTML = iconMarkup(kind);
}

export function paintHeaderCue(doc, heading, skillLabel, skill) {
    if (heading && skill) {
        heading.dataset.strand = skill.strand || "";
        let mark = heading.querySelector(":scope > .header-strand-icon");
        if (!mark) {
            mark = doc.createElement("span");
            mark.className = "header-strand-icon";
            mark.setAttribute("aria-hidden", "true");
            heading.prepend(mark);
        }
        mark.innerHTML = iconMarkup(STRAND_ICON[skill.strand] || "word");
    }
    if (skillLabel && skill) {
        skillLabel.dataset.strand = skill.strand || "";
    }
}

export function watchNavigation(doc) {
    const stopIfHidden = () => {
        const host = hosts.get(doc);
        if (!host || !host.audio.isSpeaking()) return;
        for (const button of host.buttons) {
            if (button.dataset.speaking === "true" && !visible(button)) {
                stopSpeech(doc);
                return;
            }
        }
    };
    const Observer = doc.defaultView?.MutationObserver;
    if (typeof Observer === "function") {
        const observer = new Observer(stopIfHidden);
        observer.observe(doc.body, { attributes: true, subtree: true, attributeFilter: ["class", "hidden"] });
    }
    const view = doc.defaultView;
    view?.addEventListener?.("pagehide", () => stopSpeech(doc));
    doc.addEventListener("visibilitychange", () => {
        if (doc.hidden) stopSpeech(doc);
    });
}

export function mountListenUi(doc, storage) {
    const audio = audioFor(doc, storage);
    audio.onChange(() => {
        const host = hostFor(doc);
        if (!audio.isSpeaking()) {
            for (const button of host.buttons) delete button.dataset.speaking;
        }
        refresh(doc);
    });

    const homeBar = doc.querySelector("#subject-screen .home-bar");
    if (homeBar && !doc.getElementById("btn-sound")) {
        const tools = doc.createElement("div");
        tools.className = "home-bar-tools";
        const grownup = doc.getElementById("link-family");
        ensureSoundButton(doc, tools, "btn-sound");
        if (grownup) tools.append(grownup);
        homeBar.append(tools);
    } else {
        ensureSoundButton(doc, homeBar, "btn-sound");
    }

    const headers = [
        ["#game-screen .header", "btn-sound-game"],
        ["#placement-screen .header", "btn-sound-placement"],
        ["#mission-screen .header", "btn-sound-mission"],
        ["#map-screen", "btn-sound-map"],
        ["#missions-screen", "btn-sound-missions"],
        ["#look-screen", "btn-sound-look"],
        ["#rewards-screen", "btn-sound-rewards"],
        ["#family-screen", "btn-sound-family"],
        ["#placement-result", "btn-sound-result"],
    ];
    for (const [selector, id] of headers) {
        const parent = doc.querySelector(selector);
        if (!parent) continue;
        let slot = parent.querySelector(":scope > .sound-slot");
        if (!slot) {
            slot = doc.createElement("div");
            slot.className = "sound-slot";
            if (parent.classList.contains("header")) parent.append(slot);
            else parent.insertBefore(slot, parent.firstChild);
        }
        ensureSoundButton(doc, slot, id);
        if (parent.classList.contains("header")) {
            const quit = parent.querySelector(".btn-small");
            if (quit) parent.insertBefore(slot, quit);
        }
    }

    const familyYear = doc.getElementById("family-year");
    if (familyYear && !doc.getElementById("family-sound")) {
        const card = doc.createElement("section");
        card.id = "family-sound";
        card.className = "family-card family-noprint";
        card.setAttribute("aria-labelledby", "family-sound-title");
        const title = doc.createElement("h2");
        title.id = "family-sound-title";
        title.textContent = "Sound";
        const lead = doc.createElement("p");
        lead.textContent = "Listen reads a greeting, a question, a hint, or a mission aloud on this device. Nothing is sent anywhere. The same Sound on or Muted choice is on the child's screens.";
        card.append(title, lead);
        ensureSoundButton(doc, card, "btn-sound-family-card");
        familyYear.after(card);
    }

    if (!doc.getElementById("audio-live")) {
        const live = doc.createElement("p");
        live.id = "audio-live";
        live.className = "sr-only";
        live.setAttribute("role", "status");
        live.setAttribute("aria-live", "polite");
        doc.getElementById("app")?.append(live);
    }

    const staticListens = [
        ["btn-listen-home", () => doc.getElementById("home-speech")?.textContent || "", "Listen to Noor", "Stop reading Noor's greeting"],
        ["btn-listen-question", () => doc.getElementById("question-text")?.textContent || "", "Listen to the question", "Stop reading the question"],
        ["btn-listen-worked", () => {
            const kicker = doc.getElementById("worked-kicker")?.textContent || "";
            const question = doc.getElementById("question-text")?.textContent || "";
            const steps = [...doc.querySelectorAll("#worked-steps .worked-step")].map((node) => node.textContent).join(" ");
            return `${kicker} ${question} ${steps}`.trim();
        }, "Listen to the worked example", "Stop reading the worked example"],
        ["btn-listen-feedback", () => doc.getElementById("feedback")?.textContent || "", "Listen to the feedback", "Stop reading the feedback"],
        ["btn-listen-placement", () => doc.getElementById("placement-question")?.textContent || "", "Listen to the warm-up question", "Stop reading the warm-up question"],
        ["btn-listen-mission-lead", () => `${doc.getElementById("mission-heading")?.textContent || ""}. ${doc.getElementById("mission-lead")?.textContent || ""}`, "Listen to the story", "Stop reading the story"],
        ["btn-listen-mission", () => doc.getElementById("mission-question")?.textContent || "", "Listen to the mission prompt", "Stop reading the mission prompt"],
        ["btn-listen-mission-feedback", () => doc.getElementById("mission-feedback")?.textContent || "", "Listen to the mission feedback", "Stop reading the mission feedback"],
    ];
    for (const [id, getText, label, stopLabel] of staticListens) {
        const button = doc.getElementById(id);
        if (!button) continue;
        button.dataset.listenLabel = label;
        button.dataset.stopLabel = stopLabel;
        bindListenButton(doc, button, getText);
    }
    doc.getElementById("btn-listen-home")?.classList.add("btn-listen-compact");

    decorateStaticIcons(doc);
    watchNavigation(doc);
    refresh(doc);
    return audio;
}

export function syncButtonLabel(button, icon, label) {
    setButtonIcon(button, icon, label);
}

export { iconNode };
