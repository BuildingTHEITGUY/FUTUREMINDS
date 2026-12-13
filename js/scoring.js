// One place for "was that right, and what happens next".
// Explain-and-retry can change this result (explanation, another try on
// the same question) without the button code knowing the rules.
export function applyAnswer(state, selected) {
    const correct = selected === state.currentQuestion.correct;
    if (correct) {
        state.score += 10 + state.streak * 2;
        state.streak += 1;
        return {
            correct: true,
            speech: "Good job! Keep it up!",
            delay: 1000,
            celebrate: state.streak > 0 && state.streak % 3 === 0,
        };
    }
    state.streak = 0;
    return {
        correct: false,
        speech: "Oops! Try again, don't give up!",
        delay: 2000,
        celebrate: false,
    };
}
