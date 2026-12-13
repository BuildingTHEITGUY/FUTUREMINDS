import { createBag } from "./bag.js";
import { cast, castIntro, cheers, gradeLabel, portrait, ranks, valueLine } from "./cast.js";
import { present } from "./question.js";
import { poolFor } from "./questions/index.js";
import { applyAnswer } from "./scoring.js";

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
    };
}

function subjectName(subject) {
    if (subject === "numeracy") return "Numeracy";
    if (subject === "literacy") return "Literacy";
    return subject;
}

export function createGame(doc, storage) {
    const state = createState();
    const bag = createBag(storageFor(doc, storage));

    const pageRoot = doc.getElementById("page");
    const subjectScreen = doc.getElementById("subject-screen");
    const startScreen = doc.getElementById("start-screen");
    const gameScreen = doc.getElementById("game-screen");
    const memeOverlay = doc.getElementById("meme-overlay");
    const homeTitle = doc.getElementById("home-title");
    const subjectTitle = doc.getElementById("subject-title");
    const gameHeading = doc.getElementById("game-heading");
    const scoreDisplay = doc.getElementById("score-display");
    const streakText = doc.getElementById("streak-text");
    const questionText = doc.getElementById("question-text");
    const optionsContainer = doc.getElementById("options-container");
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
        optionsContainer.innerHTML = "";
        clearFeedback();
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

    function generateQuestion() {
        const pool = poolFor(state.subject, state.grade);
        const spec = bag.next(state.subject, state.grade, pool);
        const question = present(spec);
        state.currentQuestion = question;
        state.attempt = 0;
        displayQuestion(question);
    }

    function startGame() {
        state.score = 0;
        state.streak = 0;
        state.attempt = 0;
        updateStats();

        const mentor = cast[Math.floor(Math.random() * cast.length)];
        showMentor(mentor);
        gameHeading.innerText = `${subjectName(state.subject)} · Grade ${state.grade}`;

        startScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        generateQuestion();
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

    function showMeme() {
        const cheer = cheers[Math.floor(Math.random() * cheers.length)];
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
        const index = "1234".indexOf(event.key);
        if (index === -1) return;
        const button = optionButtons()[index];
        if (!button || button.disabled) return;
        event.preventDefault();
        handleAnswer(button, button.dataset.choice);
    }

    function handleAnswer(button, selected) {
        if (button.disabled) return;
        const result = applyAnswer(state, selected);
        mentorSpeech.innerText = result.speech;
        updateStats();

        if (result.correct) {
            for (const optionButton of optionButtons()) optionButton.disabled = true;
            showStatus(button, "correct", "Correct", "✓");
            setFeedback("ok", "Correct!");
            const view = doc.defaultView;
            if (view) {
                view.setTimeout(() => {
                    if (result.celebrate) showMeme();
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

    doc.querySelectorAll("#subject-screen .btn-grade").forEach((button) => {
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
            startGame();
        });
    });

    doc.getElementById("btn-quit").addEventListener("click", () => {
        gameScreen.classList.add("hidden");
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

    doc.addEventListener("keydown", onKeyDown);

    return {
        state,
        generateQuestion,
        displayQuestion,
        showMeme,
        startGame,
    };
}
