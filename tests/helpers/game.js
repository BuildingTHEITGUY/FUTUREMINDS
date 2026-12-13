import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { createGame } from '../../js/game.js';
import { GENERATORS, generators } from '../../js/questions/index.js';

export { GENERATORS };

// The page kids load is index.html + js/main.js (native modules, no build).
// Unit tests render that document and call the same generator functions,
// with Math.random pinned so every die roll is reproducible.
export function loadGame(storage) {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const dom = new JSDOM(html, { url: 'http://127.0.0.1/', runScripts: 'outside-only' });
  const game = createGame(dom.window.document, storage);
  for (const name of GENERATORS) {
    if (typeof generators[name] !== 'function') {
      throw new Error(`Missing generator ${name}`);
    }
    dom.window[name] = generators[name];
  }
  dom.window.currentState = game.state;
  dom.window.showMeme = game.showMeme;
  dom.window.__futureMindsTest = {
    getState: () => game.state,
    setState: (partial) => Object.assign(game.state, partial),
    generateQuestion: game.generateQuestion,
    displayQuestion: game.displayQuestion,
  };
  return dom;
}

// Values in `sequence` are the generator's dice, in order. Anything after
// that (Fisher-Yates, a rejected grade 5 roll) is 0.5, so two calls with
// the same sequence return the same question. 0.5 is also a real roll:
// it lands on a fair PEMDAS triple, so a rejected roll always finishes.
function installRandom(sequence) {
  const original = Math.random;
  let index = 0;
  Math.random = () => {
    if (index < sequence.length) {
      const value = sequence[index];
      index += 1;
      return value;
    }
    return 0.5;
  };
  return () => {
    Math.random = original;
  };
}

export function withRandom(dom, sequence, run) {
  const restore = installRandom(sequence);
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
  return withRandom(dom, sequence, () => JSON.parse(JSON.stringify(dom.window[name]())));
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
      shownOptions: [...document.querySelectorAll('#options-container button')].map((button) => button.dataset.choice),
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
