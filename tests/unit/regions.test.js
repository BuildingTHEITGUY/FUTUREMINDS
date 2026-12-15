import { describe, expect, it } from 'vitest';
import { emptyProgress } from '../../js/mastery.js';
import {
  buildRegions,
  cellFor,
  homeRegion,
  isRecommended,
  neighborRegion,
  regionPaths,
  regionState,
} from '../../js/regions.js';
import { skills } from '../../js/skills.js';

function mastered(dueOn, intervalDays = 1) {
  return {
    credits: [
      { session: 's1', day: '2026-01-01' },
      { session: 's2', day: '2026-01-02' },
      { session: 's3', day: '2026-01-03' },
    ],
    masteredOn: '2026-01-03',
    intervalDays,
    dueOn,
  };
}

describe('region grouping', () => {
  const regions = buildRegions();

  it('puts every skill in exactly one place, grouped by strand and year', () => {
    const ids = regions.flatMap((region) => region.skillIds);
    expect(new Set(ids).size).toBe(skills.length);
    expect(ids).toHaveLength(skills.length);
    for (const region of regions) {
      expect(region.skillIds.length).toBeGreaterThan(0);
      expect(region.id).toBe(`${region.subject}-${region.strand}-y${region.year}`);
      for (const id of region.skillIds) {
        const skill = skills.find((item) => item.id === id);
        expect(skill.subject).toBe(region.subject);
        expect(skill.strand).toBe(region.strand);
        expect(skill.year).toBe(region.year);
      }
    }
    expect(regions.some((region) => region.subject === 'numeracy' && region.year === 6 && region.strand === 'fractions')).toBe(true);
    expect(regions.some((region) => region.subject === 'literacy' && region.year === 1 && region.strand === 'word')).toBe(true);
  });

  it('draws a path between places when a skill rests on an earlier place', () => {
    const paths = regionPaths(regions);
    expect(paths.length).toBeGreaterThan(10);
    const ids = new Set(regions.map((region) => region.id));
    for (const path of paths) {
      expect(path.from).not.toBe(path.to);
      expect(ids.has(path.from)).toBe(true);
      expect(ids.has(path.to)).toBe(true);
    }
  });

  it('keeps year 1 on the shore and year 8 on the peaks', () => {
    const shore = regions.find((region) => region.subject === 'numeracy' && region.year === 1);
    const peak = regions.find((region) => region.subject === 'numeracy' && region.year === 8);
    expect(cellFor(shore).row).toBeGreaterThan(cellFor(peak).row);
  });

  it('moves with the arrow keys and skips an empty year', () => {
    const number = regions.filter((region) => region.subject === 'numeracy' && region.strand === 'number');
    const year3 = number.find((region) => region.year === 3);
    expect(neighborRegion(regions, year3.id, 'ArrowUp')).toBe('numeracy-number-y6');
    expect(neighborRegion(regions, year3.id, 'ArrowDown')).toBe('numeracy-number-y2');
  });
});

describe('region state', () => {
  const catalog = [
    { id: 'a', subject: 'numeracy', strand: 'number', year: 1, prerequisites: [] },
    { id: 'b', subject: 'numeracy', strand: 'number', year: 1, prerequisites: ['a'] },
  ];
  const region = { id: 'numeracy-number-y1', subject: 'numeracy', strand: 'number', year: 1, skillIds: ['a', 'b'] };

  it('starts as not started, then learning, mastered, or review due', () => {
    const progress = emptyProgress();
    expect(regionState(region, progress, '2026-04-01', catalog)).toBe('not-started');
    progress.skills.a = { credits: [{ session: 's1', day: '2026-04-01' }], masteredOn: null, intervalDays: 1, dueOn: null };
    expect(regionState(region, progress, '2026-04-01', catalog)).toBe('learning');
    progress.skills.a = mastered('2026-04-20');
    progress.skills.b = mastered('2026-04-20');
    expect(regionState(region, progress, '2026-04-10', catalog)).toBe('mastered');
    progress.skills.b = mastered('2026-04-01');
    expect(regionState(region, progress, '2026-04-10', catalog)).toBe('review-due');
  });

  it('marks a place when it holds a good next step', () => {
    expect(isRecommended(region, ['b'])).toBe(true);
    expect(isRecommended(region, ['other'])).toBe(false);
    const home = homeRegion([region], 'numeracy', emptyProgress(), '2026-04-01', ['b'], catalog);
    expect(home.id).toBe(region.id);
  });
});
