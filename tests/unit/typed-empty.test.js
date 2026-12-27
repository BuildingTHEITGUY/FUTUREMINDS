import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../../js/bag.js';
import { present } from '../../js/question.js';
import { PROGRESS_KEY } from '../../js/mastery.js';
import { loadGame } from '../helpers/game.js';

const typedSpec = {
  type: 'typed',
  text: 'What is 600 + 600?',
  correct: '1200',
  hint: 'Add the hundreds, then write the total.',
  explanation: '600 + 600 is 1200.',
  input: 'numeric',
};

function masteredRecord() {
  return {
    credits: [
      { session: 'round-a', day: '2020-01-01' },
      { session: 'round-b', day: '2020-01-02' },
      { session: 'round-c', day: '2020-01-03' },
    ],
    masteredOn: '2020-01-03',
    intervalDays: 60,
    dueOn: '2099-01-01',
  };
}

describe('empty typed answers', () => {
  it('leaves attempts, streak, score, and mastery unchanged', () => {
    const storage = memoryStorage();
    const beforeProgress = {
      version: 1,
      bagMigrated: true,
      placementYears: {},
      skills: { 'num-y5-order': masteredRecord() },
    };
    storage.setItem(PROGRESS_KEY, JSON.stringify(beforeProgress));
    const dom = loadGame(storage);
    const document = dom.window.document;
    const harness = dom.window.__futureMindsTest;
    const question = present(typedSpec);
    document.getElementById('game-screen').classList.remove('hidden');
    harness.setState({
      currentQuestion: question,
      currentSkillId: 'num-y5-order',
      attempt: 0,
      score: 12,
      streak: 3,
    });
    harness.displayQuestion(question);

    const input = document.getElementById('practice-typed-answer');
    const form = document.querySelector('.typed-form');
    const prompt = document.getElementById('practice-typed-prompt');
    expect(prompt.getAttribute('aria-live')).toBe('polite');

    input.value = '';
    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(prompt.textContent).toBe('Type your answer first');
    expect(document.activeElement).toBe(input);
    expect(harness.getState().attempt).toBe(0);
    expect(harness.getState().score).toBe(12);
    expect(harness.getState().streak).toBe(3);
    expect(document.getElementById('feedback').textContent).toBe('');

    input.value = '   ';
    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(prompt.textContent).toBe('Type your answer first');
    expect(harness.getState().attempt).toBe(0);
    expect(harness.getState().score).toBe(12);
    expect(harness.getState().streak).toBe(3);

    const saved = JSON.parse(storage.getItem(PROGRESS_KEY));
    expect(saved.skills['num-y5-order']).toEqual(beforeProgress.skills['num-y5-order']);
  });
});
