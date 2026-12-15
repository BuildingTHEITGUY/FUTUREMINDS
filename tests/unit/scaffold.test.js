import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../../js/bag.js';
import {
  creditTotal,
  emptyProgress,
  hintCreditWeight,
  isMastered,
  isNearly,
  recordAnswer,
} from '../../js/mastery.js';
import {
  HINTS_KEY,
  LONG_GAP_DAYS,
  afterExample,
  afterFadedItem,
  buildScaffold,
  daysBetween,
  fadedSteps,
  loadHints,
  needsWorkedExample,
  openingPlan,
  recordHintUse,
  saveHints,
} from '../../js/scaffold.js';
import { poolForSkill, skills } from '../../js/skills.js';
import { loadGame } from '../helpers/game.js';

const TODAY = '2026-12-14';

function mentionsAnswer(text, answer) {
  const escaped = answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, 'i').test(text);
}

function answerOf(item) {
  if (item.correct != null && String(item.correct)) return String(item.correct);
  if (item.label != null) return String(item.label);
  if (typeof item.answer === 'string') return item.answer;
  return '';
}

describe('backward fading', () => {
  it('walks a full example, then the last step, then the last two, then independent', () => {
    expect(afterExample()).toMatchObject({ phase: 'fade', hidden: 1 });
    const second = afterFadedItem(1, { correct: true });
    expect(second).toEqual({ phase: 'fade', hidden: 2 });
    expect(afterFadedItem(2, { correct: true })).toEqual({ phase: 'independent', hidden: 0 });
  });

  it('restores one step after a missed faded step, and a full example when the last step was the only blank', () => {
    expect(afterFadedItem(2, { correct: false })).toEqual({ phase: 'fade', hidden: 1 });
    expect(afterFadedItem(1, { correct: false })).toEqual({ phase: 'example', hidden: 0 });
  });

  it('shows an example on the first visit and again after a long gap or a week-old review', () => {
    expect(LONG_GAP_DAYS).toBe(14);
    expect(needsWorkedExample(null, TODAY)).toBe(true);
    expect(needsWorkedExample({ exampleOn: TODAY }, TODAY)).toBe(false);
    expect(daysBetween('2026-12-01', TODAY)).toBe(13);
    expect(needsWorkedExample({ exampleOn: '2026-12-01' }, TODAY)).toBe(false);
    expect(daysBetween('2026-11-30', TODAY)).toBe(14);
    expect(needsWorkedExample({ exampleOn: '2026-11-30' }, TODAY)).toBe(true);
    expect(needsWorkedExample({ exampleOn: '2026-12-07' }, TODAY, { due: true })).toBe(true);
    expect(needsWorkedExample({ exampleOn: '2026-12-13' }, TODAY, { due: true })).toBe(false);
    const midFade = { exampleOn: TODAY, phase: 'fade', hidden: 2 };
    expect(openingPlan(midFade, TODAY)).toEqual({ phase: 'fade', hidden: 2 });
    expect(openingPlan({ exampleOn: TODAY, phase: 'example', hidden: 0 }, TODAY)).toEqual({ phase: 'example' });
  });

  it('blanks only the trailing steps and keeps the question itself as the final step', () => {
    const { steps } = buildScaffold({
      text: 'Noor has 5 stickers. She shares 2 with a friend. How many are left?',
      correct: '3',
      hint: 'Start with how many there are, then take away the ones that are given away.',
      explanation: '5 take away 2 is 3.',
    });
    expect(fadedSteps(steps, 1).visible.map((step) => step.id)).toEqual(['notice', 'strategy']);
    expect(fadedSteps(steps, 1).fills).toEqual([]);
    const two = fadedSteps(steps, 2);
    expect(two.visible.map((step) => step.id)).toEqual(['notice']);
    expect(two.fills).toHaveLength(1);
    expect(two.fills[0].choices).toContain(two.fills[0].answer);
    expect(two.fills[0].answer).not.toBe('3');
  });
});

describe('hint ladder storage and credit', () => {
  it('logs the count and the deepest rung per skill', () => {
    const storage = memoryStorage();
    const data = loadHints(storage);
    recordHintUse(data, 'num-y1-take-away', 1);
    recordHintUse(data, 'num-y1-take-away', 3);
    recordHintUse(data, 'lit-y1-noun', 2);
    saveHints(storage, data);
    const loaded = loadHints(storage);
    expect(HINTS_KEY).toBe('futureminds.hints.v1');
    expect(loaded.skills['num-y1-take-away']).toMatchObject({ hintCount: 2, maxLevel: 3 });
    expect(loaded.skills['lit-y1-noun']).toMatchObject({ hintCount: 1, maxLevel: 2 });
    expect(loadHints({ getItem() { return '{'; } }).skills).toEqual({});
  });

  it('keeps a modest credit for a hinted first try and still allows mastery', () => {
    expect(hintCreditWeight(0)).toBe(1);
    expect(hintCreditWeight(1)).toBe(0.75);
    expect(hintCreditWeight(2)).toBe(0.5);
    expect(hintCreditWeight(3)).toBe(0.5);
    const progress = emptyProgress();
    const skillId = 'num-y1-take-away';
    recordAnswer(progress, { skillId, firstTry: true, revealed: false, hintLevel: 1, sessionId: 'h1', today: '2026-12-01' });
    expect(progress.skills[skillId].credits[0].weight).toBe(0.75);
    expect(creditTotal(progress.skills[skillId])).toBe(0.75);
    expect(isNearly(progress.skills[skillId])).toBe(false);
    recordAnswer(progress, { skillId, firstTry: true, revealed: false, hintLevel: 3, sessionId: 'h2', today: '2026-12-01' });
    expect(creditTotal(progress.skills[skillId])).toBe(1.25);
    recordAnswer(progress, { skillId, firstTry: true, revealed: false, hintLevel: 0, sessionId: 'h3', today: '2026-12-02' });
    expect(isNearly(progress.skills[skillId])).toBe(true);
    expect(isMastered(progress.skills[skillId])).toBe(false);
    recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 'h4', today: '2026-12-03' });
    expect(isMastered(progress.skills[skillId])).toBe(true);
  });
});

describe('scaffolds for every skill', () => {
  it('gives maths and grammar, including hands-on items, three steps and three hints', () => {
    expect(skills.length).toBeGreaterThan(10);
    for (const skill of skills) {
      const pool = poolForSkill(skill);
      expect(pool.length, skill.id).toBeGreaterThan(0);
      for (const item of pool) {
        const scaffold = buildScaffold(item);
        expect(scaffold.steps, item.text).toHaveLength(3);
        expect(scaffold.steps[2].final, item.text).toBe(true);
        expect(scaffold.ladder, item.text).toHaveLength(3);
        const answer = answerOf(item);
        for (const rung of scaffold.ladder) {
          expect(rung.text.length, item.text).toBeGreaterThan(12);
          expect(rung.text.trim(), item.text).not.toBe(answer);
          expect(rung.text.toLowerCase(), item.text).not.toMatch(/^the answer is/);
        }
        if (answer.length >= 4) {
          for (const rung of scaffold.ladder) {
            expect(mentionsAnswer(rung.text, answer), `${skill.id}: ${item.text} / ${rung.text}`).toBe(false);
          }
        }
        for (const step of scaffold.steps.slice(0, 2)) {
          expect(step.choices, item.text).toContain(step.answer);
          expect(new Set(step.choices).size, item.text).toBe(step.choices.length);
          if (answer) expect(step.answer, `${skill.id}: ${item.text}`).not.toBe(answer);
        }
      }
    }
  });

  it('walks a sticker problem with the numbers from the question and a hand-written ladder', () => {
    const scaffold = buildScaffold({
      text: 'Noor has 5 stickers. She shares 2 with a friend. How many are left?',
      correct: '3',
      hint: 'Start with how many there are, then take away the ones that are given away.',
      explanation: '5 take away 2 is 3.',
    });
    expect(scaffold.steps[0].text).toContain('5');
    expect(scaffold.steps[0].answer).toBe('5');
    expect(scaffold.steps[1].answer).toBe('2');
    expect(scaffold.ladder[2].text).not.toContain('3');
    expect(scaffold.ladder[0].text).toMatch(/\?/);
  });
});

describe('worked example on the page', () => {
  it('opens a skill with a stepped example, then a faded practice item and a hint ladder', () => {
    const dom = loadGame();
    const document = dom.window.document;
    document.getElementById('land-numeracy').click();
    document.querySelector('[data-skill="num-y1-take-away"]').click();
    expect(document.getElementById('game-screen').dataset.mode).toBe('example');
    expect(document.getElementById('worked-kicker').textContent).toMatch(/Worked example/);
    expect(document.getElementById('btn-hint').classList.contains('hidden')).toBe(true);
    const next = document.getElementById('btn-next');
    expect(next.classList.contains('hidden')).toBe(false);
    next.click();
    next.click();
    next.click();
    expect(document.querySelectorAll('.worked-step')).toHaveLength(3);
    expect(next.textContent).toBe('Try one yourself');
    next.click();
    expect(document.getElementById('game-screen').dataset.mode).toBe('fade');
    expect(document.getElementById('worked-kicker').textContent).toMatch(/last step/i);
    expect(document.querySelectorAll('#options-container .btn-option')).toHaveLength(4);
    const hint = document.getElementById('btn-hint');
    expect(hint.classList.contains('hidden')).toBe(false);
    hint.click();
    hint.click();
    hint.click();
    expect(document.querySelectorAll('.hint-rung')).toHaveLength(3);
    expect(hint.disabled).toBe(true);
    const saved = JSON.parse(dom.window.localStorage.getItem(HINTS_KEY));
    expect(saved.skills['num-y1-take-away'].hintCount).toBe(3);
    expect(saved.skills['num-y1-take-away'].maxLevel).toBe(3);
    const live = document.getElementById('scaffold-live');
    expect(live.getAttribute('aria-live')).toBe('polite');
  });
});
