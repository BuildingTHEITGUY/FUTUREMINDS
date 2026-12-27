import { describe, expect, it } from 'vitest';
import { renderQuestionVisual, VISUAL_TYPES } from '../../js/question-visuals.js';
import { strandMathsPools } from '../../js/questions/strand-maths.js';
import { present } from '../../js/question.js';
import { poolForSkill, skillById } from '../../js/skills.js';

const SAMPLES = {
  clock: { type: 'clock', hour: 3, minute: 0 },
  coins: { type: 'coins', items: [{ value: 1, kind: 'coin', count: 3 }, { value: 5, kind: 'note' }] },
  shape: { type: 'shape', kind: 'triangle', labels: true },
  angle: { type: 'angle', degrees: 120 },
  measure: { type: 'measure', ruler: true, length: 8, unit: 'cm' },
  perimeter: { type: 'perimeter', shape: 'rectangle', width: 5, height: 3, unit: 'cm' },
  area: { type: 'area', shape: 'rectangle', width: 5, height: 3, unit: 'cm', grid: true },
  grid: { type: 'grid', max: 6, points: [{ x: 3, y: 2, label: 'P' }] },
  chart: { type: 'chart', kind: 'bar', categories: [{ label: 'Mon', value: 6 }, { label: 'Tue', value: 9 }] },
};

function assertSvg(svg) {
  expect(svg.startsWith('<svg')).toBe(true);
  expect(svg).toContain('role="img"');
  expect(svg).toMatch(/aria-label="[^"]+"/);
  expect(svg).toContain('viewBox=');
  expect(svg).not.toMatch(/<image\b/i);
  expect(svg).not.toMatch(/\b(?:href|src|xlink:href)=["']https?:/i);
}

describe('question visual renderer', () => {
  it('lists every supported visual type', () => {
    expect(VISUAL_TYPES).toEqual(expect.arrayContaining(['clock', 'coins', 'shape', 'angle', 'measure', 'perimeter', 'area', 'grid', 'chart']));
  });

  for (const [type, spec] of Object.entries(SAMPLES)) {
    it(`renders a ${type} diagram with role img and a non-empty aria-label`, () => {
      const svg = renderQuestionVisual(spec);
      assertSvg(svg);
    });
  }

  it('keeps angle type names out of a generated aria-label', () => {
    const svg = renderQuestionVisual({ type: 'angle', degrees: 120 });
    expect(svg.toLowerCase()).not.toContain('obtuse');
    expect(svg.toLowerCase()).not.toContain('acute');
  });
});

describe('strand maths pools', () => {
  it('gives every strand pool at least 10 questions', () => {
    const ids = Object.keys(strandMathsPools);
    expect(ids.length).toBe(31);
    for (const id of ids) {
      expect(strandMathsPools[id].length, id).toBeGreaterThanOrEqual(10);
    }
  });

  it('renders every visual spec in the catalog without throwing', () => {
    let visuals = 0;
    for (const [id, pool] of Object.entries(strandMathsPools)) {
      for (const item of pool) {
        if (!item.visual) continue;
        visuals += 1;
        const svg = renderQuestionVisual(item.visual);
        assertSvg(svg);
        expect(item.visual.ariaLabel || svg, `${id}: ${item.text}`).toBeTruthy();
      }
    }
    expect(visuals).toBeGreaterThan(100);
  });

  it('keeps visuals on prepared multiple-choice and typed questions', () => {
    const clock = poolForSkill(skillById('num-y1-clock')).find((item) => item.visual?.type === 'clock');
    expect(clock).toBeTruthy();
    expect(present(clock).visual.type).toBe('clock');

    const typed = poolForSkill(skillById('num-y5-coords')).find((item) => item.type === 'typed' && item.visual);
    expect(typed).toBeTruthy();
    expect(present(typed).visual.type).toBe('grid');
  });
});
