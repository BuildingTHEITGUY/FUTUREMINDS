import { beforeAll, describe, expect, it } from 'vitest';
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

  it('sends an unknown grade back to that subject\'s grade 1 generator', () => {
    for (const subject of ['numeracy', 'literacy']) {
      const grade1 = showQuestion(dom, subject, 1);
      const unknown = showQuestion(dom, subject, 99);
      expect(unknown.question).toEqual(grade1.question);
    }
  });
});

describe('numeracy grade 1', () => {
  it('answers how many burgers are left, for all 40 rolls', () => {
    for (const sequence of combinations([4, 5, 2])) {
      const question = generate(dom, 'generateNumGrade1', sequence);
      const match = question.text.match(/^(\w+) has (\d+) burgers\. He gives you (\d+)\. How many are left\?$/);
      expect(match, question.text).not.toBeNull();
      const start = Number(match[2]);
      const given = Number(match[3]);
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
  it('counts the remaining hand signs, for all 12 rolls', () => {
    for (const sequence of combinations([3, 4])) {
      const question = generate(dom, 'generateNumGrade4', sequence);
      const match = question.text.match(
        /^Naruto needs (\d+) shadow clones\. He has (\d+)\. Each hand sign makes (\d+)\. How many more hand signs\?$/,
      );
      expect(match, question.text).not.toBeNull();
      const total = Number(match[1]);
      const alreadyHas = Number(match[2]);
      const perSign = Number(match[3]);
      expect(alreadyHas).toBeGreaterThanOrEqual(2);
      expect(alreadyHas).toBeLessThanOrEqual(4);
      expect(perSign).toBe(2);
      const answer = (total - alreadyHas) / perSign;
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
      const match = question.text.match(/^Defeat the boss using PEMDAS: (\d+) \+ (\d+) x (\d+) = \?$/);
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

describe('literacy', () => {
  // Questions shipped today. A content change, including the future character
  // cast, should update this list on purpose.
  const banks = {
    generateLitGrade1: [
      {
        text: 'Find the missing letter for: C_T (Meow)',
        answer: 'A',
        options: ['A', 'E', 'O', 'I'],
      },
      {
        text: 'Find the missing letter for: D_G (Bark)',
        answer: 'O',
        options: ['O', 'A', 'E', 'U'],
      },
      {
        text: 'Find the missing letter for: S_N (Bright)',
        answer: 'U',
        options: ['U', 'A', 'I', 'E'],
      },
      {
        text: 'Find the missing letter for: B_G (Huge)',
        answer: 'I',
        options: ['I', 'A', 'E', 'U'],
      },
      {
        text: 'Find the missing letter for: H_T (Warm)',
        answer: 'O',
        options: ['O', 'A', 'E', 'I'],
      },
      {
        text: 'Find the missing letter for: P_G (Oink)',
        answer: 'I',
        options: ['I', 'A', 'E', 'U'],
      },
    ],
    generateLitGrade2: [
      {
        text: "Which word rhymes with 'STAR'?",
        answer: 'Car',
        options: ['Car', 'Sun', 'Sky', 'Moon'],
      },
      {
        text: "Which word rhymes with 'COOK'?",
        answer: 'Book',
        options: ['Book', 'Food', 'Chef', 'Pan'],
      },
      {
        text: "Which is the opposite of 'FAST'?",
        answer: 'Slow',
        options: ['Slow', 'Quick', 'Speed', 'Run'],
      },
      {
        text: "Which word rhymes with 'BLUE'?",
        answer: 'Shoe',
        options: ['Shoe', 'Red', 'Green', 'Color'],
      },
      {
        text: "Which word rhymes with 'CAKE'?",
        answer: 'Snake',
        options: ['Snake', 'Bread', 'Pie', 'Cookie'],
      },
      {
        text: "Which is the opposite of 'HOT'?",
        answer: 'Cold',
        options: ['Cold', 'Warm', 'Boiling', 'Fire'],
      },
    ],
    generateLitGrade3: [
      {
        text: 'Hot is to Cold as Up is to...?',
        answer: 'Down',
        options: ['Down', 'Sky', 'High', 'Fly'],
      },
      {
        text: 'Naruto is to Ninja as MrBeast is to...?',
        answer: 'YouTuber',
        options: ['YouTuber', 'Teacher', 'Chef', 'Gamer'],
      },
      {
        text: 'Eye is to See as Ear is to...?',
        answer: 'Hear',
        options: ['Hear', 'Smell', 'Sound', 'Loud'],
      },
      {
        text: 'Day is to Night as Light is to...?',
        answer: 'Dark',
        options: ['Dark', 'Bright', 'Sun', 'Lamp'],
      },
      {
        text: 'Fish is to Swim as Bird is to...?',
        answer: 'Fly',
        options: ['Fly', 'Sky', 'Nest', 'Wing'],
      },
      {
        text: 'Puppy is to Dog as Kitten is to...?',
        answer: 'Cat',
        options: ['Cat', 'Mouse', 'Fish', 'Milk'],
      },
    ],
    generateLitGrade4: [
      {
        text: "If IShowSpeed says a game is 'HILARIOUS', the game is...?",
        answer: 'Very Funny',
        options: ['Very Funny', 'Scary', 'Boring', 'Difficult'],
      },
      {
        text: "Identify the VERB: 'Goku flies incredibly fast.'",
        answer: 'flies',
        options: ['flies', 'Goku', 'incredibly', 'fast'],
      },
      {
        text: "What does 'EXHAUSTED' mean?",
        answer: 'Very Tired',
        options: ['Very Tired', 'Angry', 'Happy', 'Hungry'],
      },
      {
        text: "Identify the VERB: 'Sakura studies every night.'",
        answer: 'studies',
        options: ['studies', 'Sakura', 'every', 'night'],
      },
      {
        text: "What does 'ENORMOUS' mean?",
        answer: 'Very Big',
        options: ['Very Big', 'Tiny', 'Angry', 'Fast'],
      },
      {
        text: "If someone is 'BRAVE', they are...?",
        answer: 'Not Afraid',
        options: ['Not Afraid', 'Sleepy', 'Hungry', 'Lost'],
      },
    ],
    generateLitGrade5: [
      {
        text: "Read: 'The team was losing by 20 points, but their captain refused to give up. He rallied them with an epic speech.' What is the captain's main trait?",
        answer: 'Determined',
        options: ['Determined', 'Lazy', 'Scared', 'Angry'],
      },
      {
        text: "Read: 'Despite the pouring rain, she smiled, knowing her plants would thrive.' What can we infer?",
        answer: 'She likes gardening',
        options: ['She likes gardening', 'She hates rain', 'She is cold', 'She wants to go inside'],
      },
      {
        text: 'Choose the correct spelling:',
        answer: 'Definitely',
        options: ['Definitely', 'Definatly', 'Definately', 'Definitly'],
      },
      {
        text: "Choose the correct spelling of the word that means 'for a reason':",
        answer: 'Because',
        options: ['Because', 'Becuase', 'Becouse', 'Beacuse'],
      },
      {
        text: "Read: 'He practiced his kicks every morning before school, even when it was cold.' What is his main trait?",
        answer: 'Dedicated',
        options: ['Dedicated', 'Lazy', 'Careless', 'Bored'],
      },
      {
        text: "Read: 'The map was torn, so she checked the sun and kept walking until the river appeared.' What can we infer?",
        answer: 'She found her way',
        options: ['She found her way', 'She is lost forever', 'She hates walking', 'She cannot read'],
      },
    ],
  };

  for (const [name, items] of Object.entries(banks)) {
    it(`${name} returns each shipped prompt with its keyed answer`, () => {
      const seen = [];
      items.forEach((item, index) => {
        const question = generate(dom, name, [(index + 0.5) / items.length]);
        expect(question.text).toBe(item.text);
        expect(question.correct).toBe(item.answer);
        expect(sorted(question.options)).toEqual(sorted(item.options));
        expect(item.options.filter((option) => option === item.answer)).toHaveLength(1);
        expectPlayable(question);
        seen.push(question.text);
      });
      expect(new Set(seen).size).toBe(items.length);
    });
  }
});
