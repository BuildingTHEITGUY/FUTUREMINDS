import { describe, expect, it } from 'vitest';
import { loadGame } from '../helpers/game.js';

function buttonFor(document, choice) {
  return [...document.querySelectorAll('.btn-option')].find((button) => button.dataset.choice === choice);
}

function wrongChoices(question) {
  return question.options.filter((option) => option !== question.correct);
}

describe('explain and retry', () => {
  it('announces a hint on the first miss and leaves the other choices open', () => {
    const dom = loadGame();
    const document = dom.window.document;
    const harness = dom.window.__futureMindsTest;
    harness.setState({ subject: 'literacy', grade: 2, attempt: 0 });
    harness.generateQuestion();
    const question = harness.getState().currentQuestion;
    const live = document.getElementById('feedback');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.getAttribute('role')).toBe('status');

    buttonFor(document, wrongChoices(question)[0]).click();

    expect(live.textContent).toContain('Hint:');
    expect(live.textContent).toContain(question.hint);
    expect(document.querySelector('.btn-option.correct')).toBeNull();
    expect(document.querySelector('.btn-option.wrong .option-status').textContent).toBe('✗ Not this one');
    expect(document.querySelectorAll('.btn-option:not([disabled])')).toHaveLength(3);
    expect(document.getElementById('btn-next').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('score-display').innerText).toBe('Score: 0');
    expect(document.getElementById('streak-display').textContent).toBe('🔥 Streak: 0');
    expect(document.getElementById('question-text').innerText).toBe(question.text);
  });

  it('scores a second-try success and says it is correct in words', () => {
    const dom = loadGame();
    const document = dom.window.document;
    const harness = dom.window.__futureMindsTest;
    harness.setState({ subject: 'literacy', grade: 3, attempt: 0 });
    harness.generateQuestion();
    const question = harness.getState().currentQuestion;
    buttonFor(document, wrongChoices(question)[0]).click();
    buttonFor(document, question.correct).click();

    expect(document.querySelector('.btn-option.correct .option-status').textContent).toBe('✓ Correct');
    expect(document.getElementById('feedback').textContent).toContain('Correct');
    expect(document.getElementById('score-display').innerText).toBe('Score: 5');
    expect(document.getElementById('streak-display').textContent).toBe('🔥 Streak: 0');
    expect(document.getElementById('mentor-speech').innerText).toBe('Yes! You worked it out.');
  });

  it('shows the explanation and waits for Next after a second miss', () => {
    const dom = loadGame();
    const document = dom.window.document;
    const harness = dom.window.__futureMindsTest;
    harness.setState({ subject: 'numeracy', grade: 1, attempt: 0 });
    harness.generateQuestion();
    const question = harness.getState().currentQuestion;
    const [first, second] = wrongChoices(question);
    buttonFor(document, first).click();
    buttonFor(document, second).click();

    const feedback = document.getElementById('feedback').textContent;
    expect(feedback).toContain(`The answer is ${question.correct}`);
    expect(feedback).toContain(question.explanation);
    expect(document.querySelector('.btn-option.correct .option-status').textContent).toBe('✓ Answer');
    expect(document.querySelector('.btn-option.wrong .option-status').textContent).toBe('✗ Not this one');
    expect(document.querySelectorAll('.btn-option:not([disabled])')).toHaveLength(0);
    const next = document.getElementById('btn-next');
    expect(next.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('question-text').innerText).toBe(question.text);
    expect(document.getElementById('score-display').innerText).toBe('Score: 0');
    expect(document.getElementById('streak-display').textContent).toBe('🔥 Streak: 0');

    next.click();
    expect(document.getElementById('question-text').innerText).not.toBe(question.text);
    expect(document.getElementById('feedback').textContent).toBe('');
    expect(next.classList.contains('hidden')).toBe(true);
  });
});
