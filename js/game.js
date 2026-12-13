import { createBag } from "./bag.js";
import { cast, castIntro, cheers, gradeLabel, portrait, ranks, valueLine } from "./cast.js";
import { forPlacement } from "./items/registry.js";
import { isHandsOn, itemHelp, mountItem } from "./items/mount.js";
import { renderSkillMap, showMapGuide } from "./map-view.js";
import { mountMissions, renderBadges } from "./mission-play.js";
import { loadMissions } from "./missions.js";
import { createSessionId, isMastered, loadProgress, masteryCheer, recordAnswer, saveProgress, todayIso } from "./mastery.js";
import { mountPlacement } from "./placement-play.js";
import { recommendedSkills } from "./placement.js";
import { present } from "./question.js";
import { poolFor } from "./questions/index.js";
import { applyAnswer } from "./scoring.js";
import { createScheduler, dueSkills } from "./schedule.js";
import { migrateStoredBags, poolForSkill, skillById, skillForQuestion, skills } from "./skills.js";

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
    const progress = loadProgress(store);
    if (!progress.bagMigrated) {
        migrateStoredBags(store);
        progress.bagMigrated = true;
        saveProgress(store, progress);
    }
    const bag = createBag(store);
    const scheduler = createScheduler();
    const sessionId = createSessionId();

    const pageRoot = doc.getElementById("page");
    const subjectScreen = doc.getElementById("subject-screen");
    const startScreen = doc.getElementById("start-screen");
    const gameScreen = doc.getElementById("game-screen");
    const memeOverlay = doc.getElementById("meme-overlay");
    const homeTitle = doc.getElementById("home-title");
    const subjectTitle = doc.getElementById("subject-title");
    const gameHeading = doc.getElementById("game-heading");
    const skillLabel = doc.getElementById("skill-label");
    const mapScreen = doc.getElementById("map-screen");
    const mapTitle = doc.getElementById("map-title");
    const mapDetail = doc.getElementById("map-detail");
    const scoreDisplay = doc.getElementById("score-display");
    const streakText = doc.getElementById("streak-text");
    const questionText = doc.getElementById("question-text");
    const answerHelp = doc.getElementById("answer-help");
    const optionsContainer = doc.getElementById("options-container");
    let itemHandle = null;
    let handsBusy = false;
    const mentorSpeech = doc.getElementById("mentor-speech");
    const mentorAvatar = doc.getElementById("mentor-avatar");
    const mentorName = doc.getElementById("mentor-name");
    const mentorValue = doc.getElementById("mentor-value");
    const memeText = doc.getElementById("meme-text");
    const feedback = doc.getElementById("feedback");
    const nextButton = doc.getElementById("btn-next");
    const continueButton = doc.getElementById("btn-continue");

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
        return [...optionsContainer.querySelectorAll(".btn-option")];
    }

    function displayQuestion(question) {
        questionText.innerText = question.text;
        optionsContainer.replaceChildren();
        itemHandle = null;
        handsBusy = false;
        clearFeedback();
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
        state.currentQuestion = question;
        state.currentSkillId = skill.id;
        state.attempt = 0;
        gameHeading.innerText = `${subjectName(skill.subject)} · Grade ${skill.year}`;
        if (skillLabel) skillLabel.textContent = `Skill: ${skill.name}`;
        displayQuestion(question);
    }

    function generateQuestion() {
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
        state.score = 0;
        state.streak = 0;
        state.attempt = 0;
        scheduler.reset();
        updateStats();

        const mentor = cast[Math.floor(Math.random() * cast.length)];
        showMentor(mentor);

        startScreen.classList.add("hidden");
        mapScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        subjectScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        generateQuestion();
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

    function showMentor(person) {
        mentorAvatar.innerHTML = portrait(person);
        mentorName.textContent = person.name;
        mentorValue.textContent = valueLine(person);
        mentorSpeech.textContent = person.speech;
    }

    function applyRanks() {
        for (const button of doc.querySelectorAll("#start-screen [data-grade]")) {
            const grade = Number.parseInt(button.dataset.grade, 10);
            if (ranks.some((item) => item.grade === grade)) button.textContent = gradeLabel(grade);
        }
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
        generateQuestion();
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
        if (isHandsOn(state.currentQuestion)) return;
        const index = "1234".indexOf(event.key);
        if (index === -1) return;
        const button = optionButtons()[index];
        if (!button || button.disabled) return;
        event.preventDefault();
        handleAnswer(button, button.dataset.choice);
    }

    function noteOutcome(result, firstTry) {
        const outcome = state.currentSkillId
            ? recordAnswer(progress, {
                skillId: state.currentSkillId,
                firstTry: Boolean(result.correct && firstTry),
                revealed: Boolean(result.reveal),
                sessionId,
                today: todayIso(),
            })
            : null;
        if (outcome) saveProgress(store, progress);
        const cheer = outcome?.newlyMastered ? masteryCheer(skillById(state.currentSkillId)) : "";
        mentorSpeech.innerText = cheer || result.speech;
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
                    else generateQuestion();
                }, result.delay);
            }
            return;
        }
        if (result.retry) {
            itemHandle.showHint();
            setFeedback("hint", `Not quite. Hint: ${result.hint}`);
            return;
        }
        handsBusy = true;
        itemHandle.reveal();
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
                    else generateQuestion();
                }, result.delay);
            }
            return;
        }

        if (result.retry) {
            showStatus(button, "wrong", "Not this one", "✗");
            setFeedback("hint", `Not quite. Hint: ${result.hint}`);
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
            doc.getElementById("map-mentor-speech").textContent = "Skills marked as a good next step are a friendly place to grow.";
        }
        renderSkillMap(doc, {
            subject: mapSubject,
            progress,
            today: todayIso(),
            recommendedIds: recommended,
            onChoose(skill) {
                state.subject = skill.subject;
                state.grade = skill.year;
                state.focusSkillId = skill.id;
                startGame();
            },
        });
    }

    function openMap(returnTo, extras = {}) {
        hidePlacementScreens();
        mapReturn = returnTo;
        if (extras.subject === "literacy" || extras.subject === "numeracy") mapSubject = extras.subject;
        else if (returnTo === "grades" && (state.subject === "literacy" || state.subject === "numeracy")) {
            mapSubject = state.subject;
        }
        subjectScreen.classList.add("hidden");
        startScreen.classList.add("hidden");
        gameScreen.classList.add("hidden");
        mapScreen.classList.remove("hidden");
        doc.body.classList.add("map-open");
        paintMap();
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
        if (mapReturn === "grades") {
            startScreen.classList.remove("hidden");
            moveFocus(subjectTitle);
        } else {
            subjectScreen.classList.remove("hidden");
            moveFocus(homeTitle);
        }
    }

    doc.querySelectorAll("#subject-screen button[data-subject]").forEach((button) => {
        button.addEventListener("click", () => {
            state.subject = button.dataset.subject;
            subjectTitle.innerText = state.subject.toUpperCase();
            subjectScreen.classList.add("hidden");
            startScreen.classList.remove("hidden");
            moveFocus(subjectTitle);
        });
    });

    doc.getElementById("btn-back-subject").addEventListener("click", () => {
        startScreen.classList.add("hidden");
        subjectScreen.classList.remove("hidden");
        moveFocus(homeTitle);
    });

    doc.querySelectorAll("#start-screen .btn-grade").forEach((button) => {
        button.addEventListener("click", () => {
            state.grade = Number.parseInt(button.dataset.grade, 10);
            state.focusSkillId = null;
            startGame();
        });
    });

    doc.getElementById("btn-map").addEventListener("click", () => openMap("home"));
    doc.getElementById("btn-map-grades").addEventListener("click", () => openMap("grades"));
    doc.getElementById("btn-map-back").addEventListener("click", () => closeMap());
    doc.querySelectorAll("[data-map-subject]").forEach((button) => {
        button.addEventListener("click", () => {
            mapSubject = button.dataset.mapSubject;
            paintMap();
        });
    });

    doc.getElementById("btn-quit").addEventListener("click", () => {
        gameScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        subjectScreen.classList.remove("hidden");
        moveFocus(homeTitle);
    });

    continueButton.addEventListener("click", () => {
        closeMeme();
    });

    nextButton.addEventListener("click", () => {
        if (nextButton.disabled) return;
        nextButton.disabled = true;
        generateQuestion();
    });

    const castNote = doc.getElementById("cast-note");
    if (castNote) castNote.textContent = castIntro();
    applyRanks();
    showMentor(cast[0]);

    function showPracticeScreen() {
        startScreen.classList.add("hidden");
        mapScreen.classList.add("hidden");
        doc.body.classList.remove("map-open");
        subjectScreen.classList.add("hidden");
        const missions = doc.getElementById("missions-screen");
        const mission = doc.getElementById("mission-screen");
        if (missions) missions.classList.add("hidden");
        if (mission) mission.classList.add("hidden");
        doc.body.classList.remove("missions-open");
        doc.body.classList.remove("mission-open");
        gameScreen.classList.remove("hidden");
    }

    // Test seam: show one prepared question on the real game screen.
    function previewQuestion(spec) {
        const question = present(spec);
        state.currentQuestion = question;
        state.currentSkillId = null;
        state.attempt = 0;
        state.score = 0;
        state.streak = 0;
        updateStats();
        gameHeading.innerText = "Practice";
        if (skillLabel) skillLabel.textContent = "Hands-on practice";
        showPracticeScreen();
        displayQuestion(question);
    }

    doc.addEventListener("keydown", onKeyDown);
    mountMissions(doc, { progress, store, sessionId, bag });
    mountPlacement(doc, {
        store,
        progress,
        state,
        beginPractice(skill) {
            state.subject = skill.subject;
            state.grade = skill.year;
            state.focusSkillId = skill.id;
            startGame();
        },
        showMap(subject, year, returnTo) {
            openMap(returnTo === "grades" ? "grades" : "home", { subject, year });
        },
    });

    return {
        state,
        generateQuestion,
        displayQuestion,
        showMeme,
        startGame,
        previewQuestion,
    };
}
