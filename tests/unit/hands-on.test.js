import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { reduceBar, checkBar, hintBar, solvedBar, createBarState } from '../../js/items/bar-model.js';
import { checkBaseTen, createBaseTenState, hintBaseTen, reduceBaseTen, solvedBaseTen } from '../../js/items/base-ten.js';
import { checkDrag, createDragState, hintDrag, reduceDrag, solvedDrag } from '../../js/items/drag-word.js';
import { checkFraction, createFractionState, hintFraction, reduceFraction, solvedFraction } from '../../js/items/fraction-bar.js';
import { mountItem } from '../../js/items/mount.js';
import { checkNumberLine, createNumberLineState, hintNumberLine, reduceNumberLine, solvedNumberLine } from '../../js/items/number-line.js';
import { HANDS_ON_TYPES, forPlacement, itemProblem } from '../../js/items/registry.js';
import { checkTap, createTapState, hintTap, reduceTap, solvedTap } from '../../js/items/tap-word.js';
import { emptyProgress, recordAnswer } from '../../js/mastery.js';
import { present } from '../../js/question.js';
import { poolFor } from '../../js/questions/index.js';
import { demoSpec, handsOnPool } from '../../js/questions/hands-on/pools.js';
import { applyAnswer } from '../../js/scoring.js';
import { beginRun, masteryEvent, setQuestion, submitQuestion } from '../../js/missions.js';
import { drawPlacementQuestion } from '../../js/placement.js';
import { poolForSkill, skillById, skills } from '../../js/skills.js';

function prepared(type) {
  return present(demoSpec(type));
}

describe('number line', () => {
  const question = prepared('number-line');

  it('steps to the target and rejects a short count', () => {
    let state = createNumberLineState(question);
    expect(checkNumberLine(question, state)).toBe(false);
    for (let step = 0; step < question.target - question.start; step += 1) {
      state = reduceNumberLine(question, state, 'ArrowRight').state;
    }
    expect(checkNumberLine(question, state)).toBe(true);
    expect(checkNumberLine(question, solvedNumberLine(question))).toBe(true);
  });

  it('picks up and drops with Enter, and stops at the ends', () => {
    const start = createNumberLineState(question);
    const held = reduceNumberLine(question, start, 'Enter');
    expect(held.state.held).toBe(true);
    expect(held.live).toMatch(/Picked up/);
    const dropped = reduceNumberLine(question, held.state, ' ');
    expect(dropped.state.held).toBe(false);
    const stuck = reduceNumberLine(question, start, 'ArrowLeft');
    expect(stuck.state.index).toBe(question.min);
    expect(stuck.handled).toBe(true);
    expect(reduceNumberLine(question, start, '1').handled).toBe(false);
  });

  it('marks a neighbouring tick as a hint without moving the marker', () => {
    const state = createNumberLineState(question);
    const hinted = hintNumberLine(question, state);
    expect(hinted.state.index).toBe(state.index);
    expect(hinted.state.guide).toBe(question.target - question.step);
    expect(checkNumberLine(question, hinted.state)).toBe(false);
  });
});

describe('base-ten blocks', () => {
  const question = prepared('base-ten');

  it('builds the number with arrow keys', () => {
    let state = createBaseTenState(question);
    expect(state.place).toBe('tens');
    state = reduceBaseTen(question, state, 'ArrowUp').state;
    state = reduceBaseTen(question, state, 'ArrowRight').state;
    expect(state.place).toBe('ones');
    state = reduceBaseTen(question, state, 'ArrowUp').state;
    state = reduceBaseTen(question, state, 'ArrowUp').state;
    expect(checkBaseTen(question, state)).toBe(true);
    expect(checkBaseTen(question, createBaseTenState(question))).toBe(false);
  });

  it('trades ten ones for a ten and keeps the same value', () => {
    const spec = handsOnPool('num-y2-blocks-trade')[0];
    const trade = present(spec);
    let state = createBaseTenState(trade);
    expect(checkBaseTen(trade, state)).toBe(false);
    state = reduceBaseTen(trade, { ...state, place: 'ones' }, 't').state;
    expect(state.tens).toBe(trade.target.tens);
    expect(state.ones).toBe(trade.target.ones);
    expect(checkBaseTen(trade, state)).toBe(true);
    const blocked = reduceBaseTen(trade, { ...solvedBaseTen(trade), place: 'ones' }, 't');
    expect(blocked.state.ones).toBe(trade.target.ones);
  });

  it('highlights the tens as a hint', () => {
    const state = createBaseTenState(question);
    const hinted = hintBaseTen(question, state);
    expect(hinted.state.highlight).toBe('tens');
    expect(checkBaseTen(question, hinted.state)).toBe(false);
  });
});

describe('bar model', () => {
  const question = prepared('bar-model');

  it('grows the bar to the answer and clamps at the ends', () => {
    let state = createBarState(question);
    expect(checkBar(question, state)).toBe(false);
    for (let step = 0; step < question.answer; step += 1) state = reduceBar(question, state, 'ArrowRight').state;
    expect(checkBar(question, state)).toBe(true);
    const capped = reduceBar(question, { ...solvedBar(question), value: question.max }, 'ArrowRight');
    expect(capped.state.value).toBe(question.max);
    const floor = reduceBar(question, createBarState(question), 'ArrowLeft');
    expect(floor.state.value).toBe(0);
    expect(reduceBar(question, solvedBar(question), 'End').state.value).toBe(question.max);
  });

  it('shows one segment as a hint and leaves the length alone', () => {
    const hinted = hintBar(question, createBarState(question));
    expect(hinted.state.hintSegment).toBe(true);
    expect(hinted.state.value).toBe(question.start);
    expect(checkBar(question, hinted.state)).toBe(false);
  });
});

describe('fraction bar', () => {
  const question = prepared('fraction-bar');

  it('shades the right number of parts', () => {
    let state = createFractionState(question);
    expect(checkFraction(question, state)).toBe(false);
    for (let index = 0; index < question.numerator; index += 1) {
      state = reduceFraction(question, { ...state, cursor: index }, 'Enter').state;
    }
    expect(state.shaded.filter(Boolean)).toHaveLength(question.numerator);
    expect(checkFraction(question, state)).toBe(true);
    expect(checkFraction(question, solvedFraction(question))).toBe(true);
  });

  it('shades one part as a hint and does not finish a multi-part bar', () => {
    const hinted = hintFraction(question, createFractionState(question));
    expect(hinted.state.shaded.filter(Boolean)).toHaveLength(1);
    expect(question.numerator).toBeGreaterThan(1);
    expect(checkFraction(question, hinted.state)).toBe(false);
  });

  it('compares by selecting a bar and matches equivalents by count', () => {
    const compare = present(handsOnPool('num-y5-bar-compare')[0]);
    let state = createFractionState(compare);
    state = reduceFraction(compare, state, 'Enter').state;
    expect(checkFraction(compare, state)).toBe(compare.bars[0].id === compare.answer);
    const equivalent = present(handsOnPool('num-y4-bar-equivalent')[0]);
    expect(checkFraction(equivalent, solvedFraction(equivalent))).toBe(true);
    const hinted = hintFraction(compare, createFractionState(compare));
    expect(hinted.state.selected).toBeNull();
    expect(hinted.state.hintId).toBe(compare.answer);
  });
});

describe('drag word', () => {
  const question = prepared('drag-word');

  it('picks up words and drops them in solution order', () => {
    const state = {
      bank: question.solution.slice(),
      slots: question.solution.map(() => null),
      zone: 'bank',
      index: 0,
      picked: null,
      hinted: false,
      hintId: null,
    };
    let current = state;
    for (let index = 0; index < question.solution.length; index += 1) {
      current = { ...current, zone: 'bank', index: 0 };
      current = reduceDrag(question, current, 'Enter').state;
      current = reduceDrag(question, current, 'Enter').state;
    }
    expect(checkDrag(question, current)).toBe(true);
    expect(checkDrag(question, createDragState(question))).toBe(false);
    expect(checkDrag(question, solvedDrag(question))).toBe(true);
  });

  it('places only the first word as a hint', () => {
    const hinted = hintDrag(question, {
      bank: question.words.map((word) => word.id),
      slots: question.solution.map(() => null),
      zone: 'bank',
      index: 0,
      picked: null,
      hinted: false,
      hintId: null,
    });
    expect(hinted.state.slots[0]).toBe(question.solution[0]);
    expect(hinted.state.slots.slice(1).every((id) => id == null)).toBe(true);
    expect(checkDrag(question, hinted.state)).toBe(false);
  });

  it('marks a gap word without filling the gap', () => {
    const gap = present(handsOnPool('lit-y2-gap-word')[0]);
    const hinted = hintDrag(gap, createDragState(gap));
    expect(hinted.state.hintId).toBe(gap.solution[0]);
    expect(hinted.state.slots[0]).toBeNull();
    expect(checkDrag(gap, hinted.state)).toBe(false);
    expect(checkDrag(gap, solvedDrag(gap))).toBe(true);
  });
});

describe('tap word', () => {
  const question = prepared('tap-word');

  it('moves and selects the answer', () => {
    let state = createTapState();
    const index = question.tokens.findIndex((token) => token.id === question.answer);
    for (let step = 0; step < index; step += 1) state = reduceTap(question, state, 'ArrowRight').state;
    state = reduceTap(question, state, 'Enter').state;
    expect(checkTap(question, state)).toBe(true);
    expect(checkTap(question, createTapState())).toBe(false);
    expect(checkTap(question, solvedTap(question))).toBe(true);
  });

  it('highlights the answer without selecting it', () => {
    const hinted = hintTap(question, createTapState());
    expect(hinted.state.hintId).toBe(question.answer);
    expect(hinted.state.selected).toBeNull();
    expect(checkTap(question, hinted.state)).toBe(false);
  });
});

describe('hands-on content', () => {
  it('uses each type in at least five skills and keeps a multiple-choice mix', () => {
    for (const type of HANDS_ON_TYPES) {
      const users = skills.filter((skill) => poolForSkill(skill).some((item) => item.type === type));
      expect(users.length, type).toBeGreaterThanOrEqual(5);
    }
    const handsOnSkills = skills.filter((skill) => skill.source.kind === 'hands-on');
    expect(handsOnSkills.length).toBe(30);
    for (const skill of handsOnSkills) {
      const pool = poolForSkill(skill);
      expect(pool.some((item) => item.type && item.type !== 'multiple-choice'), skill.id).toBe(true);
      expect(pool.some((item) => !item.type), skill.id).toBe(true);
    }
  });

  it('accepts only valid hands-on questions, with a working check and hint', () => {
    for (const skill of skills) {
      for (const item of poolForSkill(skill)) {
        if (!item.type || item.type === 'multiple-choice' || item.type === 'typed') continue;
        expect(itemProblem(item), item.text).toBeNull();
        const question = present(item);
        expect(question.correct.length).toBeGreaterThan(0);
        expect(question.hint.length).toBeGreaterThan(0);
        expect(question.explanation.length).toBeGreaterThanOrEqual(20);
      }
    }
  });

  it('keeps the grade quick start on multiple choice', () => {
    for (const subject of ['numeracy', 'literacy']) {
      for (const year of [1, 2, 3, 4, 5]) {
        const placed = forPlacement(poolFor(subject, year));
        expect(placed).toHaveLength(poolFor(subject, year).length);
        expect(placed.every((item) => !item.type || item.type === 'multiple-choice')).toBe(true);
      }
    }
    const mixed = forPlacement([{ type: 'number-line', text: 'Mark 3' }, { text: 'What is 2 + 2?' }]);
    expect(mixed).toEqual([{ text: 'What is 2 + 2?' }]);
  });

  it('keeps the warm-up on multiple choice even for a hands-on skill', () => {
    const skill = skillById('num-y1-line-whole');
    const question = drawPlacementQuestion(skill, [], () => 0);
    expect(question.type == null || question.type === 'multiple-choice').toBe(true);
    expect(question.options).toHaveLength(4);
    expect(question.options).toContain(question.correct);
  });

  it('mounts every demo with a check button, a live region, and an svg', () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    const doc = dom.window.document;
    for (const type of HANDS_ON_TYPES) {
      const root = doc.getElementById('root');
      mountItem(doc, root, present(demoSpec(type)), { onCheck() {} });
      expect(root.querySelector('[data-hands-key="check"]'), type).toBeTruthy();
      expect(root.querySelector('[aria-live="polite"]'), type).toBeTruthy();
      expect(root.querySelector('svg'), type).toBeTruthy();
    }
  });
});

describe('hands-on scoring', () => {
  it('gives a second-try hands-on answer the same first-try rule as multiple choice', () => {
    const question = prepared('number-line');
    const run = { score: 0, streak: 0, attempt: 0, currentQuestion: question };
    const miss = applyAnswer(run, createNumberLineState(question));
    expect(miss.retry).toBe(true);
    expect(miss.hint).toBe(question.hint);
    const recovered = applyAnswer(run, solvedNumberLine(question));
    expect(recovered.correct).toBe(true);
    expect(run.score).toBe(5);

    const mission = beginRun({ id: 'demo', steps: [] });
    setQuestion(mission, question);
    const wrong = submitQuestion(mission, createNumberLineState(question));
    expect(wrong.retry).toBe(true);
    const right = submitQuestion(mission, solvedNumberLine(question));
    const event = masteryEvent({ type: 'question', skillId: 'num-y1-line-whole' }, right, 'session-a', '2026-04-02');
    expect(event.firstTry).toBe(false);
    const progress = emptyProgress();
    recordAnswer(progress, event);
    expect(progress.skills['num-y1-line-whole'].credits).toEqual([]);

    const fresh = beginRun({ id: 'demo', steps: [] });
    setQuestion(fresh, question);
    const first = submitQuestion(fresh, solvedNumberLine(question));
    const credit = masteryEvent({ type: 'question', skillId: 'num-y1-line-whole' }, first, 'session-b', '2026-04-02');
    recordAnswer(progress, credit);
    expect(progress.skills['num-y1-line-whole'].credits).toEqual([{ session: 'session-b', day: '2026-04-02' }]);
  });
});
