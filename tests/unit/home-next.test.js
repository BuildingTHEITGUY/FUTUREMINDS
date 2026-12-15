import { describe, expect, it } from 'vitest';
import { landSnapshot, nextPracticeSkill, playerHasHistory } from '../../js/home-next.js';

const catalog = [
  { id: 'a', subject: 'numeracy', strand: 'number', year: 1, name: 'Take away', prerequisites: [] },
  { id: 'b', subject: 'numeracy', strand: 'number', year: 2, name: 'Count in steps', prerequisites: ['a'] },
  { id: 'c', subject: 'literacy', strand: 'word', year: 1, name: 'Naming words', prerequisites: [] },
];

const today = '2026-04-10';

function mastered(dueOn) {
  return {
    credits: [
      { session: 's1', day: '2026-01-01' },
      { session: 's2', day: '2026-01-02' },
      { session: 's3', day: '2026-01-03' },
    ],
    masteredOn: '2026-01-03',
    intervalDays: 1,
    dueOn,
  };
}

function progress(skills, years = {}) {
  return { version: 1, bagMigrated: true, placementYears: years, skills };
}

describe('home next step', () => {
  it('treats an empty device as a first visit', () => {
    const blank = progress({});
    expect(playerHasHistory(blank, { subjects: {} }, { completed: {} })).toBe(false);
    expect(nextPracticeSkill({ skills: catalog, progress: blank, today, placement: { subjects: {} } })).toBeNull();
  });

  it('continues a due review before a good next step', () => {
    const saved = progress({ a: mastered(today) }, { numeracy: 2 });
    const placement = { subjects: { numeracy: { placedYear: 2, takenOn: '2026-04-01' } } };
    expect(playerHasHistory(saved, placement, {})).toBe(true);
    expect(nextPracticeSkill({ skills: catalog, progress: saved, today, placement })).toEqual({
      skill: catalog[0],
      reason: 'review',
    });
  });

  it('uses the warm-up good next step when nothing is due', () => {
    const saved = progress({ a: mastered('2026-04-20') }, { numeracy: 2 });
    const placement = { subjects: { numeracy: { placedYear: 2, takenOn: '2026-04-01' } } };
    expect(nextPracticeSkill({ skills: catalog, progress: saved, today, placement })).toEqual({
      skill: catalog[1],
      reason: 'next',
    });
  });

  it('counts grown skills and a review-ready land', () => {
    const saved = progress({ a: mastered(today), c: mastered('2026-05-01') });
    expect(landSnapshot('numeracy', saved, today, catalog)).toEqual({
      mastered: 1,
      total: 2,
      percent: 50,
      reviewReady: true,
    });
    expect(landSnapshot('literacy', saved, today, catalog).reviewReady).toBe(false);
  });
});
