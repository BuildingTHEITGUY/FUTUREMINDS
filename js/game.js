import { mentors, winMemes } from "./content.js";
import { generatorFor } from "./questions/index.js";
import { applyAnswer } from "./scoring.js";

// A new question must not be one of the previous five. Every grade's pool
// has more than five stems, so this never has to give up and repeat.
const RECENT_LIMIT = 5;

function createState() {
    return {
        subject: "numeracy",
        grade: 1,
        score: 0,
        streak: 0,
        currentQuestion: null,
        recentTexts: [],
        recentSubject: null,
        recentGrade: null,
    };
}

export function createGame(doc) {
    const state = createState();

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

    function updateStats() {
        scoreDisplay.innerText = `Score: ${state.score}`;
        streakDisplay.innerText = `🔥 Streak: ${state.streak}`;
    }

    function displayQuestion(question) {
        questionText.innerText = question.text;
        optionsContainer.innerHTML = "";
        for (const option of question.options) {
            const button = doc.createElement("button");
            button.className = "btn-option";
            button.innerText = option;
            button.addEventListener("click", () => handleAnswer(button, option));
            optionsContainer.appendChild(button);
        }
    }

    function generateQuestion() {
        if (state.recentSubject !== state.subject || state.recentGrade !== state.grade) {
            state.recentTexts = [];
            state.recentSubject = state.subject;
            state.recentGrade = state.grade;
        }
        const generate = generatorFor(state.subject, state.grade);
        const question = generate(state.recentTexts);
        state.recentTexts = [...state.recentTexts, question.text].slice(-RECENT_LIMIT);
        state.currentQuestion = question;
        displayQuestion(question);
    }

    function startGame() {
        state.score = 0;
        state.streak = 0;
        state.recentTexts = [];
        state.recentSubject = state.subject;
        state.recentGrade = state.grade;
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
        const correct = state.currentQuestion.correct;
        for (const optionButton of optionsContainer.querySelectorAll(".btn-option")) {
            optionButton.disabled = true;
        }

        const result = applyAnswer(state, selected);
        mentorSpeech.innerText = result.speech;
        updateStats();

        if (result.correct) {
            button.classList.add("correct");
        } else {
            button.classList.add("wrong");
            for (const optionButton of optionsContainer.querySelectorAll(".btn-option")) {
                if (optionButton.innerText === correct) optionButton.classList.add("correct");
            }
        }

        setTimeout(() => {
            if (result.celebrate) showMeme();
            else generateQuestion();
        }, result.delay);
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

    return {
        state,
        generateQuestion,
        displayQuestion,
        showMeme,
        startGame,
    };
}
