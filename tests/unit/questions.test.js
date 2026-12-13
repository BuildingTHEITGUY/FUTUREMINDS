import { beforeAll, describe, expect, it } from 'vitest';
import { cast } from '../../js/cast.js';
import { poolFor } from '../../js/questions/index.js';
import { GENERATORS, combinations, generate, loadGame, showQuestion } from '../helpers/game.js';

/**
 * Safety net for the question generators.
 *
 * The dice tests cover every roll of Math.random the parameter generators
 * can make. They lock the wording and the answer, so a later refactor
 * cannot silently change what a child is asked.
 *
 * Grade 2's fourth choice is answer + 1 when the step is 2, because
 * answer + 2 is the same number as one step too far. Grade 3 only keeps
 * equations with one true operator, and deals +, -, x, and ÷. Grade 5
 * skips triples whose designed choices are not four different numbers.
 */

let dom;

beforeAll(() => {
  dom = loadGame();
});

function expectPlayable(question) {
  expect(question.text.trim().length).toBeGreaterThan(0);
  expect(question.options).toHaveLength(4);
  expect(new Set(question.options).size).toBe(4);
  for (const option of question.options) {
    expect(typeof option).toBe('string');
    expect(option).toBe(option.trim());
    expect(option.length).toBeGreaterThan(0);
  }
  expect(question.options).toContain(question.correct);
  expect(question.options.filter((option) => option === question.correct)).toHaveLength(1);
}

function sorted(values) {
  return [...values].map(String).sort();
}

function applyOperator(op, a, b) {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case 'x':
      return a * b;
    case '÷':
      return b !== 0 && a % b === 0 ? a / b : Number.NaN;
    default:
      return Number.NaN;
  }
}

describe('script load', () => {
  it('exposes every generator used by the page', () => {
    for (const name of GENERATORS) {
      expect(typeof dom.window[name]).toBe('function');
    }
  });

  it('shows the generated question on the four option buttons', () => {
    for (const subject of ['numeracy', 'literacy']) {
      for (const grade of [1, 2, 3, 4, 5]) {
        const view = showQuestion(dom, subject, grade);
        expect(view.shownText, `${subject} grade ${grade}`).toBe(view.question.text);
        expect(view.shownOptions, `${subject} grade ${grade}`).toEqual(view.question.options);
        expect(view.shownOptions).toHaveLength(4);
        expectPlayable(view.question);
      }
    }
  });

  it('sends an unknown grade back to that subject\'s grade 1 pool', () => {
    for (const subject of ['numeracy', 'literacy']) {
      const unknown = showQuestion(dom, subject, 99);
      const grade1Texts = poolFor(subject, 1).map((question) => question.text);
      expect(grade1Texts, subject).toContain(unknown.question.text);
      expectPlayable(unknown.question);
    }
  });
});

describe('numeracy grade 1', () => {
  it('answers how many stickers are left, for every mentor and share', () => {
    for (const sequence of combinations([cast.length, 5, 2])) {
      const question = generate(dom, 'generateNumGrade1', sequence);
      const match = question.text.match(/^([A-Za-z]+) has (\d+) stickers\. (She|He) shares (\d+) with a friend\. How many are left\?$/);
      expect(match, question.text).not.toBeNull();
      const person = cast.find((item) => item.name === match[1]);
      expect(person, question.text).toBeTruthy();
      expect(match[3]).toBe(person.pronouns.subject);
      const start = Number(match[2]);
      const given = Number(match[4]);
      const answer = start - given;
      expect(start).toBeGreaterThanOrEqual(3);
      expect(start).toBeLessThanOrEqual(7);
      expect(given).toBeGreaterThanOrEqual(1);
      expect(given).toBeLessThanOrEqual(2);
      expect(question.correct).toBe(String(answer));
      expect(sorted(question.options)).toEqual(sorted([answer, answer + 1, answer - 1, answer + 2]));
      expectPlayable(question);
    }
  });
});

describe('numeracy grade 2', () => {
  it('asks for the next term of an arithmetic sequence, for all 15 rolls', () => {
    for (const sequence of combinations([5, 3])) {
      const question = generate(dom, 'generateNumGrade2', sequence);
      const match = question.text.match(/^Find the next number: (\d+), (\d+), (\d+), (\d+), \?$/);
      expect(match, question.text).not.toBeNull();
      const terms = match.slice(1, 5).map(Number);
      const step = terms[1] - terms[0];
      expect(terms[2] - terms[1]).toBe(step);
      expect(terms[3] - terms[2]).toBe(step);
      expect(terms[0]).toBeGreaterThanOrEqual(2);
      expect(terms[0]).toBeLessThanOrEqual(6);
      expect(step).toBeGreaterThanOrEqual(2);
      expect(step).toBeLessThanOrEqual(4);
      const answer = terms[3] + step;
      expect(question.correct).toBe(String(answer));
      expectPlayable(question);
    }
  });

  // Step 2 makes `answer + step` the same number as `answer + 2`.
  // That choice is the other off-by-one instead: "2, 4, 6, 8, ?" is 10,
  // with choices 10, 9, 12, 11.
  it('grade 2 choices are the four designed numbers, with no duplicates', () => {
    const collisions = [];
    for (const sequence of combinations([5, 3])) {
      const question = generate(dom, 'generateNumGrade2', sequence);
      const terms = question.text.match(/\d+/g).map(Number);
      const step = terms[1] - terms[0];
      const answer = Number(question.correct);
      const fourth = step === 2 ? answer + 1 : answer + 2;
      const intended = [answer, answer - 1, answer + step, fourth];
      if (new Set(intended).size !== 4 || sorted(question.options).join() !== sorted(intended).join()) {
        collisions.push(`${question.text} intended [${intended.join(', ')}] shown [${question.options.join(', ')}]`);
      }
    }
    expect(collisions).toEqual([]);
  });
});

describe('numeracy grade 3', () => {
  it('keys an operator that makes the equation true, for all 25 rolls', () => {
    for (const sequence of combinations([5, 5])) {
      const question = generate(dom, 'generateNumGrade3', sequence);
      const match = question.text.match(/^Make this true: (\d+) \[ \? \] (\d+) = (\d+)$/);
      expect(match, question.text).not.toBeNull();
      const a = Number(match[1]);
      const b = Number(match[2]);
      const result = Number(match[3]);
      expect(a).toBeGreaterThanOrEqual(2);
      expect(a).toBeLessThanOrEqual(6);
      expect(b).toBeGreaterThanOrEqual(2);
      expect(b).toBeLessThanOrEqual(6);
      expect(sorted(question.options)).toEqual(sorted(['+', '-', 'x', '÷']));
      expect(['+', '-', 'x', '÷']).toContain(question.correct);
      expect(applyOperator(question.correct, a, b), question.text).toBe(result);
      expectPlayable(question);
    }
  });

  it('grade 3 does not always ask for multiplication', () => {
    const used = new Set();
    for (const sequence of combinations([5, 5])) {
      used.add(generate(dom, 'generateNumGrade3', sequence).correct);
    }
    expect(used.size).toBeGreaterThan(1);
  });

  // 2 [ ? ] 2 = 4 is true for both + and x, so that equation is not asked.
  it('grade 3 equations have exactly one true operator', () => {
    const collisions = [];
    for (const sequence of combinations([5, 5])) {
      const question = generate(dom, 'generateNumGrade3', sequence);
      const match = question.text.match(/Make this true: (\d+) \[ \? \] (\d+) = (\d+)/);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const result = Number(match[3]);
      const works = ['+', '-', 'x', '÷'].filter((op) => applyOperator(op, a, b) === result);
      if (works.length !== 1 || works[0] !== question.correct) {
        collisions.push(`${question.text} keyed ${question.correct}, true operators: ${works.join(', ')}`);
      }
    }
    expect(collisions).toEqual([]);
  });
});

describe('numeracy grade 4', () => {
  it('counts how many more friends are needed, for all 12 rolls', () => {
    for (const sequence of combinations([3, 4])) {
      const question = generate(dom, 'generateNumGrade4', sequence);
      const match = question.text.match(
        /^The welcome team needs (\d+) cards\. They have made (\d+)\. Each friend makes (\d+) cards\. How many more friends are needed\?$/,
      );
      expect(match, question.text).not.toBeNull();
      const total = Number(match[1]);
      const alreadyHas = Number(match[2]);
      const perFriend = Number(match[3]);
      expect(alreadyHas).toBeGreaterThanOrEqual(2);
      expect(alreadyHas).toBeLessThanOrEqual(4);
      expect(perFriend).toBe(2);
      const answer = (total - alreadyHas) / perFriend;
      expect(Number.isInteger(answer)).toBe(true);
      expect(answer).toBeGreaterThanOrEqual(3);
      expect(answer).toBeLessThanOrEqual(6);
      expect(question.correct).toBe(String(answer));
      expect(sorted(question.options)).toEqual(sorted([answer, answer + 1, answer - 1, answer + 2]));
      expectPlayable(question);
    }
  });
});

describe('numeracy grade 5', () => {
  it('keys the PEMDAS total and not the left-to-right total, for all 60 rolls', () => {
    for (const sequence of combinations([5, 4, 3])) {
      const question = generate(dom, 'generateNumGrade5', sequence);
      const match = question.text.match(/^Use PEMDAS: (\d+) \+ (\d+) x (\d+) = \?$/);
      expect(match, question.text).not.toBeNull();
      const a = Number(match[1]);
      const b = Number(match[2]);
      const c = Number(match[3]);
      expect(a).toBeGreaterThanOrEqual(2);
      expect(a).toBeLessThanOrEqual(6);
      expect(b).toBeGreaterThanOrEqual(2);
      expect(b).toBeLessThanOrEqual(5);
      expect(c).toBeGreaterThanOrEqual(2);
      expect(c).toBeLessThanOrEqual(4);
      const answer = a + b * c;
      const leftToRight = (a + b) * c;
      expect(leftToRight).not.toBe(answer);
      expect(question.correct).toBe(String(answer));
      expectPlayable(question);
    }
  });

  // Designed choices are [true total, left-to-right total, true total + c,
  // left-to-right total - b]. Triples where those are not four different
  // numbers (2 + 2 x 2, 2 + 4 x 3, 3 + 3 x 3, and the rest of that family)
  // are not asked. A rejected roll is replaced by another triple that is.
  it('grade 5 choices are the four designed numbers, with the true total exactly once', () => {
    const collisions = [];
    for (const sequence of combinations([5, 4, 3])) {
      const question = generate(dom, 'generateNumGrade5', sequence);
      const match = question.text.match(/(\d+) \+ (\d+) x (\d+)/);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const c = Number(match[3]);
      const answer = a + b * c;
      const leftToRight = (a + b) * c;
      const intended = [answer, leftToRight, answer + c, leftToRight - b];
      const correctSlots = intended.filter((value) => value === answer).length;
      if (new Set(intended).size !== 4 || correctSlots !== 1 || sorted(question.options).join() !== sorted(intended).join()) {
        collisions.push(
          `${a} + ${b} x ${c} intended [${intended.join(', ')}] shown [${question.options.join(', ')}]`,
        );
      }
    }
    expect(collisions).toEqual([]);
  });
});

describe('literacy generators', () => {
  for (const name of [
    'generateLitGrade1',
    'generateLitGrade2',
    'generateLitGrade3',
    'generateLitGrade4',
    'generateLitGrade5',
  ]) {
    it(`${name} returns one hinted question with a single keyed answer`, () => {
      const question = generate(dom, name, [0.2]);
      expectPlayable(question);
      expect(question.hint.trim().length).toBeGreaterThan(10);
      expect(question.explanation.trim().length).toBeGreaterThan(10);
      const grade = Number(name.slice(-1));
      expect(poolFor('literacy', grade).map((item) => item.text)).toContain(question.text);
    });
  }
});
