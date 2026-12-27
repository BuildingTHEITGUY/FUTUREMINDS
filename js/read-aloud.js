// Read-aloud for early readers. Uses the browser's own speechSynthesis.
// Nothing is sent to a server. Preferences stay in localStorage.

export const AUDIO_KEY = "futureminds.audio.v1";

export function defaultAudioPrefs() {
    return { version: 1, muted: false };
}

export function normalizeAudioPrefs(value) {
    const muted = Boolean(value && typeof value === "object" && value.muted === true);
    return { version: 1, muted };
}

export function loadAudioPrefs(storage) {
    if (!storage || typeof storage.getItem !== "function") return defaultAudioPrefs();
    try {
        const raw = storage.getItem(AUDIO_KEY);
        if (!raw) return defaultAudioPrefs();
        return normalizeAudioPrefs(JSON.parse(raw));
    } catch {
        return defaultAudioPrefs();
    }
}

export function saveAudioPrefs(storage, prefs) {
    const next = normalizeAudioPrefs(prefs);
    if (!storage || typeof storage.setItem !== "function") return next;
    try {
        storage.setItem(AUDIO_KEY, JSON.stringify(next));
    } catch {
        // A private window can refuse storage. The session still works.
    }
    return next;
}

// Turn a prompt into words a young child can hear. Placeholders such as
// `[ ? ]` become "blank". A trailing question mark stays a question.
export function normalizeSpeechText(input) {
    let text = String(input ?? "");
    text = text.replace(/\[\s*\?\s*\]/g, " blank ");
    text = text.replace(/_{2,}/g, " blank ");
    text = text.replace(/(^|[\s,:;])\?(?=($|[\s,.;:!?]))/g, "$1 blank");
    text = text.replace(/×/g, " times ");
    text = text.replace(/(\d)\s*[xX]\s*(?=\d)/g, "$1 times ");
    text = text.replace(/÷/g, " divided by ");
    text = text.replace(/[=]/g, " equals ");
    text = text.replace(/[+]/g, " plus ");
    text = text.replace(/[−–]/g, " minus ");
    text = text.replace(/(\d)\s*-\s*(\d)/g, "$1 minus $2");
    text = text.replace(/["“”]/g, " ");
    text = text.replace(/[()[\]{}]/g, " ");
    text = text.replace(/\s+/g, " ").trim();
    return text;
}

function synthFrom(view, speech) {
    if (speech) return speech;
    try {
        return view?.speechSynthesis || null;
    } catch {
        return null;
    }
}

function utteranceCtor(view, Utterance) {
    if (typeof Utterance === "function") return Utterance;
    try {
        return view?.SpeechSynthesisUtterance || null;
    } catch {
        return null;
    }
}

export function speechAvailable(view, speech, Utterance) {
    try {
        const synth = synthFrom(view, speech);
        const Ctor = utteranceCtor(view, Utterance);
        return Boolean(
            synth
            && typeof synth.speak === "function"
            && typeof synth.cancel === "function"
            && typeof Ctor === "function",
        );
    } catch {
        return false;
    }
}

export function createReadAloud(options = {}) {
    const view = options.view || (typeof window !== "undefined" ? window : null);
    const storage = options.storage || view?.localStorage || null;
    const speech = options.speech;
    const Utterance = options.Utterance;
    let prefs = loadAudioPrefs(storage);
    let speaking = false;
    let current = null;
    const listeners = new Set();

    function available() {
        return speechAvailable(view, speech, Utterance);
    }

    function notify() {
        for (const listener of listeners) {
            try {
                listener(snapshot());
            } catch {
                // A listener must not break speech.
            }
        }
    }

    function snapshot() {
        return {
            available: available(),
            muted: prefs.muted,
            speaking,
        };
    }

    function cancelSpeech() {
        speaking = false;
        current = null;
        if (!available()) return;
        try {
            synthFrom(view, speech).cancel();
        } catch {
            // Older engines can throw. Stay quiet.
        }
    }

    function stop() {
        const wasSpeaking = speaking;
        cancelSpeech();
        if (wasSpeaking) notify();
        else notify();
    }

    function speak(text) {
        const spoken = normalizeSpeechText(text);
        if (!spoken) return false;
        if (!available()) return false;
        if (prefs.muted) return false;
        cancelSpeech();
        const Ctor = utteranceCtor(view, Utterance);
        let utterance;
        try {
            utterance = new Ctor(spoken);
        } catch {
            return false;
        }
        try {
            utterance.lang = "en-GB";
            utterance.rate = 0.92;
            utterance.pitch = 1;
        } catch {
            // Some mocks only store the text.
        }
        const finish = () => {
            if (current !== utterance) return;
            speaking = false;
            current = null;
            notify();
        };
        utterance.onend = finish;
        utterance.onerror = finish;
        current = utterance;
        speaking = true;
        try {
            const synth = synthFrom(view, speech);
            try {
                synth.getVoices?.();
            } catch {
                // Voice lists are optional.
            }
            synth.speak(utterance);
        } catch {
            speaking = false;
            current = null;
            notify();
            return false;
        }
        notify();
        return true;
    }

    function setMuted(muted) {
        prefs = saveAudioPrefs(storage, { muted: Boolean(muted) });
        if (prefs.muted) cancelSpeech();
        notify();
        return prefs;
    }

    function toggleMuted() {
        return setMuted(!prefs.muted);
    }

    function reload() {
        prefs = loadAudioPrefs(storage);
        notify();
        return prefs;
    }

    function onChange(listener) {
        if (typeof listener !== "function") return () => {};
        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    return {
        available,
        speak,
        stop,
        cancel: stop,
        setMuted,
        toggleMuted,
        reload,
        onChange,
        isMuted() {
            return prefs.muted;
        },
        isSpeaking() {
            return speaking;
        },
        prefs() {
            return { ...prefs };
        },
        snapshot,
        spokenText: normalizeSpeechText,
    };
}
