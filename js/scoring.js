import { answerIsCorrect } from "./items/registry.js";

// One place for "was that right, and what happens next".
// A miss on the first try keeps the score and the streak and offers the
// hint. A second try that works scores 5 and keeps the streak. A second
// miss clears the streak and reveals the explanation. A first-try success
// still scores 10 plus the streak bonus and celebrates every third one.
export function applyAnswer(state, selected) {
    const question = state.currentQuestion;
    const correct = answerIsCorrect(question, selected);
    const attempt = state.attempt ?? 0;

    if (correct) {
        const firstTry = attempt === 0;
        if (firstTry) {
            state.score += 10 + state.streak * 2;
            state.streak += 1;
        } else {
            state.score += 5;
        }
        state.attempt = 0;
        return {
            correct: true,
            retry: false,
            reveal: false,
            speech: firstTry ? "Good job! Keep it up!" : "Yes! You worked it out.",
            delay: 1000,
            celebrate: firstTry && state.streak % 3 === 0,
        };
    }

    if (attempt === 0) {
        state.attempt = 1;
        return {
            correct: false,
            retry: true,
            reveal: false,
            speech: "Not quite. Read the hint and try once more!",
            delay: 0,
            celebrate: false,
            hint: question.hint,
        };
    }

    state.streak = 0;
    state.attempt = 0;
    return {
        correct: false,
        retry: false,
        reveal: true,
        speech: "Let's see how this one works.",
        delay: 0,
        celebrate: false,
        explanation: question.explanation,
    };
}
