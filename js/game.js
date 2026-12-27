import { avatarSvg, loadAvatar, saveAvatar } from "./avatar.js";
import { renderAvatarBuilder } from "./avatar-view.js";
import { createBag } from "./bag.js";
import { cast, cheers, portrait, valueLine } from "./cast.js";
import { landSnapshot, nextPracticeSkill, playerHasHistory } from "./home-next.js";
import { forPlacement } from "./items/registry.js";
import { isHandsOn, itemHelp, mountItem } from "./items/mount.js";
import { isTyped } from "./typed-answer.js";
import { mountTyped, typedValueIsBlank } from "./typed-ui.js";
import { renderSkillMap, showMapGuide } from "./map-view.js";
import { mountMissions, renderBadges } from "./mission-play.js";
import { loadMissions } from "./missions.js";
import { createSessionId, isMastered, loadProgress, masteryCheer, recordAnswer, saveProgress, skillStatus, todayIso } from "./mastery.js";
import { mountPlacement } from "./placement-play.js";
import { loadPlacement, recommendedSkills } from "./placement.js";
import { present } from "./question.js";
import { mountQuestionVisual } from "./question-visuals.js";
import { poolFor } from "./questions/index.js";
import { applyAnswer } from "./scoring.js";
import {
    afterExample,
    afterFadedItem,
    buildScaffold,
    fadeKicker,
    fadedSteps,
    loadHints,
    openingPlan,
    recordHintUse,
    saveHints,
    writePhase,
} from "./scaffold.js";
import {
    activeDecorations,
    addActivity,
    clearPending,
    deriveEvidence,
    loadRewards,
    rewardById,
    saveRewards,
    setDecor,
    syncRewards,
    unlockedIds,
} from "./rewards.js";
import { renderRewards } from "./rewards-view.js";
import { createScheduler, dueSkills } from "./schedule.js";
import { migrateStoredBags, poolForSkill, skillById, skillForQuestion, skills } from "./skills.js";
import { hideFamilyScreen, mountFamily } from "./family-view.js";
import {
    attachListen,
    mountListenUi,
    paintCue,
    paintHeaderCue,
    stopSpeech,
    syncButtonLabel,
} from "./listen-ui.js";
import { noteVisit } from "./visits.js";
import { mountWorld } from "./world-view.js";

// Each subject and grade has a shuffle bag saved on the device. A question
// is not shown again until every other question in that pool has been shown.
function storageFor(doc, storage) {
    if (storage) return storage;
    const view = doc.defaultView;
    if (view && view.localStorage) return view.localStorage;
    return {
        getItem() {
            return null;
        },
        setItem() {},
    };
}

function createState() {
    return {
        subject: "numeracy",
        grade: 1,
        score: 0,
        streak: 0,
        attempt: 0,
        currentQuestion: null,
        currentSkillId: null,
        focusSkillId: null,
        mode: "practice",
        fadeHidden: 0,
        hintLevel: 0,
        fadeMiss: false,
        fadeSettled: true,
        pendingExample: false,
        fillsOpen: false,
        example: null,
    };
}

function subjectName(subject) {
    if (subject === "numeracy") return "Numeracy";
    if (subject === "literacy") return "Literacy";
    return subject;
}

export function createGame(doc, storage) {
    const state = createState();
    const store = storageFor(doc, storage);
    mountListenUi(doc, store);
    noteVisit(store, todayIso());
    const progress = loadProgress(store);
    if (!progress.bagMigrated) {
        migrateStoredBags(store);
        progress.bagMigrated = true;
        saveProgress(store, progress);
    }
    const bag = createBag(store);
    const scheduler = createScheduler();
    const sessionId = createSessionId();

    function rewardSources() {
        return { progress, hints: loadHints(store), missions: loadMissions(store) };
    }

    let rewards = syncRewards(loadRewards(store), rewardSources(), todayIso());
    saveRewards(store, rewards);
    let avatar = loadAvatar(store, unlockedIds(rewards));

    const pageRoot = doc.getElementById("page");
    const subjectScreen = doc.getElementById("subject-screen");
    const startScreen = doc.getElementById("start-screen");
    const gameScreen = doc.getElementById("game-screen");
    const memeOverlay = doc.getElementById("meme-overlay");
    const homeTitle = doc.getElementById("home-title");
    const gameHeading = doc.getElementById("game-heading");
    const skillLabel = doc.getElementById("skill-label");
    const mapScreen = doc.getElementById("map-screen");
    const mapTitle = doc.getElementById("map-title");
    const mapDetail = doc.getElementById("map-detail");
    const scoreDisplay = doc.getElementById("score-display");
    const streakText = doc.getElementById("streak-text");
    const questionText = doc.getElementById("question-text");
    const questionVisual = doc.getElementById("question-visual");
    const answerHelp = doc.getElementById("answer-help");
    const optionsContainer = doc.getElementById("options-container");
    let itemHandle = null;
    let typedHandle = null;
    let handsBusy = false;
    const mentorSpeech = doc.getElementById("mentor-speech");
    const mentorAvatar = doc.getElementById("mentor-avatar");
    const mentorName = doc.getElementById("mentor-name");
    const mentorValue = doc.getElementById("mentor-value");
    const memeText = doc.getElementById("meme-text");
    const feedback = doc.getElementById("feedback");
    const nextButton = doc.getElementById("btn-next");
    const continueButton = doc.getElementById("btn-continue");
    const workedPanel = doc.getElementById("worked-panel");
    const workedKicker = doc.getElementById("worked-kicker");
    const workedSteps = doc.getElementById("worked-steps");
    const fadeFills = doc.getElementById("fade-fills");
    const scaffoldLive = doc.getElementById("scaffold-live");
    const hintButton = doc.getElementById("btn-hint");
    const hintLadder = doc.getElementById("hint-ladder");
    const hintOffer = doc.getElementById("hint-offer");
    const IDLE_MS = 45000;
    let idleTimer = 0;

    function moveFocus(element) {
        if (!element || typeof element.focus !== "function") return;
        try {
            element.focus({ focusVisible: true });
        } catch {
            element.focus();
        }
    }

    function updateStats() {
        scoreDisplay.innerText = `Score: ${state.score}`;
        streakText.innerText = `Streak: ${state.streak}`;
    }

    function clearFeedback() {
        feedback.className = "feedback";
        feedback.replaceChildren();
        nextButton.classList.add("hidden");
        nextButton.disabled = true;
        doc.getElementById("btn-listen-feedback")?.classList.add("hidden");
        stopSpeech(doc);
    }

    function setFeedback(kind, message) {
        feedback.className = `feedback feedback-${kind}`;
        const icon = doc.createElement("span");
        icon.className = "feedback-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = kind === "hint" ? "💡" : kind === "explain" ? "📘" : "✓";
        const text = doc.createElement("span");
        text.className = "feedback-text";
        text.textContent = message;
        feedback.replaceChildren(icon, text);
        const listen = doc.getElementById("btn-listen-feedback");
        if (listen) {
            listen.classList.remove("hidden");
            attachListen(doc, listen.parentElement, () => feedback.textContent, {
                id: "btn-listen-feedback",
                label: "Listen to the feedback",
                stopLabel: "Stop reading the feedback",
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
        const mark = doc.createElement("span");
        mark.className = "status-mark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = `${symbol} `;
        statusNode.append(mark, doc.createTextNode(status));
    }

    function optionButtons() {
        return [...optionsContainer.querySelectorAll(":scope > .btn-option")];
    }

    function clearIdle() {
        const view = doc.defaultView;
        if (view) view.clearTimeout(idleTimer);
        idleTimer = 0;
    }

    function armIdle() {
        clearIdle();
        const view = doc.defaultView;
        if (!view || state.mode === "example" || gameScreen.classList.contains("hidden") || !state.currentQuestion) return;
        idleTimer = view.setTimeout(() => {
            if (state.mode === "example" || state.hintLevel >= 3) return;
            if (hintOffer) hintOffer.textContent = "Take your time. If you are stuck, tap I need a hint. A hint is a tool, not a setback.";
            if (hintButton) hintButton.classList.add("offered");
        }, IDLE_MS);
    }

    function announceScaffold(message) {
        if (!scaffoldLive) return;
        scaffoldLive.textContent = "";
        const write = () => {
            scaffoldLive.textContent = message;
        };
        const view = doc.defaultView;
        if (view) view.setTimeout(write, 30);
        else write();
    }

    function resetHintUi() {
        state.hintLevel = 0;
        if (hintLadder) hintLadder.replaceChildren();
        if (hintOffer) hintOffer.textContent = "";
        if (!hintButton) return;
        hintButton.disabled = false;
        syncButtonLabel(hintButton, "hint", "I need a hint");
        hintButton.classList.remove("offered");
        hintButton.classList.add("hidden");
    }

    function clearWorkedPanel() {
        if (workedPanel) workedPanel.classList.add("hidden");
        if (workedKicker) workedKicker.textContent = "";
        if (workedSteps) workedSteps.replaceChildren();
        if (fadeFills) fadeFills.replaceChildren();
        state.fillsOpen = false;
        optionsContainer.inert = false;
        delete optionsContainer.dataset.locked;
    }

    function paintSteps(steps) {
        if (!workedSteps) return;
        workedSteps.replaceChildren();
        steps.forEach((item, index) => {
            const li = doc.createElement("li");
            li.className = "worked-step";
            li.id = `worked-step-${index + 1}`;
            li.tabIndex = -1;
            const label = doc.createElement("span");
            label.className = "worked-step-label";
            label.textContent = `Step ${index + 1}`;
            const body = doc.createElement("span");
            body.textContent = item.text;
            li.append(label, body);
            attachListen(doc, li, () => `${label.textContent} ${body.textContent}`, {
                label: `Listen to step ${index + 1}`,
                stopLabel: `Stop reading step ${index + 1}`,
            });
            workedSteps.append(li);
        });
    }

    function lockAnswers(locked) {
        state.fillsOpen = locked;
        optionsContainer.inert = locked;
        optionsContainer.dataset.locked = locked ? "true" : "false";
        const check = optionsContainer.querySelector("[data-hands-key='check']");
        if (check) check.disabled = locked;
        if (typedHandle) typedHandle.setDisabled(locked);
        else if (!isHandsOn(state.currentQuestion)) {
            for (const button of optionButtons()) {
                if (!button.classList.contains("wrong") && !button.classList.contains("correct")) button.disabled = locked;
            }
        }
    }

    function onFill(step, button, choice) {
        if (button.disabled) return;
        const group = button.parentElement;
        for (const item of group.querySelectorAll("button")) item.disabled = true;
        const status = doc.createElement("span");
        status.className = "option-status";
        const mark = doc.createElement("span");
        mark.className = "status-mark";
        mark.setAttribute("aria-hidden", "true");
        if (choice === step.answer) {
            button.classList.add("correct");
            mark.textContent = "✓ ";
            status.append(mark, doc.createTextNode("That's the step"));
            button.append(status);
            announceScaffold(`Step done. ${step.text}`);
        } else {
            state.fadeMiss = true;
            button.classList.add("wrong");
            mark.textContent = "✗ ";
            status.append(mark, doc.createTextNode("Not this one"));
            button.append(status);
            const note = doc.createElement("p");
            note.className = "fade-prompt";
            note.textContent = `Here is that step: ${step.text}`;
            group.after(note);
            announceScaffold(`Here is that step. ${step.text}`);
        }
        if (!fadeFills.querySelector("button:not([disabled])")) {
            lockAnswers(false);
            if (answerHelp) {
                answerHelp.textContent = isHandsOn(state.currentQuestion) || isTyped(state.currentQuestion)
                    ? itemHelp(state.currentQuestion)
                    : "Now finish the last step. Press 1, 2, 3, or 4, or tap an answer.";
            }
            moveFocus(questionText);
        }
        armIdle();
    }

    function mountPracticeScaffold(question) {
        clearWorkedPanel();
        resetHintUi();
        state.mode = "practice";
        state.fadeMiss = false;
        state.fadeSettled = false;
        if (gameScreen) gameScreen.dataset.mode = state.fadeHidden > 0 ? "fade" : "practice";
        if (hintButton) hintButton.classList.remove("hidden");
        if (!question?.steps || state.fadeHidden < 1) return;
        mentorSpeech.textContent = state.fadeHidden === 1
            ? "Your turn. I left the last step for you."
            : "A little more is yours now. Start with the open step.";
        const view = fadedSteps(question.steps, state.fadeHidden);
        if (workedPanel) workedPanel.classList.remove("hidden");
        if (workedKicker) workedKicker.textContent = fadeKicker(state.fadeHidden);
        paintSteps(view.visible);
        if (fadeFills) {
            view.fills.forEach((item) => {
                const block = doc.createElement("div");
                block.className = "fade-fill";
                const prompt = doc.createElement("p");
                prompt.className = "fade-prompt";
                prompt.id = `fade-prompt-${item.id}`;
                prompt.textContent = item.prompt;
                const group = doc.createElement("div");
                group.className = "fade-choices";
                group.setAttribute("role", "group");
                group.setAttribute("aria-labelledby", prompt.id);
                for (const choice of item.choices) {
                    const button = doc.createElement("button");
                    button.type = "button";
                    button.className = "btn-option btn-fade";
                    button.textContent = choice;
                    button.addEventListener("click", () => onFill(item, button, choice));
                    group.append(button);
                }
                block.append(prompt, group);
                fadeFills.append(block);
            });
        }
        if (view.fills.length > 0) {
            lockAnswers(true);
            if (answerHelp) answerHelp.textContent = "Answer the open step first. Then finish the last step.";
            announceScaffold(`${fadeKicker(state.fadeHidden)} ${view.fills[0].prompt}`);
            const prompt = fadeFills?.querySelector(".fade-prompt");
            if (prompt) {
                prompt.tabIndex = -1;
                moveFocus(prompt);
            }
        } else if (workedKicker) {
            announceScaffold(workedKicker.textContent);
        }
    }

    function fadeHiddenFor(skill) {
        if (!state.focusSkillId || skill.id !== state.focusSkillId) return 0;
        const record = loadHints(store).skills[skill.id];
        if (record?.phase === "fade" && (record.hidden === 1 || record.hidden === 2)) return record.hidden;
        return 0;
    }

    function showExample(skill, spec) {
        const scaffold = buildScaffold(spec);
        state.mode = "example";
        state.example = { skillId: skill.id, spec, scaffold, shown: 0 };
        state.currentQuestion = null;
        state.currentSkillId = skill.id;
        state.attempt = 0;
        state.fadeHidden = 0;
        state.fadeSettled = true;
        state.fillsOpen = false;
        clearIdle();
        gameScreen.dataset.mode = "example";
        gameHeading.innerText = `${subjectName(skill.subject)} · Year ${skill.year}`;
        if (skillLabel) skillLabel.textContent = `Skill: ${skill.name}`;
        questionText.innerText = spec.text;
        paintQuestionChrome(spec.text);
        if (answerHelp) answerHelp.textContent = "Tap Next for each step of this worked example.";
        optionsContainer.replaceChildren();
        itemHandle = null;
        typedHandle = null;
        handsBusy = false;
        delete optionsContainer.dataset.itemType;
        optionsContainer.classList.remove("hands-on-host");
        optionsContainer.classList.remove("typed-host");
        optionsContainer.inert = false;
        clearFeedback();
        resetHintUi();
        if (workedPanel) workedPanel.classList.remove("hidden");
        if (workedSteps) workedSteps.replaceChildren();
        if (fadeFills) fadeFills.replaceChildren();
        if (workedKicker) workedKicker.textContent = "Worked example. Tap Next for the first step.";
        syncButtonLabel(nextButton, "example", "Next");
        nextButton.disabled = false;
        nextButton.classList.remove("hidden");
        mentorSpeech.textContent = "Let's walk through one together. Tap Next when you want the next step.";
        announceScaffold(`Worked example. ${spec.text}`);
        if (!gameScreen.classList.contains("hidden")) moveFocus(questionText);
    }

    function advanceExample() {
        const example = state.example;
        if (!example) return;
        if (example.shown >= example.scaffold.steps.length) {
            finishExample();
            return;
        }
        example.shown += 1;
        const item = example.scaffold.steps[example.shown - 1];
        paintSteps(example.scaffold.steps.slice(0, example.shown));
        if (workedKicker) workedKicker.textContent = `Worked example. Step ${example.shown} of ${example.scaffold.steps.length}.`;
        announceScaffold(`Step ${example.shown} of ${example.scaffold.steps.length}. ${item.text}`);
        stopSpeech(doc);
        if (example.shown === example.scaffold.steps.length) syncButtonLabel(nextButton, "next", "Try one yourself");
        const node = doc.getElementById(`worked-step-${example.shown}`);
        moveFocus(node || nextButton);
    }

    function finishExample() {
        const example = state.example;
        if (!example) return;
        const hints = loadHints(store);
        writePhase(hints, example.skillId, afterExample(), todayIso());
        saveHints(store, hints);
        rewards = addActivity(rewards, "example");
        refreshRewards();
        state.example = null;
        state.mode = "practice";
        state.pendingExample = false;
        syncButtonLabel(nextButton, "next", "Next");
        nextButton.classList.add("hidden");
        nextButton.disabled = true;
        generateQuestion();
    }

    function beginRound() {
        state.mode = "practice";
        state.pendingExample = false;
        state.fadeSettled = true;
        state.example = null;
        syncButtonLabel(nextButton, "next", "Next");
        if (state.focusSkillId) {
            const skill = skillById(state.focusSkillId);
            const hints = loadHints(store);
            const record = hints.skills[skill.id];
            const due = skillStatus(skill, progress, todayIso(), skills) === "due";
            if (openingPlan(record, todayIso(), { due }).phase === "example") {
                showExample(skill, bag.next("skill", skill.id, poolForSkill(skill)));
                return;
            }
        }
        generateQuestion();
    }

    function settleFade() {
        if (state.fadeSettled) return;
        state.fadeSettled = true;
        if (!state.focusSkillId || state.fadeHidden < 1) return;
        if (state.currentSkillId !== state.focusSkillId) return;
        const next = afterFadedItem(state.fadeHidden, { correct: !state.fadeMiss });
        const hints = loadHints(store);
        if (next.phase === "example") {
            state.pendingExample = true;
            writePhase(hints, state.focusSkillId, { phase: "example", hidden: 0 });
        } else {
            writePhase(hints, state.focusSkillId, next);
        }
        saveHints(store, hints);
    }

    function continuePractice() {
        settleFade();
        generateQuestion();
    }

    function revealHint() {
        const question = state.currentQuestion;
        if (!question?.ladder || !hintButton || !hintLadder || state.hintLevel >= 3) return;
        state.hintLevel += 1;
        const rung = question.ladder[state.hintLevel - 1];
        const block = doc.createElement("p");
        block.className = "hint-rung";
        block.tabIndex = -1;
        const label = doc.createElement("span");
        label.className = "hint-rung-label";
        label.textContent = state.hintLevel === 1 ? "Hint 1. A nudge." : state.hintLevel === 2 ? "Hint 2. A strategy." : "Hint 3. Almost the whole step.";
        const body = doc.createElement("span");
        body.textContent = rung.text;
        block.append(label, body);
        attachListen(doc, block, () => `${label.textContent} ${body.textContent}`, {
            label: `Listen to hint ${state.hintLevel}`,
            stopLabel: `Stop reading hint ${state.hintLevel}`,
        });
        hintLadder.append(block);
        stopSpeech(doc);
        if (state.currentSkillId) {
            const hints = loadHints(store);
            recordHintUse(hints, state.currentSkillId, state.hintLevel);
            saveHints(store, hints);
            rewards = addActivity(rewards, "kept-trying");
            refreshRewards();
        }
        mentorSpeech.textContent = "Asking for a hint is a strong move. Use it, then try the step.";
        if (state.hintLevel >= 3) {
            hintButton.disabled = true;
            syncButtonLabel(hintButton, "hint", "That's the last hint");
        }
        moveFocus(block);
        armIdle();
    }

    function currentSkill() {
        return state.currentSkillId ? skillById(state.currentSkillId) : null;
    }

    function paintQuestionChrome(text) {
        const skill = currentSkill();
        paintCue(doc, doc.getElementById("question-cue"), {
            year: skill?.year,
            strand: skill?.strand,
            name: skill?.name,
            text,
            topic: skill?.source?.topic,
        });
        paintHeaderCue(doc, gameHeading, skillLabel, skill);
        attachListen(doc, doc.getElementById("question-text")?.parentElement, () => questionText.textContent, {
            id: "btn-listen-question",
            label: "Listen to the question",
            stopLabel: "Stop reading the question",
        });
        attachListen(doc, doc.getElementById("worked-kicker")?.parentElement, () => {
            const steps = [...(workedSteps?.querySelectorAll(".worked-step") || [])].map((node) => node.textContent).join(" ");
            return `${workedKicker?.textContent || ""} ${questionText.textContent} ${steps}`.trim();
        }, {
            id: "btn-listen-worked",
            label: "Listen to the worked example",
            stopLabel: "Stop reading the worked example",
        });
        stopSpeech(doc);
    }

    function displayQuestion(question) {
        questionText.innerText = question.text;
        paintQuestionChrome(question.text);
        mountQuestionVisual(doc, questionVisual, question.visual);
        optionsContainer.replaceChildren();
        itemHandle = null;
        typedHandle = null;
        handsBusy = false;
        clearFeedback();
        if (isTyped(question)) {
            if (answerHelp) answerHelp.textContent = itemHelp(question);
            optionsContainer.dataset.itemType = "typed";
            optionsContainer.classList.remove("hands-on-host");
            optionsContainer.classList.add("typed-host");
            typedHandle = mountTyped(doc, optionsContainer, question, {
                idPrefix: "practice-typed",
                onSubmit(value) {
                    handleTyped(value);
                },
            });
            if (!gameScreen.classList.contains("hidden")) moveFocus(questionText);
            mountPracticeScaffold(question);
            armIdle();
            return;
        }
        optionsContainer.classList.remove("typed-host");
        if (isHandsOn(question)) {
            if (answerHelp) answerHelp.textContent = itemHelp(question);
            optionsContainer.dataset.itemType = question.type;
            optionsContainer.classList.add("hands-on-host");
            itemHandle = mountItem(doc, optionsContainer, question, {
                onCheck(widgetState) {
                    settleHandsOn(widgetState);
                },
            });
            if (!gameScreen.classList.contains("hidden")) moveFocus(questionText);
            mountPracticeScaffold(question);
            armIdle();
            return;
        }
        if (answerHelp) answerHelp.textContent = "Press 1, 2, 3, or 4, or tap an answer.";
        delete optionsContainer.dataset.itemType;
        optionsContainer.classList.remove("hands-on-host");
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
            button.addEventListener("click", () => handleAnswer(button, option));
            optionsContainer.appendChild(button);
        });
        if (!gameScreen.classList.contains("hidden")) {
            moveFocus(questionText);
        }
        mountPracticeScaffold(question);
        armIdle();
    }

    function focusYear() {
        const year = Number(state.grade);
        if (year >= 1 && year <= 8) return year;
        return 1;
    }

    function scheduleInput() {
        return {
            skills,
            progress,
            subject: state.subject,
            focusYear: focusYear(),
            focusSkillId: state.focusSkillId,
            today: todayIso(),
        };
    }

    // The grade picker keeps the saved whole-year bag until a skill in that
    // year is mastered or a review is due. That is the old no-repeat walk.
    // After that, the session mixes frontier skills with due reviews.
    function useGradeBag(input) {
        if (input.focusSkillId) return false;
        const year = input.focusYear;
        if (year < 1 || year > 5) return false;
        if (dueSkills(input).length > 0) return false;
        const yearSkills = skills.filter((skill) => skill.subject === input.subject && skill.year === year);
        return !yearSkills.some((skill) => isMastered(progress.skills?.[skill.id]));
    }

    function serve(skill, spec) {
        const question = present(spec);
        const scaffold = buildScaffold(spec);
        question.steps = scaffold.steps;
        question.ladder = scaffold.ladder;
        state.currentQuestion = question;
        state.currentSkillId = skill.id;
        state.fadeHidden = fadeHiddenFor(skill);
        state.attempt = 0;
        gameHeading.innerText = `${subjectName(skill.subject)} · Year ${skill.year}`;
        if (skillLabel) skillLabel.textContent = `Skill: ${skill.name}`;
        displayQuestion(question);
    }

    function generateQuestion() {
        if (state.pendingExample && state.focusSkillId) {
            state.pendingExample = false;
            const skill = skillById(state.focusSkillId);
            showExample(skill, bag.next("skill", skill.id, poolForSkill(skill)));
            return;
        }
        const input = scheduleInput();
        if (useGradeBag(input)) {
            const year = input.focusYear;
            const pool = forPlacement(poolFor(input.subject, year));
            const spec = bag.next(input.subject, year, pool);
            const skill = skillForQuestion(input.subject, year, spec);
            if (!skill) throw new Error(`No skill for ${input.subject} grade ${year}: ${spec.text}`);
            serve(skill, spec);
            return;
        }
        const choice = scheduler.next(input);
        const skill = skillById(choice.skillId);
        const spec = bag.next("skill", skill.id, poolForSkill(skill));
        serve(skill, spec);
    }

    function hidePlacementScreens() {
        doc.getElementById("placement-screen")?.classList.add("hidden");
        doc.getElementById("placement-result")?.classList.add("hidden");
    }

    function startGame() {
        hidePlacementScreens();
        hideStudio();
        hideFamilyScreen(doc);
        state.score = 0;
        state.streak = 0;
        state.attempt = 0;
        scheduler.reset();
        updateStats();

        const mentor = cast[Math.floor(Math.random() * cast.length)];
        showMentor(mentor);

        startScreen?.classList.add("hidden");
        mapScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        subjectScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        beginRound();
        const skill = skillById(state.currentSkillId);
        const picked = Number(state.grade);
        if (picked >= 1 && picked <= 8 && skill.year < picked) {
            mentorSpeech.textContent = `${mentor.speech} Earlier skills come first, and this one is ready.`;
        }
    }

    function focusableIn(container) {
        return [...container.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(
            (element) => !element.disabled,
        );
    }

    function paintYou() {
        for (const node of doc.querySelectorAll("[data-you-avatar]")) {
            node.innerHTML = avatarSvg(avatar, `${node.id || "you"}-title`);
        }
    }

    function refreshRewards() {
        rewards = syncRewards(rewards, rewardSources(), todayIso());
        saveRewards(store, rewards);
        const note = doc.getElementById("grow-note");
        if (!note) return rewards;
        const pending = rewards.pending;
        if (pending.length === 0) {
            if (note.textContent !== "") note.textContent = "";
            note.classList.add("hidden");
            return rewards;
        }
        const first = rewardById(pending[0]);
        const more = pending.length > 1 ? ` ${pending.length - 1} more grew too.` : "";
        const text = `${first ? first.earnedLine : "Something new grew."}${more} Open What you've grown to see them. They stay yours.`;
        if (note.textContent !== text) note.textContent = text;
        note.classList.remove("hidden");
        return rewards;
    }

    function hideStudio() {
        doc.getElementById("look-screen")?.classList.add("hidden");
        doc.getElementById("rewards-screen")?.classList.add("hidden");
        doc.body.classList.remove("studio-open");
    }

    let studioReturn = "home";

    function showLook() {
        refreshRewards();
        avatar = loadAvatar(store, unlockedIds(rewards));
        renderAvatarBuilder(doc, {
            avatar,
            rewards,
            evidence: deriveEvidence(rewardSources()),
            onChange(next) {
                avatar = saveAvatar(store, next, unlockedIds(rewards));
                const form = doc.getElementById("avatar-form");
                if (form) form.__avatar = avatar;
                paintYou();
                const preview = doc.getElementById("avatar-preview");
                if (preview) preview.innerHTML = avatarSvg(avatar, "avatar-preview-title");
            },
        });
        paintYou();
    }

    function showRewards() {
        refreshRewards();
        renderRewards(doc, {
            rewards,
            derived: deriveEvidence(rewardSources()),
            onDecor(id, on) {
                rewards = setDecor(rewards, id, on);
                saveRewards(store, rewards);
            },
        });
        rewards = clearPending(rewards);
        saveRewards(store, rewards);
        const note = doc.getElementById("grow-note");
        if (note) {
            note.textContent = "";
            note.classList.add("hidden");
        }
    }

    function openStudio(which, from) {
        studioReturn = from;
        hidePlacementScreens();
        hideFamilyScreen(doc);
        subjectScreen.classList.add("hidden");
        startScreen?.classList.add("hidden");
        gameScreen.classList.add("hidden");
        mapScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        const missions = doc.getElementById("missions-screen");
        const mission = doc.getElementById("mission-screen");
        if (missions) missions.classList.add("hidden");
        if (mission) mission.classList.add("hidden");
        doc.body.classList.remove("missions-open");
        doc.body.classList.remove("mission-open");
        hideStudio();
        doc.body.classList.add("studio-open");
        const screen = doc.getElementById(which === "look" ? "look-screen" : "rewards-screen");
        if (which === "look") showLook();
        else showRewards();
        screen?.classList.remove("hidden");
        moveFocus(doc.getElementById(which === "look" ? "look-title" : "rewards-title"));
    }

    function closeStudio() {
        hideStudio();
        if (studioReturn === "map") {
            mapScreen.classList.remove("hidden");
            doc.body.classList.add("map-open");
            paintMap();
            moveFocus(mapTitle);
            return;
        }
        subjectScreen.classList.remove("hidden");
        paintHome();
        moveFocus(homeTitle);
    }

    function showMentor(person) {
        mentorAvatar.innerHTML = portrait(person);
        mentorName.textContent = person.name;
        mentorValue.textContent = valueLine(person);
        mentorSpeech.textContent = person.speech;
        paintYou();
    }

    let homeNext = null;
    let openWarmup = () => {};

    function paintHome() {
        const today = todayIso();
        const placement = loadPlacement(store);
        const missions = loadMissions(store);
        const started = playerHasHistory(progress, placement, missions);
        homeNext = started ? nextPracticeSkill({ skills, progress, today, placement }) : null;
        const homeMentor = doc.getElementById("home-mentor");
        if (homeMentor) homeMentor.innerHTML = portrait(cast[0], "home-mentor-title");
        const speech = doc.getElementById("home-speech");
        if (speech) speech.textContent = "Hi! Ready to explore?";
        const label = doc.getElementById("hero-label");
        const hero = doc.getElementById("btn-hero");
        if (label && hero) {
            if (homeNext) {
                label.textContent = `Continue: ${homeNext.skill.name}`;
                hero.dataset.skill = homeNext.skill.id;
                hero.dataset.reason = homeNext.reason;
            } else {
                label.textContent = "Start your adventure";
                delete hero.dataset.skill;
                delete hero.dataset.reason;
            }
        }
        for (const subject of ["numeracy", "literacy"]) {
            const card = doc.getElementById(subject === "numeracy" ? "land-numeracy" : "land-literacy");
            if (!card) continue;
            const snap = landSnapshot(subject, progress, today);
            const ring = card.querySelector(".ring-value");
            if (ring) ring.setAttribute("stroke-dasharray", `${snap.percent} 100`);
            const count = card.querySelector(".ring-count");
            if (count) count.textContent = `${snap.mastered} of ${snap.total}`;
            const badge = card.querySelector(".review-badge");
            if (badge) badge.hidden = !snap.reviewReady;
        }
        const more = doc.getElementById("home-more");
        if (more) more.hidden = !started;
        paintYou();
    }

    function showMeme(message) {
        const cheer = message || cheers[Math.floor(Math.random() * cheers.length)];
        memeText.classList.toggle("meme-mastery", Boolean(message));
        memeText.innerText = cheer;
        memeOverlay.classList.remove("hidden");
        doc.body.classList.add("modal-open");
        pageRoot.setAttribute("inert", "");
        moveFocus(continueButton);
    }

    function closeMeme() {
        if (memeOverlay.classList.contains("hidden")) return;
        memeOverlay.classList.add("hidden");
        doc.body.classList.remove("modal-open");
        pageRoot.removeAttribute("inert");
        continuePractice();
    }

    function onKeyDown(event) {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const dialogOpen = !memeOverlay.classList.contains("hidden");
        if (dialogOpen) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeMeme();
                return;
            }
            if (event.key !== "Tab") return;
            const items = focusableIn(memeOverlay);
            if (items.length === 0) {
                event.preventDefault();
                return;
            }
            const first = items[0];
            const last = items[items.length - 1];
            const active = doc.activeElement;
            if (event.shiftKey && (active === first || !memeOverlay.contains(active))) {
                event.preventDefault();
                moveFocus(last);
            } else if (!event.shiftKey && (active === last || !memeOverlay.contains(active))) {
                event.preventDefault();
                moveFocus(first);
            }
            return;
        }

        if (gameScreen.classList.contains("hidden") || event.repeat) return;
        if (state.mode === "example" || state.fillsOpen) return;
        if (isHandsOn(state.currentQuestion) || isTyped(state.currentQuestion)) return;
        const index = "1234".indexOf(event.key);
        if (index === -1) return;
        const button = optionButtons()[index];
        if (!button || button.disabled) return;
        event.preventDefault();
        handleAnswer(button, button.dataset.choice);
    }

    function noteOutcome(result, firstTry) {
        const hinted = Boolean(result.correct && firstTry && state.hintLevel > 0);
        const skillId = state.currentSkillId;
        const wasMastered = skillId ? isMastered(progress.skills?.[skillId]) : false;
        const outcome = skillId
            ? recordAnswer(progress, {
                skillId,
                firstTry: Boolean(result.correct && firstTry),
                revealed: Boolean(result.reveal),
                hintLevel: hinted ? state.hintLevel : 0,
                sessionId,
                today: todayIso(),
            })
            : null;
        if (outcome) saveProgress(store, progress);
        if (skillId && wasMastered && (result.correct || result.reveal)) {
            rewards = addActivity(rewards, "review");
            refreshRewards();
        } else if (outcome?.newlyMastered) {
            refreshRewards();
        }
        const cheer = outcome?.newlyMastered ? masteryCheer(skillById(state.currentSkillId)) : "";
        const speech = hinted ? "You used a hint and worked it out. That still counts." : result.speech;
        mentorSpeech.innerText = cheer || speech;
        updateStats();
        return cheer;
    }

    function settleHandsOn(widgetState) {
        if (handsBusy || !itemHandle || !state.currentQuestion) return;
        const firstTry = (state.attempt ?? 0) === 0;
        const result = applyAnswer(state, widgetState);
        const cheer = noteOutcome(result, firstTry);
        if (result.correct) {
            handsBusy = true;
            itemHandle.lock();
            setFeedback("ok", cheer ? `Correct! ${cheer}` : "Correct!");
            const view = doc.defaultView;
            if (view) {
                    view.setTimeout(() => {
                    handsBusy = false;
                    if (cheer) showMeme(cheer);
                    else if (result.celebrate) showMeme();
                    else continuePractice();
                }, result.delay);
            }
            return;
        }
        state.fadeMiss = true;
        if (result.retry) {
            itemHandle.showHint();
            setFeedback("hint", `Not quite. That's part of learning. Hint: ${result.hint}`);
            if (hintButton) hintButton.classList.add("offered");
            return;
        }
        handsBusy = true;
        itemHandle.reveal();
        setFeedback("explain", `The answer is ${state.currentQuestion.correct}. ${result.explanation}`);
        nextButton.disabled = false;
        nextButton.classList.remove("hidden");
        moveFocus(nextButton);
    }

    function handleTyped(value) {
        if (!typedHandle || !state.currentQuestion) return;
        if (typedValueIsBlank(value)) {
            typedHandle.askForAnswer();
            return;
        }
        const firstTry = (state.attempt ?? 0) === 0;
        const result = applyAnswer(state, value);
        const cheer = noteOutcome(result, firstTry);
        if (result.correct) {
            typedHandle.lock();
            typedHandle.mark("correct");
            setFeedback("ok", "Correct!");
            const view = doc.defaultView;
            if (view) {
                view.setTimeout(() => {
                    if (cheer) showMeme(cheer);
                    else if (result.celebrate) showMeme();
                    else continuePractice();
                }, result.delay);
            }
            return;
        }
        state.fadeMiss = true;
        typedHandle.mark("wrong");
        if (result.retry) {
            setFeedback("hint", `Not quite. That's part of learning. Hint: ${result.hint}`);
            if (hintButton) hintButton.classList.add("offered");
            typedHandle.focus();
            return;
        }
        typedHandle.lock();
        setFeedback("explain", `The answer is ${state.currentQuestion.correct}. ${result.explanation}`);
        nextButton.disabled = false;
        nextButton.classList.remove("hidden");
        moveFocus(nextButton);
    }

    function handleAnswer(button, selected) {
        if (button.disabled) return;
        const firstTry = (state.attempt ?? 0) === 0;
        const result = applyAnswer(state, selected);
        const cheer = noteOutcome(result, firstTry);

        if (result.correct) {
            for (const optionButton of optionButtons()) optionButton.disabled = true;
            showStatus(button, "correct", "Correct", "✓");
            setFeedback("ok", "Correct!");
            const view = doc.defaultView;
            if (view) {
                view.setTimeout(() => {
                    if (cheer) showMeme(cheer);
                    else if (result.celebrate) showMeme();
                    else continuePractice();
                }, result.delay);
            }
            return;
        }

        state.fadeMiss = true;
        if (result.retry) {
            showStatus(button, "wrong", "Not this one", "✗");
            setFeedback("hint", `Not quite. That's part of learning. Hint: ${result.hint}`);
            if (hintButton) hintButton.classList.add("offered");
            const nextEnabled = optionsContainer.querySelector(".btn-option:not(:disabled)");
            if (nextEnabled) moveFocus(nextEnabled);
            return;
        }

        const correct = state.currentQuestion.correct;
        for (const optionButton of optionButtons()) {
            if (optionButton.dataset.choice === correct) showStatus(optionButton, "correct", "Answer", "✓");
            else if (optionButton === button) showStatus(optionButton, "wrong", "Not this one", "✗");
            else optionButton.disabled = true;
        }
        setFeedback("explain", `The answer is ${correct}. ${result.explanation}`);
        nextButton.disabled = false;
        nextButton.classList.remove("hidden");
        moveFocus(nextButton);
    }

    let mapSubject = "numeracy";
    let mapReturn = "home";
    let mapView = "world";

    function prefersReduce() {
        try {
            return Boolean(doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
        } catch {
            return false;
        }
    }

    function prepareMapFolds() {
        let small = false;
        try {
            small = Boolean(doc.defaultView?.matchMedia?.("(max-width: 719px)")?.matches);
        } catch {
            small = false;
        }
        for (const fold of doc.querySelectorAll("#map-screen details.map-fold")) {
            fold.open = !small;
        }
    }

    const world = mountWorld(doc, {
        onView(next) {
            mapView = next;
            paintMap();
        },
    });

    function chooseSkill(skill) {
        state.subject = skill.subject;
        state.grade = skill.year;
        state.focusSkillId = skill.id;
        startGame();
    }

    function paintMap() {
        for (const button of doc.querySelectorAll("[data-map-subject]")) {
            button.setAttribute("aria-pressed", button.dataset.mapSubject === mapSubject ? "true" : "false");
        }
        showMapGuide(doc);
        renderBadges(doc.getElementById("map-badges"), loadMissions(store));
        const placedYear = progress.placementYears?.[mapSubject];
        const recommended = Number.isInteger(placedYear)
            ? recommendedSkills(mapSubject, placedYear, progress, todayIso()).map((skill) => skill.id)
            : [];
        const legendNext = doc.getElementById("map-legend-next");
        if (legendNext) legendNext.classList.toggle("hidden", recommended.length === 0);
        if (recommended.length > 0) {
            doc.getElementById("map-mentor-speech").textContent = "A good next step is marked.";
        }
        renderSkillMap(doc, {
            subject: mapSubject,
            progress,
            today: todayIso(),
            recommendedIds: recommended,
            onChoose: chooseSkill,
        });
        refreshRewards();
        world.paint({
            subject: mapSubject,
            progress,
            today: todayIso(),
            recommendedIds: recommended,
            avatar,
            decorations: activeDecorations(rewards),
            view: mapView,
            onChoose: chooseSkill,
        });
        paintYou();
    }

    function openMap(returnTo, extras = {}) {
        hidePlacementScreens();
        hideStudio();
        hideFamilyScreen(doc);
        mapReturn = returnTo;
        if (extras.subject === "literacy" || extras.subject === "numeracy") mapSubject = extras.subject;
        else if (returnTo === "grades" && (state.subject === "literacy" || state.subject === "numeracy")) {
            mapSubject = state.subject;
        }
        if (extras.view === "list" || extras.view === "world") mapView = extras.view;
        if (extras.year) mapView = "list";
        subjectScreen.classList.add("hidden");
        startScreen?.classList.add("hidden");
        gameScreen.classList.add("hidden");
        paintMap();
        prepareMapFolds();
        mapScreen.classList.remove("hidden");
        doc.body.classList.add("map-open");
        const yearHeading = extras.year ? doc.getElementById(`map-year-${mapSubject}-${extras.year}`) : null;
        if (yearHeading) {
            const reduce = doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
            yearHeading.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
            moveFocus(yearHeading);
        } else {
            moveFocus(mapTitle);
        }
    }

    function closeMap() {
        mapScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        if (mapDetail) mapDetail.textContent = "";
        subjectScreen.classList.remove("hidden");
        paintHome();
        moveFocus(homeTitle);
    }

    doc.querySelectorAll("#subject-screen button[data-subject]").forEach((button) => {
        button.addEventListener("click", () => {
            openMap("home", {
                subject: button.dataset.subject,
                view: prefersReduce() ? "list" : "world",
            });
        });
    });

    doc.getElementById("btn-hero")?.addEventListener("click", () => {
        if (homeNext) {
            chooseSkill(homeNext.skill);
            return;
        }
        openWarmup("home", null);
    });
    doc.getElementById("btn-look")?.addEventListener("click", () => openStudio("look", "home"));
    doc.getElementById("btn-rewards")?.addEventListener("click", () => openStudio("rewards", "home"));
    doc.getElementById("btn-look-map")?.addEventListener("click", () => openStudio("look", "map"));
    doc.getElementById("btn-rewards-map")?.addEventListener("click", () => openStudio("rewards", "map"));
    doc.getElementById("btn-look-back")?.addEventListener("click", () => closeStudio());
    doc.getElementById("btn-rewards-back")?.addEventListener("click", () => closeStudio());
    doc.getElementById("btn-map-back").addEventListener("click", () => closeMap());
    doc.querySelectorAll("[data-map-subject]").forEach((button) => {
        button.addEventListener("click", () => {
            mapSubject = button.dataset.mapSubject;
            paintMap();
        });
    });

    doc.getElementById("btn-quit").addEventListener("click", () => {
        stopSpeech(doc);
        clearIdle();
        state.mode = "practice";
        state.example = null;
        gameScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        subjectScreen.classList.remove("hidden");
        paintHome();
        moveFocus(homeTitle);
    });

    continueButton.addEventListener("click", () => {
        closeMeme();
    });

    nextButton.addEventListener("click", () => {
        if (nextButton.disabled) return;
        stopSpeech(doc);
        if (state.mode === "example") {
            advanceExample();
            return;
        }
        nextButton.disabled = true;
        continuePractice();
    });

    if (hintButton) {
        hintButton.addEventListener("click", () => {
            revealHint();
        });
    }

    showMentor(cast[0]);
    paintHome();

    function showPracticeScreen() {
        startScreen?.classList.add("hidden");
        mapScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        subjectScreen.classList.add("hidden");
        const missions = doc.getElementById("missions-screen");
        const mission = doc.getElementById("mission-screen");
        if (missions) missions.classList.add("hidden");
        if (mission) mission.classList.add("hidden");
        doc.body.classList.remove("missions-open");
        doc.body.classList.remove("mission-open");
        hideStudio();
        gameScreen.classList.remove("hidden");
    }

    // Test seam: show one prepared question on the real game screen.
    function previewQuestion(spec) {
        const question = present(spec);
        const scaffold = buildScaffold(spec);
        question.steps = scaffold.steps;
        question.ladder = scaffold.ladder;
        state.currentQuestion = question;
        state.currentSkillId = null;
        state.fadeHidden = 0;
        state.mode = "practice";
        state.attempt = 0;
        state.score = 0;
        state.streak = 0;
        updateStats();
        gameHeading.innerText = "Practice";
        if (skillLabel) skillLabel.textContent = "Hands-on practice";
        showPracticeScreen();
        displayQuestion(question);
        paintQuestionChrome(question.text);
    }

    doc.addEventListener("keydown", onKeyDown);
    mountMissions(doc, { progress, store, sessionId, bag });
    mountFamily(doc, { storage: store });
    const placementApi = mountPlacement(doc, {
        store,
        progress,
        state,
        beginPractice(skill) {
            state.subject = skill.subject;
            state.grade = skill.year;
            state.focusSkillId = skill.id;
            startGame();
        },
        showMap(subject, year) {
            openMap("home", { subject, year });
        },
        onHome() {
            paintHome();
        },
    });
    openWarmup = placementApi.openWarmup;

    return {
        state,
        generateQuestion,
        displayQuestion,
        showMeme,
        startGame,
        previewQuestion,
    };
}
