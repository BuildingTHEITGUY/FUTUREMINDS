// Find your starting point. A mentor, a short staircase, and a result
// that names where to grow. No score, no hints, and "I'm not sure yet"
// is a calm miss.

import { cast, portrait, valueLine } from "./cast.js";
import { attachListen, paintCue, stopSpeech } from "./listen-ui.js";
import { saveProgress, todayIso } from "./mastery.js";
import {
    ADULT_GATE,
    MIDDLE_YEAR,
    adultGateAccepts,
    applyPlacementSeed,
    beginPlacement,
    choosePlacementSkill,
    drawPlacementQuestion,
    loadPlacement,
    markIntroSeen,
    recommendedSkills,
    recordPlacementAnswer,
    rememberPlacement,
    resultCopy,
} from "./placement.js";

const ADVANCE_MS = 700;
const MENTOR = cast[0];

function subjectLabel(subject) {
    return subject === "literacy" ? "English grammar" : "Numeracy";
}

export function mountPlacement(doc, hooks) {
    const { store, progress, state } = hooks;
    const view = doc.defaultView;
    const pageRoot = doc.getElementById("page");
    const placementScreen = doc.getElementById("placement-screen");
    const resultScreen = doc.getElementById("placement-result");
    const heading = doc.getElementById("placement-heading");
    const kicker = doc.getElementById("placement-kicker");
    const choosePanel = doc.getElementById("placement-choose");
    const startPanel = doc.getElementById("placement-start");
    const askPanel = doc.getElementById("placement-ask");
    const chooseTitle = doc.getElementById("placement-choose-title");
    const startTitle = doc.getElementById("placement-start-title");
    const questionHeading = doc.getElementById("placement-question");
    const options = doc.getElementById("placement-options");
    const unsureButton = doc.getElementById("btn-placement-unsure");
    const feedback = doc.getElementById("placement-feedback");
    const startYears = doc.getElementById("placement-years");
    const invite = doc.getElementById("placement-invite");
    const laterButton = doc.getElementById("btn-placement-later");
    const avatar = doc.getElementById("placement-mentor-avatar");
    const mentorName = doc.getElementById("placement-mentor-name");
    const mentorValue = doc.getElementById("placement-mentor-value");
    const mentorSpeech = doc.getElementById("placement-mentor-speech");
    const resultTitle = doc.getElementById("placement-result-title");
    const resultLead = doc.getElementById("placement-result-lead");
    const resultList = doc.getElementById("placement-result-skills");
    const resultAvatar = doc.getElementById("placement-result-avatar");
    const resultName = doc.getElementById("placement-result-name");
    const resultValue = doc.getElementById("placement-result-value");
    const resultSpeech = doc.getElementById("placement-result-speech");
    const mapButton = doc.getElementById("btn-placement-map");
    const beginButton = doc.getElementById("btn-placement-begin");
    const overlay = doc.getElementById("adult-overlay");
    const adultTitle = doc.getElementById("adult-title");
    const adultGate = doc.getElementById("adult-gate");
    const adultForm = doc.getElementById("adult-form");
    const adultAnswer = doc.getElementById("adult-answer");
    const adultFeedback = doc.getElementById("adult-feedback");
    const adultPick = doc.getElementById("adult-pick");
    const adultPickLead = doc.getElementById("adult-pick-lead");
    const adultSubjects = doc.getElementById("adult-subjects");
    const adultYears = doc.getElementById("adult-years");
    const adultPrompt = doc.getElementById("adult-lead");
    const adultLabel = doc.getElementById("adult-label");

    let origin = "home";
    let subject = null;
    let session = null;
    let question = null;
    let currentSkill = null;
    let stems = [];
    let busy = false;
    let seq = 0;
    let timer = 0;
    let placed = null;
    let adultSubject = null;
    let adultReturnId = "btn-adult";

    function moveFocus(element) {
        if (!element || typeof element.focus !== "function") return;
        try {
            element.focus({ focusVisible: true });
        } catch {
            element.focus();
        }
    }

    function showMentor(speech) {
        avatar.innerHTML = portrait(MENTOR, "placement-portrait-title");
        mentorName.textContent = MENTOR.name;
        mentorValue.textContent = valueLine(MENTOR);
        mentorSpeech.textContent = speech;
    }

    function showResultMentor(speech) {
        resultAvatar.innerHTML = portrait(MENTOR, "placement-result-portrait-title");
        resultName.textContent = MENTOR.name;
        resultValue.textContent = valueLine(MENTOR);
        resultSpeech.textContent = speech;
    }

    function phase() {
        if (resultScreen && !resultScreen.classList.contains("hidden")) return "result";
        if (!placementScreen || placementScreen.classList.contains("hidden")) return "idle";
        if (askPanel && !askPanel.classList.contains("hidden")) return "ask";
        if (startPanel && !startPanel.classList.contains("hidden")) return "start";
        return "choose";
    }

    function publish() {
        if (!view) return;
        view.placementState = {
            phase: phase(),
            subject,
            placedYear: placed ? placed.placedYear : null,
            question: question
                ? { text: question.text, correct: question.correct, options: [...question.options] }
                : null,
            step: session ? session.answers.length + (session.finished ? 0 : 1) : 0,
            finished: Boolean(session && session.finished),
        };
    }

    function hideScreens() {
        for (const id of ["subject-screen", "start-screen", "game-screen", "map-screen", "placement-screen", "placement-result", "look-screen", "rewards-screen"]) {
            const screen = doc.getElementById(id);
            if (screen) screen.classList.add("hidden");
        }
        doc.body.classList.remove("map-open");
        doc.body.classList.remove("studio-open");
    }

    function showScreen(id) {
        hideScreens();
        const screen = doc.getElementById(id);
        if (screen) screen.classList.remove("hidden");
    }

    function fillYears(container, name) {
        container.replaceChildren();
        for (let year = 1; year <= 8; year += 1) {
            const button = doc.createElement("button");
            button.type = "button";
            button.dataset[name] = String(year);
            button.textContent = `Year ${year}`;
            container.append(button);
        }
    }

    function paintInvite() {
        const saved = loadPlacement(store);
        if (!invite) return;
        if (saved.introSeen) {
            invite.textContent = "A short warm-up finds a friendly place to begin.";
            laterButton?.classList.add("hidden");
        } else {
            invite.textContent = "New here? A short warm-up with a mentor finds a friendly place to begin.";
            laterButton?.classList.remove("hidden");
        }
    }

    function panel(which) {
        choosePanel.classList.toggle("hidden", which !== "choose");
        startPanel.classList.toggle("hidden", which !== "start");
        askPanel.classList.toggle("hidden", which !== "ask");
    }

    function openWarmup(nextOrigin, knownSubject) {
        origin = nextOrigin;
        subject = knownSubject;
        session = null;
        question = null;
        currentSkill = null;
        stems = [];
        busy = false;
        seq += 1;
        if (timer && view) view.clearTimeout(timer);
        timer = 0;
        placed = null;
        markIntroSeen(store);
        paintInvite();
        showScreen("placement-screen");
        showMentor("A warm-up, not a race. A careful try, or not being sure yet, both help.");
        if (subject) {
            panel("start");
            kicker.textContent = subjectLabel(subject);
            moveFocus(startTitle);
        } else {
            panel("choose");
            kicker.textContent = "Maths or English grammar";
            moveFocus(chooseTitle);
        }
        publish();
    }

    function beginWarmup(startYear) {
        session = beginPlacement({ subject, startYear });
        stems = [];
        question = null;
        panel("ask");
        showQuestion();
    }

    function showQuestion() {
        currentSkill = choosePlacementSkill(session);
        question = drawPlacementQuestion(currentSkill, stems);
        stems.push(question.text);
        if (stems.length > 12) stems.shift();
        busy = false;
        kicker.textContent = `${subjectLabel(subject)} · Warm-up step ${session.answers.length + 1}`;
        questionHeading.textContent = question.text;
        paintCue(doc, doc.getElementById("placement-cue"), {
            year: currentSkill?.year,
            strand: currentSkill?.strand,
            name: currentSkill?.name,
            text: question.text,
            topic: currentSkill?.source?.topic,
        });
        attachListen(doc, questionHeading.parentElement, () => questionHeading.textContent, {
            id: "btn-listen-placement",
            label: "Listen to the warm-up question",
            stopLabel: "Stop reading the warm-up question",
        });
        stopSpeech(doc);
        feedback.className = "feedback";
        feedback.replaceChildren();
        options.replaceChildren();
        question.options.forEach((option, index) => {
            const button = doc.createElement("button");
            button.type = "button";
            button.className = "btn-option";
            button.dataset.choice = option;
            button.setAttribute("aria-keyshortcuts", String(index + 1));
            const key = doc.createElement("span");
            key.className = "option-key";
            key.textContent = String(index + 1);
            const label = doc.createElement("span");
            label.className = "option-label";
            label.textContent = option;
            button.append(key, label);
            button.addEventListener("click", () => respond({ choice: option }));
            options.append(button);
        });
        unsureButton.disabled = false;
        showMentor("Take your time. Not sure yet is a fine answer.");
        moveFocus(questionHeading);
        publish();
    }

    function optionButtons() {
        return [...options.querySelectorAll(".btn-option")];
    }

    function respond({ choice = null, unsure = false } = {}) {
        if (busy || !session || session.finished || !currentSkill) return;
        if (!unsure && (choice == null || !question)) return;
        busy = true;
        stopSpeech(doc);
        for (const button of optionButtons()) button.disabled = true;
        unsureButton.disabled = true;
        const hit = !unsure && String(choice) === String(question.correct);
        recordPlacementAnswer(session, { skill: currentSkill, correct: hit, unsure });
        const line = hit ? "Nice thinking. Let's keep going." : "That's okay. Let's try another.";
        feedback.className = "feedback";
        const text = doc.createElement("span");
        text.className = "feedback-text";
        text.textContent = line;
        feedback.replaceChildren(text);
        mentorSpeech.textContent = line;
        const token = ++seq;
        const finished = session.finished;
        const wait = view ? view.setTimeout.bind(view) : setTimeout;
        timer = wait(() => {
            if (token !== seq) return;
            timer = 0;
            busy = false;
            if (finished) showResults(session.placedYear, "warmup", session.startYear);
            else showQuestion();
        }, ADVANCE_MS);
    }

    function showResults(placedYear, source, startYear) {
        const today = todayIso();
        applyPlacementSeed(progress, { subject, placedYear, today });
        saveProgress(store, progress);
        rememberPlacement(store, { subject, placedYear, source, startYear, today });
        const next = recommendedSkills(subject, placedYear, progress, today);
        placed = { placedYear, source, startYear, next };
        question = null;
        session = null;
        showScreen("placement-result");
        const nextYear = next[0] ? next[0].year : null;
        resultLead.textContent = resultCopy({ placedYear, source, nextYear });
        resultList.replaceChildren();
        const shown = next.slice(0, 4);
        for (const skill of shown) {
            const item = doc.createElement("li");
            item.textContent = `${skill.name}. Year ${skill.year}.`;
            resultList.append(item);
        }
        if (next.length > 4) {
            const more = doc.createElement("li");
            more.textContent = "More open skills are on the skill map.";
            resultList.append(more);
        }
        if (next.length === 0) {
            const item = doc.createElement("li");
            item.textContent = "The skill map will show what is open.";
            resultList.append(item);
        }
        beginButton.classList.toggle("hidden", next.length === 0);
        showResultMentor("This is a great place to grow. One skill at a time.");
        moveFocus(resultTitle);
        publish();
    }

    function goHome() {
        stopSpeech(doc);
        seq += 1;
        if (timer && view) view.clearTimeout(timer);
        busy = false;
        showScreen("subject-screen");
        hooks.onHome?.();
        moveFocus(doc.getElementById("home-title"));
        publish();
    }

    function goBack() {
        stopSpeech(doc);
        seq += 1;
        if (timer && view) view.clearTimeout(timer);
        busy = false;
        question = null;
        session = null;
        showScreen("subject-screen");
        hooks.onHome?.();
        moveFocus(doc.getElementById("home-title"));
        publish();
    }

    function focusableIn(container) {
        return [...container.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((element) => {
            if (element.disabled) return false;
            if (element.closest(".hidden")) return false;
            return true;
        });
    }

    function openAdult(knownSubject, returnId) {
        adultSubject = knownSubject;
        adultReturnId = returnId;
        adultGate.classList.remove("hidden");
        adultPick.classList.add("hidden");
        adultAnswer.value = "";
        adultFeedback.textContent = "";
        adultFeedback.className = "feedback";
        adultAnswer.removeAttribute("aria-invalid");
        overlay.classList.remove("hidden");
        doc.body.classList.add("modal-open");
        pageRoot.setAttribute("inert", "");
        moveFocus(adultAnswer);
        publish();
    }

    function closeAdult(returnFocus) {
        overlay.classList.add("hidden");
        doc.body.classList.remove("modal-open");
        pageRoot.removeAttribute("inert");
        if (returnFocus) moveFocus(returnFocus);
    }

    function showAdultYears() {
        adultGate.classList.add("hidden");
        adultPick.classList.remove("hidden");
        const known = Boolean(adultSubject);
        adultSubjects.classList.toggle("hidden", known);
        adultYears.classList.toggle("hidden", !known);
        adultPickLead.textContent = known
            ? `Choose a starting year for ${subjectLabel(adultSubject)}. This does not erase what a child has already learned.`
            : "Choose a path, then a starting year. This does not erase what a child has already learned.";
        const target = (known ? adultYears : adultSubjects).querySelector("button");
        moveFocus(target);
    }

    function trapAdult(event) {
        if (overlay.classList.contains("hidden")) return false;
        if (event.key === "Escape") {
            event.preventDefault();
            closeAdult(doc.getElementById(adultReturnId));
            return true;
        }
        if (event.key !== "Tab") return true;
        const items = focusableIn(overlay);
        if (items.length === 0) {
            event.preventDefault();
            return true;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = doc.activeElement;
        if (event.shiftKey && (active === first || !overlay.contains(active))) {
            event.preventDefault();
            moveFocus(last);
        } else if (!event.shiftKey && (active === last || !overlay.contains(active))) {
            event.preventDefault();
            moveFocus(first);
        }
        return true;
    }

    fillYears(startYears, "startYear");
    fillYears(adultYears, "adultYear");
    if (adultPrompt) adultPrompt.textContent = `A grown-up can set a starting year. What is ${ADULT_GATE.left} × ${ADULT_GATE.right}?`;
    if (adultLabel) adultLabel.textContent = `${ADULT_GATE.left} × ${ADULT_GATE.right}`;
    paintInvite();
    publish();

    doc.getElementById("btn-placement")?.addEventListener("click", () => openWarmup("home", null));
    doc.getElementById("btn-placement-grades")?.addEventListener("click", () => openWarmup("grades", state.subject));
    laterButton?.addEventListener("click", () => {
        markIntroSeen(store);
        paintInvite();
        moveFocus(doc.getElementById("home-title"));
    });
    doc.getElementById("btn-place-numeracy").addEventListener("click", () => {
        subject = "numeracy";
        panel("start");
        kicker.textContent = subjectLabel(subject);
        moveFocus(startTitle);
        publish();
    });
    doc.getElementById("btn-place-literacy").addEventListener("click", () => {
        subject = "literacy";
        panel("start");
        kicker.textContent = subjectLabel(subject);
        moveFocus(startTitle);
        publish();
    });
    doc.getElementById("btn-place-middle").addEventListener("click", () => beginWarmup(MIDDLE_YEAR));
    startYears.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button || !startYears.contains(button)) return;
        beginWarmup(Number(button.dataset.startYear));
    });
    unsureButton.addEventListener("click", () => respond({ unsure: true }));
    doc.getElementById("btn-placement-quit").addEventListener("click", () => goBack());
    mapButton.addEventListener("click", () => {
        if (!placed) return;
        hooks.showMap(subject, placed.next[0] ? placed.next[0].year : placed.placedYear, origin);
    });
    beginButton.addEventListener("click", () => {
        if (!placed || placed.next.length === 0) return;
        hooks.beginPractice(placed.next[0]);
    });
    doc.getElementById("btn-placement-home").addEventListener("click", () => goHome());
    doc.getElementById("btn-placement-adult")?.addEventListener("click", () => openAdult(subject, "btn-placement-adult"));

    doc.getElementById("btn-adult")?.addEventListener("click", () => openAdult(null, "btn-adult"));
    doc.getElementById("btn-adult-grades")?.addEventListener("click", () => openAdult(state.subject, "btn-adult-grades"));
    doc.getElementById("btn-adult-cancel").addEventListener("click", () => {
        closeAdult(doc.getElementById(adultReturnId));
    });
    adultForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (adultGateAccepts(adultAnswer.value)) {
            adultFeedback.textContent = "";
            adultAnswer.removeAttribute("aria-invalid");
            showAdultYears();
            return;
        }
        adultAnswer.setAttribute("aria-invalid", "true");
        adultFeedback.className = "feedback";
        adultFeedback.textContent = "That does not open the grown-up settings.";
        moveFocus(adultAnswer);
    });
    adultSubjects.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button || !adultSubjects.contains(button)) return;
        adultSubject = button.dataset.adultSubject;
        showAdultYears();
    });
    adultYears.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button || !adultYears.contains(button)) return;
        subject = adultSubject;
        const year = Number(button.dataset.adultYear);
        closeAdult();
        showResults(year, "adult", year);
    });

    doc.addEventListener("keydown", (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (!overlay.classList.contains("hidden")) {
            trapAdult(event);
            return;
        }
        if (askPanel.classList.contains("hidden") || placementScreen.classList.contains("hidden") || event.repeat) return;
        const index = "1234".indexOf(event.key);
        if (index === -1) return;
        const button = optionButtons()[index];
        if (!button || button.disabled) return;
        event.preventDefault();
        respond({ choice: button.dataset.choice });
    });

    return { openWarmup };
}
