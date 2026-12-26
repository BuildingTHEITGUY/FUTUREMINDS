import { describe, expect, it } from 'vitest';
import {
  collapseTyped,
  parseTypedNumber,
  prepareTyped,
  typedAnswerMatches,
  typedInputMode,
  typedProblem,
} from '../../js/typed-answer.js';

const numberQuestion = {
  type: 'typed',
  text: 'What is 600 + 600?',
  correct: '1200',
  accept: ['1,200'],
  input: 'numeric',
  hint: 'Add the hundreds, then write the total.',
  explanation: '600 + 600 is 1200.',
};

const decimalQuestion = {
  type: 'typed',
  text: 'Write one half as a decimal.',
  correct: '0.5',
  accept: ['.5'],
  input: 'decimal',
  hint: 'A half is five tenths.',
  explanation: 'One half is 0.5.',
};

const wordQuestion = {
  type: 'typed',
  text: 'Type the formal verb: If I ____ you, I would ask.',
  correct: 'were',
  accept: ['Were'],
  input: 'text',
  hint: 'This wish is not real, so formal English uses a special form.',
  explanation: 'Were completes the formal wish.',
};

describe('typed answer matching', () => {
  it('trims and collapses spaces', () => {
    expect(collapseTyped('  12   00  ')).toBe('12 00');
    expect(typedAnswerMatches('  were  ', wordQuestion)).toBe(true);
    expect(typedAnswerMatches('If   I', { ...wordQuestion, correct: 'If I', accept: [] })).toBe(true);
  });

  it('matches numbers with commas, decimals, and optional leading zeros', () => {
    expect(typedAnswerMatches('1200', numberQuestion)).toBe(true);
    expect(typedAnswerMatches('1,200', numberQuestion)).toBe(true);
    expect(typedAnswerMatches(' 1,200 ', numberQuestion)).toBe(true);
    expect(typedAnswerMatches('0.5', decimalQuestion)).toBe(true);
    expect(typedAnswerMatches('.5', decimalQuestion)).toBe(true);
    expect(typedAnswerMatches('0.50', decimalQuestion)).toBe(true);
    expect(parseTypedNumber('.5')).toBe(0.5);
    expect(parseTypedNumber('1,200')).toBe(1200);
  });

  it('matches words without caring about case', () => {
    expect(typedAnswerMatches('WERE', wordQuestion)).toBe(true);
    expect(typedAnswerMatches('were', wordQuestion)).toBe(true);
  });

  it('accepts every value in the accept list and rejects wrong answers', () => {
    expect(typedAnswerMatches('1,200', numberQuestion)).toBe(true);
    expect(typedAnswerMatches('1201', numberQuestion)).toBe(false);
    expect(typedAnswerMatches('0.6', decimalQuestion)).toBe(false);
    expect(typedAnswerMatches('was', wordQuestion)).toBe(false);
    expect(typedAnswerMatches('', numberQuestion)).toBe(false);
    expect(typedAnswerMatches('   ', numberQuestion)).toBe(false);
  });

  it('prepares a typed question and names a bad spec', () => {
    const prepared = prepareTyped(numberQuestion);
    expect(prepared.type).toBe('typed');
    expect(prepared.input).toBe('numeric');
    expect(typedInputMode(wordQuestion)).toBe('text');
    expect(typedProblem({ type: 'typed', text: 'Hi', correct: '1' })).toMatch(/hint/);
    expect(() => prepareTyped({ type: 'typed', text: 'Hi' })).toThrow(/correct/);
  });
});
