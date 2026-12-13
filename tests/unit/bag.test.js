import { describe, expect, it } from 'vitest';
import { BAG_KEY, createBag, memoryStorage } from '../../js/bag.js';

function poolOf(count) {
  return Array.from({ length: count }, (_, index) => ({
    text: `Question ${index}`,
    correct: 'A',
    hint: 'A hint that does not name it.',
    explanation: 'A is the answer.',
  }));
}

describe('shuffle bag', () => {
  it('serves every stem once, then starts again without repeating the last stem', () => {
    const bag = createBag(memoryStorage());
    const pool = poolOf(8);
    const seen = [];
    for (let turn = 0; turn < pool.length; turn += 1) {
      seen.push(bag.next('literacy', 1, pool).text);
    }
    expect(new Set(seen).size).toBe(pool.length);
    const extra = bag.next('literacy', 1, pool).text;
    expect(pool.map((item) => item.text)).toContain(extra);
    expect(extra).not.toBe(seen[seen.length - 1]);
  });

  it('keeps its place in storage for the next session', () => {
    const storage = memoryStorage();
    const pool = poolOf(6);
    const first = createBag(storage);
    const seen = [first.next('numeracy', 2, pool).text, first.next('numeracy', 2, pool).text];
    const second = createBag(storage);
    const next = second.next('numeracy', 2, pool).text;
    expect(seen).not.toContain(next);
    expect(pool.map((item) => item.text)).toContain(next);
  });

  it('keeps a separate bag for each subject and grade', () => {
    const bag = createBag(memoryStorage());
    const pool = poolOf(4);
    const literacy = [];
    for (let turn = 0; turn < pool.length; turn += 1) literacy.push(bag.next('literacy', 1, pool).text);
    const numeracy = [];
    for (let turn = 0; turn < pool.length; turn += 1) numeracy.push(bag.next('numeracy', 1, pool).text);
    expect(new Set(literacy).size).toBe(pool.length);
    expect(new Set(numeracy).size).toBe(pool.length);
  });

  it('reshuffles when the saved stems no longer match the pool', () => {
    const storage = memoryStorage();
    const bag = createBag(storage);
    const original = poolOf(3);
    bag.next('literacy', 5, original);
    const changed = [{ text: 'Only the new question' }, { text: 'And another' }];
    const next = bag.next('literacy', 5, changed);
    expect(changed.map((item) => item.text)).toContain(next.text);
  });

  it('ignores stored data that is not a bag', () => {
    const storage = memoryStorage();
    storage.setItem(BAG_KEY, '{');
    const bag = createBag(storage);
    const pool = poolOf(3);
    expect(pool.map((item) => item.text)).toContain(bag.next('literacy', 1, pool).text);
  });
});
