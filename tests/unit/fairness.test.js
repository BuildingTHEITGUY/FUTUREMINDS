import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadGame } from '../helpers/game.js';
import { shuffle } from '../../js/shuffle.js';
import { applyAnswer } from '../../js/scoring.js';
import { poolFor } from '../../js/questions/index.js';
import { generateNumGrade2, generateNumGrade3, generateNumGrade5, poolNumGrade2, poolNumGrade5, poolsNumGrade3 } from '../../js/questions/numeracy.js';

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

function assertPlayable(question) {
  expect(question.options).toHaveLength(4);
  expect(new Set(question.options).size).toBe(4);
  expect(question.options.filter((option) => option === question.correct)).toHaveLength(1);
}

describe('question pools', () => {
  it('gives every grade at least 6 different questions, so the last 5 can be avoided', () => {
    for (const subject of ['numeracy', 'literacy']) {
      for (const grade of [1, 2, 3, 4, 5]) {
        const pool = poolFor(subject, grade);
        const texts = pool.map((question) => question.text);
        expect(new Set(texts).size, `${subject} grade ${grade}`).toBe(pool.length);
        expect(pool.length, `${subject} grade ${grade}`).toBeGreaterThanOrEqual(6);
        for (const question of pool) assertPlayable(question);
      }
    }
  });

  it('does not use the non-word Ginja', () => {
    for (const subject of ['numeracy', 'literacy']) {
      for (const grade of [1, 2, 3, 4, 5]) {
        for (const question of poolFor(subject, grade)) {
          expect(question.text).not.toContain('Ginja');
          expect(question.options.join(' ')).not.toContain('Ginja');
        }
      }
    }
  });

  it('keeps counting by 2s, with four different choices and one next term', () => {
    const question = poolNumGrade2().find((item) => item.text === 'Find the next number: 2, 4, 6, 8, ?');
    expect(question.correct).toBe('10');
    expect(sorted(question.options)).toEqual(sorted(['10', '9', '12', '11']));

    const steps = new Set();
    for (const item of poolNumGrade2()) {
      const terms = item.text.match(/\d+/g).map(Number);
      const step = terms[1] - terms[0];
      steps.add(step);
      const answer = terms[3] + step;
      const fourth = step === 2 ? answer + 1 : answer + 2;
      expect(item.correct).toBe(String(answer));
      expect(sorted(item.options)).toEqual(sorted([answer, answer - 1, answer + step, fourth]));
      expect(item.options.filter((option) => Number(option) === answer)).toHaveLength(1);
    }
    expect([...steps].sort()).toEqual([2, 3, 4]);
  });

  it('asks each operator, and never an equation that two operators solve', () => {
    const pools = poolsNumGrade3();
    const operators = ['+', '-', 'x', '÷'];
    for (const op of operators) expect(pools[op].length).toBeGreaterThan(0);

    for (const op of operators) {
      for (const question of pools[op]) {
        const match = question.text.match(/Make this true: (\d+) \[ \? \] (\d+) = (\d+)/);
        const a = Number(match[1]);
        const b = Number(match[2]);
        const result = Number(match[3]);
        const works = operators.filter((candidate) => applyOperator(candidate, a, b) === result);
        expect(works, question.text).toEqual([op]);
        expect(question.correct).toBe(op);
        expect(question.text).not.toBe('Make this true: 2 [ ? ] 2 = 4');
      }
    }
  });

  it('drops PEMDAS triples whose designed choices collide, including 2 + 2 x 2', () => {
    const banned = ['2 + 2 x 2', '2 + 4 x 3', '3 + 3 x 3'];
    expect(poolNumGrade5().length).toBeGreaterThanOrEqual(6);
    for (const question of poolNumGrade5()) {
      for (const snippet of banned) expect(question.text).not.toContain(snippet);
      const match = question.text.match(/(\d+) \+ (\d+) x (\d+)/);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const c = Number(match[3]);
      const answer = a + b * c;
      const leftToRight = (a + b) * c;
      const intended = [answer, leftToRight, answer + c, leftToRight - b];
      expect(new Set(intended).size).toBe(4);
      expect(intended.filter((value) => value === answer)).toHaveLength(1);
      expect(question.correct).toBe(String(answer));
      expect(sorted(question.options)).toEqual(sorted(intended));
      expect(leftToRight).not.toBe(answer);
    }
  });
});

describe('live rolls', () => {
  it('deals grade 3 operators about equally often across 400 questions', () => {
    const counts = { '+': 0, '-': 0, 'x': 0, '÷': 0 };
    for (let roll = 0; roll < 400; roll += 1) {
      const question = generateNumGrade3();
      counts[question.correct] += 1;
      const match = question.text.match(/Make this true: (\d+) \[ \? \] (\d+) = (\d+)/);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const result = Number(match[3]);
      const works = ['+', '-', 'x', '÷'].filter((op) => applyOperator(op, a, b) === result);
      expect(works).toEqual([question.correct]);
      assertPlayable(question);
    }
    for (const op of ['+', '-', 'x', '÷']) {
      expect(counts[op], op).toBeGreaterThan(60);
    }
  });

  it('keeps grade 2 and grade 5 fair across 200 rolls each', () => {
    const steps = new Set();
    for (let roll = 0; roll < 200; roll += 1) {
      const question = generateNumGrade2();
      assertPlayable(question);
      const terms = question.text.match(/\d+/g).map(Number);
      const step = terms[1] - terms[0];
      steps.add(step);
      const answer = terms[3] + step;
      expect(question.correct).toBe(String(answer));
      expect(question.options.filter((option) => Number(option) === answer)).toHaveLength(1);
    }
    expect(steps.has(2)).toBe(true);

    for (let roll = 0; roll < 200; roll += 1) {
      const question = generateNumGrade5();
      assertPlayable(question);
      const match = question.text.match(/(\d+) \+ (\d+) x (\d+)/);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const c = Number(match[3]);
      const answer = a + b * c;
      const leftToRight = (a + b) * c;
      expect(question.correct).toBe(String(answer));
      expect(leftToRight).not.toBe(answer);
      expect(question.options.filter((option) => Number(option) === answer)).toHaveLength(1);
      expect(question.options.map(Number).includes(leftToRight)).toBe(true);
    }
  });
});

describe('shuffle', () => {
  it('returns every entry once and does not edit the input', () => {
    const original = ['A', 'B', 'C', 'D'];
    const result = shuffle(original);
    expect(original).toEqual(['A', 'B', 'C', 'D']);
    expect([...result].sort()).toEqual(['A', 'B', 'C', 'D']);
  });

  it('visits each of the 24 orders about equally often', () => {
    const counts = new Map();
    const trials = 24000;
    for (let trial = 0; trial < trials; trial += 1) {
      const order = shuffle(['A', 'B', 'C', 'D']).join('');
      counts.set(order, (counts.get(order) ?? 0) + 1);
    }
    expect(counts.size).toBe(24);
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(700);
      expect(count).toBeLessThan(1300);
    }
  });
});

describe('a round of play', () => {
  it('does not repeat a question within the last 5, even when every roll is the same', () => {
    const dom = loadGame();
    const harness = dom.window.__futureMindsTest;
    const original = Math.random;
    Math.random = () => 0;
    try {
      for (const subject of ['numeracy', 'literacy']) {
        for (const grade of [1, 2, 3, 4, 5]) {
          harness.setState({
            subject,
            grade,
            recentTexts: [],
            recentSubject: null,
            recentGrade: null,
          });
          const texts = [];
          for (let turn = 0; turn < 12; turn += 1) {
            harness.generateQuestion();
            const text = harness.getState().currentQuestion.text;
            expect(texts.slice(-5), `${subject} grade ${grade} turn ${turn}`).not.toContain(text);
            texts.push(text);
          }
          if (subject === 'literacy') {
            expect(texts[6], `literacy grade ${grade}`).toBe(texts[0]);
            expect(new Set(texts.slice(0, 6)).size).toBe(6);
          }
        }
      }
    } finally {
      Math.random = original;
    }
  });

  it('scores a correct answer from the streak before it grows, and celebrates every third', () => {
    const state = { score: 0, streak: 0, currentQuestion: { correct: 'A' } };
    expect(applyAnswer(state, 'A')).toMatchObject({ correct: true, delay: 1000, celebrate: false });
    expect(state).toMatchObject({ score: 10, streak: 1 });
    applyAnswer(state, 'A');
    const third = applyAnswer(state, 'A');
    expect(third.celebrate).toBe(true);
    expect(state).toMatchObject({ score: 36, streak: 3 });
    const miss = applyAnswer(state, 'B');
    expect(miss).toMatchObject({ correct: false, delay: 2000, celebrate: false });
    expect(state).toMatchObject({ score: 36, streak: 0 });
  });
});

describe('page entry', () => {
  it('loads the game as native modules and no longer points at app.js', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('<script type="module" src="js/main.js"></script>');
    expect(html).not.toContain('app.js');
    expect(fs.existsSync(path.join(process.cwd(), 'app.js'))).toBe(false);
  });
});
