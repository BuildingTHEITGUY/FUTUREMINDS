import { createBag } from "./bag.js";
import { mentors, winMemes } from "./content.js";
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

export function createGame(doc, storage) {
    const state = createState();
    const bag = createBag(storageFor(doc, storage));
    const view = doc.defaultView;

    const subjectScreen = doc.getElementById("subject-screen");
    const startScreen = doc.getElementById("start-screen");
    const gameScreen = doc.getElementById("game-screen");
    const memeOverlay = doc.getElementById("meme-overlay");
    const subjectTitle = doc.getElementById("subject-title");
    const scoreDisplay = doc.getElementById("score-display");
    const streakDisplay = doc.getElementById("streak-display");
    const questionText = doc.getElementById("question-text");
    const optionsContainer = doc.getElementById("options-container");
    const mentorSpeech = doc.getElementById("mentor-speech");
    const mentorAvatar = doc.getElementById("mentor-avatar");
    const memeText = doc.getElementById("meme-text");
    const feedback = doc.getElementById("feedback");
    const nextButton = doc.getElementById("btn-next");

    function updateStats() {
        scoreDisplay.innerText = `Score: ${state.score}`;
        streakDisplay.innerText = `🔥 Streak: ${state.streak}`;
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

    function showStatus(button, className, status) {
        button.classList.add(className);
        button.disabled = true;
        let statusNode = button.querySelector(".option-status");
        if (!statusNode) {
            statusNode = doc.createElement("span");
            statusNode.className = "option-status";
            button.append(statusNode);
        }
        statusNode.textContent = status;
    }

    function optionButtons() {
        return [...optionsContainer.querySelectorAll(".btn-option")];
    }

    function displayQuestion(question) {
        questionText.innerText = question.text;
        optionsContainer.innerHTML = "";
        clearFeedback();
        for (const option of question.options) {
            const button = doc.createElement("button");
            button.type = "button";
            button.className = "btn-option";
            button.dataset.choice = option;
            const label = doc.createElement("span");
            label.className = "option-label";
            label.textContent = option;
            button.append(label);
            button.addEventListener("click", () => handleAnswer(button, option));
            optionsContainer.appendChild(button);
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

        const mentor = mentors[Math.floor(Math.random() * mentors.length)];
        mentorAvatar.innerText = mentor.avatar;
        mentorSpeech.innerText = mentor.defaultSpeech;

        startScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
        generateQuestion();
    }

    function showMeme() {
        const meme = winMemes[Math.floor(Math.random() * winMemes.length)];
        memeText.innerText = meme;
        memeOverlay.classList.remove("hidden");
    }

    function handleAnswer(button, selected) {
        if (button.disabled) return;
        const result = applyAnswer(state, selected);
        mentorSpeech.innerText = result.speech;
        updateStats();

        if (result.correct) {
            for (const optionButton of optionButtons()) optionButton.disabled = true;
            showStatus(button, "correct", "Correct");
            setFeedback("ok", "Correct!");
            view.setTimeout(() => {
                if (result.celebrate) showMeme();
                else generateQuestion();
            }, result.delay);
            return;
        }

        if (result.retry) {
            showStatus(button, "wrong", "Not this one");
            setFeedback("hint", `Not quite. Hint: ${result.hint}`);
            const nextEnabled = optionsContainer.querySelector(".btn-option:not(:disabled)");
            if (nextEnabled) nextEnabled.focus();
            return;
        }

        const correct = state.currentQuestion.correct;
        for (const optionButton of optionButtons()) {
            if (optionButton.dataset.choice === correct) showStatus(optionButton, "correct", "Answer");
            else if (optionButton === button) showStatus(optionButton, "wrong", "Not this one");
            else optionButton.disabled = true;
        }
        setFeedback("explain", `The answer is ${correct}. ${result.explanation}`);
        nextButton.disabled = false;
        nextButton.classList.remove("hidden");
        nextButton.focus();
    }

    doc.querySelectorAll("#subject-screen .btn-grade").forEach((button) => {
        button.addEventListener("click", () => {
            state.subject = button.dataset.subject;
            subjectTitle.innerText = state.subject.toUpperCase();
            subjectTitle.dataset.text = state.subject.toUpperCase();
            subjectScreen.classList.add("hidden");
            startScreen.classList.remove("hidden");
        });
    });

    doc.getElementById("btn-back-subject").addEventListener("click", () => {
        startScreen.classList.add("hidden");
        subjectScreen.classList.remove("hidden");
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
    });

    doc.getElementById("btn-continue").addEventListener("click", () => {
        memeOverlay.classList.add("hidden");
        generateQuestion();
    });

    nextButton.addEventListener("click", () => {
        if (nextButton.disabled) return;
        nextButton.disabled = true;
        generateQuestion();
    });

    return {
        state,
        generateQuestion,
        displayQuestion,
        showMeme,
        startGame,
    };
}
