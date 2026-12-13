import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

// app.js is a classic script with no exports. Load it in a DOM the same way
// index.html does, so the tests cover the file kids actually run. When the
// script is split into modules, retarget this loader; don't weaken the tests.
export const GENERATORS = [
  'generateNumGrade1',
  'generateNumGrade2',
  'generateNumGrade3',
  'generateNumGrade4',
  'generateNumGrade5',
  'generateLitGrade1',
  'generateLitGrade2',
  'generateLitGrade3',
  'generateLitGrade4',
  'generateLitGrade5',
];

export function loadGame() {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const dom = new JSDOM(html, { url: 'http://127.0.0.1/', runScripts: 'outside-only' });
  // Same script as app.js, plus a test-only handle. `currentState` is a
  // top-level `let`, so a second script cannot see it. The file on disk
  // is unchanged.
  dom.window.eval(`${source}
    window.__futureMindsTest = {
      getState: () => currentState,
      setState: (partial) => Object.assign(currentState, partial),
      generateQuestion,
      displayQuestion,
    };
  `);
  return dom;
}

// The generator rolls come from `sequence`. Any later Math.random calls are
// createQuestionObj backfilling a short option list, then shuffling. Five
// draws cover every backfill offset (answer-2 through answer+2). After that,
// 0.5 makes the shuffle comparator return 0 so sort leaves the list intact.
function installRandom(dom, sequence) {
  const math = dom.window.Math;
  const original = math.random;
  let index = 0;
  let extra = 0;
  const backfill = [0.05, 0.25, 0.45, 0.65, 0.85];
  math.random = () => {
    if (index < sequence.length) {
      const value = sequence[index];
      index += 1;
      return value;
    }
    if (extra < backfill.length) {
      const value = backfill[extra];
      extra += 1;
      return value;
    }
    return 0.5;
  };
  return () => {
    math.random = original;
  };
}

export function withRandom(dom, sequence, run) {
  const restore = installRandom(dom, sequence);
  try {
    return run();
  } finally {
    restore();
  }
}

export function generate(dom, name, sequence) {
  if (!GENERATORS.includes(name)) {
    throw new Error(`Unknown generator ${name}`);
  }
  return withRandom(dom, sequence, () => JSON.parse(dom.window.eval(`JSON.stringify(${name}())`)));
}

export function showQuestion(dom, subject, grade, sequence = []) {
  return withRandom(dom, sequence, () => {
    const harness = dom.window.__futureMindsTest;
    harness.setState({ subject, grade: Number(grade) });
    harness.generateQuestion();
    const question = JSON.parse(JSON.stringify(harness.getState().currentQuestion));
    const document = dom.window.document;
    return {
      question,
      // The game writes innerText. jsdom keeps that separate from textContent;
      // browsers expose both. Read the property the script assigns.
      shownText: document.getElementById('question-text').innerText,
      shownOptions: [...document.querySelectorAll('#options-container button')].map((button) => button.innerText),
    };
  });
}

// One random() sequence for every combination of the generator's dice.
// Value (i + 0.5) / faces lands in bucket i of Math.floor(random * faces).
export function* combinations(faces) {
  const index = faces.map(() => 0);
  while (true) {
    yield index.map((value, axis) => (value + 0.5) / faces[axis]);
    let axis = faces.length - 1;
    while (axis >= 0) {
      index[axis] += 1;
      if (index[axis] < faces[axis]) break;
      index[axis] = 0;
      axis -= 1;
    }
    if (axis < 0) return;
  }
}
