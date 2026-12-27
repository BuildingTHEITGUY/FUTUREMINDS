// Screens for Leader missions. Question steps use the same hint, retry,
// shuffle bag, and first-try mastery rule as a normal round.

import { cast, portrait, valueLine } from "./cast.js";
import { isHandsOn, itemHelp, mountItem } from "./items/mount.js";
import { isTyped } from "./typed-answer.js";
import { mountTyped, typedValueIsBlank } from "./typed-ui.js";
import { masteryCheer, recordAnswer, saveProgress, todayIso } from "./mastery.js";
import {
    advance,
    badgeViews,
    beginRun,
    completeMission,
    currentStep,
    loadMissions,
    masteryEvent,
    mentorFor,
    missionById,
    missions,
    saveMissions,
    setQuestion,
    submitChoice,
    submitQuestion,
    yearLabel,
} from "./missions.js";
import { present } from "./question.js";
import { attachListen, paintCue, paintHeaderCue, stopSpeech, syncButtonLabel } from "./listen-ui.js";
import { poolForSkill, skillById } from "./skills.js";

export function renderBadges(list, record) {
    if (!list) return;
    const doc = list.ownerDocument;
    list.replaceChildren();
    for (const view of badgeViews(record)) {
        const person = cast.find((item) => item.id === view.mentorId);
        const item = doc.createElement("li");
        item.dataset.virtue = view.id;
        item.dataset.earned = view.earned ? "true" : "false";
        const name = doc.createElement("span");
        name.className = "badge-name";
        name.textContent = view.name;
        const who = doc.createElement("span");
        who.className = "badge-mentor";
        who.textContent = person ? person.name : "";
        const state = doc.createElement("span");
        state.className = "badge-state";
        state.textContent = view.state;
        const note = doc.createElement("span");
        note.className = "badge-note";
        note.textContent = view.note;
        item.append(name, who, state, note);
        list.append(item);
    }
}

function helpFor(count, reflect) {
    const words = ["1", "2", "3", "4"].slice(0, count);
    let keys = words[0] || "1";
    if (words.length === 2) keys = `${words[0]} or ${words[1]}`;
    else if (words.length > 2) keys = `${words.slice(0, -1).join(", ")}, or ${words[words.length - 1]}`;
    return `Press ${keys}, or tap ${reflect ? "a choice" : "an answer"}.`;
}

export function mountMissions(doc, { progress, store, sessionId, bag }) {
    const pageRoot = doc.getElementById("page");
    const subjectScreen = doc.getElementById("subject-screen");
    const startScreen = doc.getElementById("start-screen");
    const gameScreen = doc.getElementById("game-screen");
    const mapScreen = doc.getElementById("map-screen");
    const homeTitle = doc.getElementById("home-title");
    const listScreen = doc.getElementById("missions-screen");
    const listTitle = doc.getElementById("missions-title");
    const shelf = doc.getElementById("badge-shelf");
    const list = doc.getElementById("mission-list");
    const play = doc.getElementById("mission-screen");
    const heading = doc.getElementById("mission-heading");
    const stepLabel = doc.getElementById("mission-step-label");
    const skillLabel = doc.getElementById("mission-skill-label");
    const scoreDisplay = doc.getElementById("mission-score");
    const streakText = doc.getElementById("mission-streak-text");
    const avatar = doc.getElementById("mission-mentor-avatar");
    const mentorName = doc.getElementById("mission-mentor-name");
    const mentorValue = doc.getElementById("mission-mentor-value");
    const speech = doc.getElementById("mission-mentor-speech");
    const lead = doc.getElementById("mission-lead");
    const questionText = doc.getElementById("mission-question");
    const help = doc.getElementById("mission-help");
    const options = doc.getElementById("mission-options");
    const feedback = doc.getElementById("mission-feedback");
    const nextButton = doc.getElementById("btn-mission-next");
    const overlay = doc.getElementById("mission-overlay");
    const doneTitle = doc.getElementById("mission-done-title");
    const doneText = doc.getElementById("mission-done-text");
    const doneButton = doc.getElementById("btn-mission-done");

    let record = loadMissions(store);
    let mission = null;
    let run = null;
    let token = 0;
    let pendingFocus = null;
    let itemHandle = null;
    let typedHandle = null;
    let handsBusy = false;

    const view = doc.defaultView;
    if (view) {
        view.missionState = {
            get step() {
                return currentStep(mission, run);
            },
            get question() {
                return run ? run.currentQuestion : null;
            },
            get run() {
                return run;
            },
        };
    }

    function moveFocus(element) {
        if (!element || typeof element.focus !== "function") return;
        try {
            element.focus({ focusVisible: true });
        } catch {
            element.focus();
        }
    }

    function optionButtons() {
        return [...options.querySelectorAll(".btn-option")];
    }

    function updateStats() {
        scoreDisplay.textContent = `Score: ${run ? run.score : 0}`;
        streakText.textContent = `Streak: ${run ? run.streak : 0}`;
    }

    function clearFeedback() {
        feedback.className = "feedback";
        feedback.replaceChildren();
        nextButton.classList.add("hidden");
        nextButton.disabled = true;
        doc.getElementById("btn-listen-mission-feedback")?.classList.add("hidden");
        stopSpeech(doc);
    }

    function setFeedback(kind, message) {
        feedback.className = `feedback feedback-${kind}`;
        const icon = doc.createElement("span");
        icon.className = "feedback-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = kind === "hint" ? "💡" : kind === "explain" ? "📘" : kind === "reflect" ? "💭" : "✓";
        const text = doc.createElement("span");
        text.className = "feedback-text";
        text.textContent = message;
        feedback.replaceChildren(icon, text);
        const listen = doc.getElementById("btn-listen-mission-feedback");
        if (listen) {
            listen.classList.remove("hidden");
            attachListen(doc, listen.parentElement, () => feedback.textContent, {
                id: "btn-listen-mission-feedback",
                label: "Listen to the mission feedback",
                stopLabel: "Stop reading the mission feedback",
            });
        }
    }

    function showStatus(button, className, status, symbol) {
        button.classList.add(className);
        button.disabled = true;
        let statusNode = button.querySelector(".option-status");
        if (!statusNode) {
            statusNode = doc.createElement("span");
            statusNode.className = "option-status";
            button.append(statusNode);
        }
        statusNode.replaceChildren();
        if (symbol) {
            const mark = doc.createElement("span");
            mark.className = "status-mark";
            mark.setAttribute("aria-hidden", "true");
            mark.textContent = `${symbol} `;
            statusNode.append(mark);
        }
        statusNode.append(doc.createTextNode(status));
    }

    function drawOptions(items, onPick) {
        options.replaceChildren();
        items.forEach((item, index) => {
            const button = doc.createElement("button");
            button.type = "button";
            button.className = "btn-option";
            button.dataset.choice = item.value;
            button.setAttribute("aria-keyshortcuts", String(index + 1));
            const key = doc.createElement("span");
            key.className = "option-key";
            key.textContent = String(index + 1);
            const label = doc.createElement("span");
            label.className = "option-label";
            label.textContent = item.label;
            button.append(key, label);
            button.addEventListener("click", () => onPick(button, item.value));
            options.append(button);
        });
    }

    function showList(missionId, virtueId) {
        renderBadges(shelf, record);
        list.replaceChildren();
        for (const item of missions) {
            const person = mentorFor(item);
            const done = Boolean(record.completed[item.id]);
            const row = doc.createElement("li");
            const button = doc.createElement("button");
            button.type = "button";
            button.className = "mission-card";
            button.dataset.mission = item.id;
            button.dataset.done = done ? "true" : "false";
            const face = doc.createElement("span");
            face.className = "mini-avatar";
            face.setAttribute("aria-hidden", "true");
            face.innerHTML = portrait(person, `mission-card-${item.id}`);
            const copy = doc.createElement("span");
            copy.className = "mission-copy";
            const title = doc.createElement("span");
            title.className = "mission-title";
            title.textContent = item.title;
            const meta = doc.createElement("span");
            meta.className = "mission-meta";
            meta.textContent = `${person.name} · ${person.value} · ${yearLabel(item)}`;
            const blurb = doc.createElement("span");
            blurb.className = "mission-blurb";
            blurb.textContent = item.blurb;
            const state = doc.createElement("span");
            state.className = "mission-state";
            state.textContent = done ? "Finished" : "Ready";
            copy.append(title, meta, blurb, state);
            button.append(face, copy);
            button.addEventListener("click", () => openMission(item.id));
            row.append(button);
            const listen = attachListen(doc, row, () => `${item.title}. ${item.blurb}`, {
                label: `Listen to ${item.title}`,
                stopLabel: `Stop reading ${item.title}`,
            });
            listen?.classList.add("btn-listen-card");
            list.append(row);
        }
        listScreen.classList.remove("hidden");
        doc.body.classList.add("missions-open");
        if (virtueId) {
            const badge = shelf.querySelector(`[data-virtue="${virtueId}"]`);
            if (badge) {
                badge.tabIndex = -1;
                moveFocus(badge);
                return;
            }
        }
        const again = missionId ? list.querySelector(`[data-mission="${missionId}"]`) : null;
        moveFocus(again || listTitle);
    }

    function openList() {
        token += 1;
        subjectScreen.classList.add("hidden");
        startScreen?.classList.add("hidden");
        gameScreen.classList.add("hidden");
        mapScreen.classList.add("hidden");
        doc.getElementById("look-screen")?.classList.add("hidden");
        doc.getElementById("rewards-screen")?.classList.add("hidden");
        doc.body.classList.remove("map-open");
        doc.body.classList.remove("studio-open");
        play.classList.add("hidden");
        doc.body.classList.remove("mission-open");
        showList();
    }

    function closeList() {
        listScreen.classList.add("hidden");
        doc.body.classList.remove("missions-open");
        subjectScreen.classList.remove("hidden");
        moveFocus(homeTitle);
    }

    function showStep() {
        const step = currentStep(mission, run);
        if (!step) return;
        const person = mentorFor(mission);
        play.dataset.step = step.type;
        heading.textContent = mission.title;
        stepLabel.textContent = `Step ${run.index + 1} of ${mission.steps.length}`;
        lead.textContent = step.lead;
        speech.textContent = person.speech;
        clearFeedback();
        attachListen(doc, lead.parentElement, () => `${heading.textContent}. ${lead.textContent}`, {
            id: "btn-listen-mission-lead",
            label: "Listen to the story",
            stopLabel: "Stop reading the story",
        });
        itemHandle = null;
        typedHandle = null;
        handsBusy = false;
        options.classList.remove("hands-on-host");
        options.classList.remove("typed-host");
        delete options.dataset.itemType;
        if (step.type === "question") {
            const skill = skillById(step.skillId);
            const question = present(bag.next("skill", skill.id, poolForSkill(skill)));
            setQuestion(run, question);
            skillLabel.textContent = `Skill: ${skill.name}`;
            questionText.textContent = question.text;
            paintCue(doc, doc.getElementById("mission-cue"), {
                year: skill.year,
                strand: skill.strand,
                name: skill.name,
                text: question.text,
                topic: skill.source?.topic,
            });
            paintHeaderCue(doc, heading, skillLabel, skill);
            if (isTyped(question)) {
                help.textContent = itemHelp(question);
                options.dataset.itemType = "typed";
                options.classList.add("typed-host");
                typedHandle = mountTyped(doc, options, question, {
                    idPrefix: "mission-typed",
                    onSubmit(value) {
                        onTyped(value);
                    },
                });
            } else if (isHandsOn(question)) {
                help.textContent = itemHelp(question);
                options.dataset.itemType = question.type;
                options.classList.add("hands-on-host");
                itemHandle = mountItem(doc, options, question, {
                    onCheck(widgetState) {
                        onHandsOn(widgetState);
                    },
                });
            } else {
                help.textContent = helpFor(question.options.length, false);
                drawOptions(
                    question.options.map((option) => ({ value: option, label: option })),
                    onQuestion,
                );
            }
        } else {
            run.currentQuestion = null;
            skillLabel.textContent = "No single right answer. Pick the one you would try.";
            questionText.textContent = step.prompt;
            const skill = skillById(step.skillId);
            paintCue(doc, doc.getElementById("mission-cue"), {
                year: skill?.year || mission.year,
                strand: skill?.strand,
                name: skill?.name,
                text: step.prompt,
                topic: skill?.source?.topic,
            });
            help.textContent = helpFor(step.choices.length, true);
            drawOptions(
                step.choices.map((choice) => ({ value: choice.id, label: choice.text })),
                onChoice,
            );
        }
        attachListen(doc, questionText.parentElement, () => questionText.textContent, {
            id: "btn-listen-mission",
            label: "Listen to the mission prompt",
            stopLabel: "Stop reading the mission prompt",
        });
        if (!play.classList.contains("hidden")) moveFocus(questionText);
    }

    function openMission(id) {
        mission = missionById(id);
        run = beginRun(mission);
        token += 1;
        const person = mentorFor(mission);
        avatar.innerHTML = portrait(person, "mission-play-portrait");
        mentorName.textContent = person.name;
        mentorValue.textContent = valueLine(person);
        listScreen.classList.add("hidden");
        doc.body.classList.remove("missions-open");
        play.classList.remove("hidden");
        doc.body.classList.add("mission-open");
        updateStats();
        showStep();
    }

    function showNext() {
        syncButtonLabel(nextButton, "next", run && mission && run.index >= mission.steps.length - 1 ? "Finish" : "Next");
        nextButton.disabled = false;
        nextButton.classList.remove("hidden");
        moveFocus(nextButton);
    }

    function showDone(outcome) {
        const badge = outcome.badge;
        const score = run ? run.score : 0;
        pendingFocus = {
            missionId: mission.id,
            virtueId: outcome.awarded ? badge.id : null,
        };
        if (outcome.awarded) {
            doneTitle.textContent = `${badge.name} badge`;
            doneText.textContent = `${badge.earned} Mission score: ${score}.`;
        } else {
            doneTitle.textContent = "Mission complete";
            doneText.textContent = `You finished again. The ${badge.name.toLowerCase()} badge already marks that effort. Playing again is more practice. Mission score: ${score}.`;
        }
        overlay.classList.remove("hidden");
        doc.body.classList.add("modal-open");
        pageRoot.setAttribute("inert", "");
        moveFocus(doneButton);
    }

    function goNext() {
        if (!run || !mission || run.finished) return;
        const finished = advance(run, mission);
        if (!finished) {
            showStep();
            updateStats();
            return;
        }
        const outcome = completeMission(record, mission, todayIso(), run.choices);
        record = saveMissions(store, record) || record;
        showDone(outcome);
    }

    function scheduleAdvance(delay) {
        const mine = ++token;
        const go = () => {
            if (mine !== token) return;
            if (play.classList.contains("hidden")) return;
            goNext();
        };
        if (!view) {
            go();
            return;
        }
        view.setTimeout(go, delay);
    }

    function onHandsOn(widgetState) {
        if (handsBusy || !itemHandle || !run || run.finished) return;
        const step = currentStep(mission, run);
        if (!step || step.type !== "question") return;
        const result = submitQuestion(run, widgetState);
        const event = masteryEvent(step, result, sessionId, todayIso());
        let cheer = "";
        if (event) {
            const outcome = recordAnswer(progress, event);
            saveProgress(store, progress);
            if (outcome.newlyMastered) cheer = masteryCheer(skillById(step.skillId));
        }
        speech.textContent = cheer || result.speech;
        updateStats();
        if (result.correct) {
            handsBusy = true;
            itemHandle.lock();
            setFeedback("ok", cheer ? `Correct! ${cheer}` : "Correct!");
            scheduleAdvance(result.delay);
            return;
        }
        if (result.retry) {
            itemHandle.showHint();
            setFeedback("hint", `Not quite. Hint: ${result.hint}`);
            return;
        }
        handsBusy = true;
        itemHandle.reveal();
        setFeedback("explain", `The answer is ${run.currentQuestion.correct}. ${result.explanation}`);
        showNext();
    }

    function onTyped(value) {
        if (!typedHandle || !run || run.finished) return;
        if (typedValueIsBlank(value)) {
            typedHandle.askForAnswer();
            return;
        }
        const step = currentStep(mission, run);
        if (!step || step.type !== "question") return;
        const result = submitQuestion(run, value);
        const event = masteryEvent(step, result, sessionId, todayIso());
        let cheer = "";
        if (event) {
            const outcome = recordAnswer(progress, event);
            saveProgress(store, progress);
            if (outcome.newlyMastered) cheer = masteryCheer(skillById(step.skillId));
        }
        speech.textContent = cheer || result.speech;
        updateStats();
        if (result.correct) {
            typedHandle.lock();
            typedHandle.mark("correct");
            setFeedback("ok", cheer ? `Correct! ${cheer}` : "Correct!");
            scheduleAdvance(result.delay);
            return;
        }
        typedHandle.mark("wrong");
        if (result.retry) {
            setFeedback("hint", `Not quite. Hint: ${result.hint}`);
            typedHandle.focus();
            return;
        }
        typedHandle.lock();
        setFeedback("explain", `The answer is ${run.currentQuestion.correct}. ${result.explanation}`);
        showNext();
    }

    function onQuestion(button, selected) {
        if (!button || button.disabled || !run || run.finished) return;
        const step = currentStep(mission, run);
        if (!step || step.type !== "question") return;
        const result = submitQuestion(run, selected);
        const event = masteryEvent(step, result, sessionId, todayIso());
        let cheer = "";
        if (event) {
            const outcome = recordAnswer(progress, event);
            saveProgress(store, progress);
            if (outcome.newlyMastered) cheer = masteryCheer(skillById(step.skillId));
        }
        speech.textContent = cheer || result.speech;
        updateStats();
        if (result.correct) {
            for (const option of optionButtons()) option.disabled = true;
            showStatus(button, "correct", "Correct", "✓");
            setFeedback("ok", cheer ? `Correct! ${cheer}` : "Correct!");
            scheduleAdvance(result.delay);
            return;
        }
        if (result.retry) {
            showStatus(button, "wrong", "Not this one", "✗");
            setFeedback("hint", `Not quite. Hint: ${result.hint}`);
            const nextEnabled = options.querySelector(".btn-option:not(:disabled)");
            if (nextEnabled) moveFocus(nextEnabled);
            return;
        }
        const correct = run.currentQuestion.correct;
        for (const option of optionButtons()) {
            if (option.dataset.choice === correct) showStatus(option, "correct", "Answer", "✓");
            else if (option === button) showStatus(option, "wrong", "Not this one", "✗");
            else option.disabled = true;
        }
        setFeedback("explain", `The answer is ${correct}. ${result.explanation}`);
        showNext();
    }

    function onChoice(button, choiceId) {
        if (!button || button.disabled || !run || run.finished) return;
        const step = currentStep(mission, run);
        if (!step || step.type !== "reflect") return;
        const result = submitChoice(run, step, choiceId);
        speech.textContent = result.speech;
        updateStats();
        for (const option of optionButtons()) {
            if (option === button) showStatus(option, "chosen", "Your choice", "");
            else option.disabled = true;
        }
        setFeedback("reflect", result.debrief);
        showNext();
    }

    function quitPlay() {
        stopSpeech(doc);
        token += 1;
        const id = mission ? mission.id : null;
        mission = null;
        run = null;
        play.classList.add("hidden");
        doc.body.classList.remove("mission-open");
        showList(id);
    }

    function closeDone() {
        if (overlay.classList.contains("hidden")) return;
        overlay.classList.add("hidden");
        doc.body.classList.remove("modal-open");
        pageRoot.removeAttribute("inert");
        const focus = pendingFocus;
        pendingFocus = null;
        mission = null;
        run = null;
        play.classList.add("hidden");
        doc.body.classList.remove("mission-open");
        showList(focus?.missionId, focus?.virtueId);
    }

    function focusableIn(container) {
        return [...container.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(
            (element) => !element.disabled,
        );
    }

    function onKeyDown(event) {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const dialogOpen = !overlay.classList.contains("hidden");
        if (dialogOpen) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeDone();
                return;
            }
            if (event.key !== "Tab") return;
            const items = focusableIn(overlay);
            if (items.length === 0) {
                event.preventDefault();
                return;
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
            return;
        }
        if (play.classList.contains("hidden") || event.repeat) return;
        if (run?.currentQuestion && (isHandsOn(run.currentQuestion) || isTyped(run.currentQuestion))) return;
        const index = "1234".indexOf(event.key);
        if (index === -1) return;
        const button = optionButtons()[index];
        if (!button || button.disabled) return;
        event.preventDefault();
        const step = currentStep(mission, run);
        if (!step) return;
        if (step.type === "reflect") onChoice(button, button.dataset.choice);
        else onQuestion(button, button.dataset.choice);
    }

    doc.getElementById("btn-missions").addEventListener("click", () => openList());
    doc.getElementById("btn-missions-back").addEventListener("click", () => closeList());
    doc.getElementById("btn-mission-quit").addEventListener("click", () => quitPlay());
    nextButton.addEventListener("click", () => {
        if (nextButton.disabled) return;
        nextButton.disabled = true;
        stopSpeech(doc);
        goNext();
    });
    doneButton.addEventListener("click", () => closeDone());
    doc.addEventListener("keydown", onKeyDown);
}
