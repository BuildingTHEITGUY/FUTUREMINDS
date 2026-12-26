import { describe, expect, it } from 'vitest';
import { buildScaffold } from '../../js/scaffold.js';
import { handsOnSkills } from '../../js/questions/hands-on/catalog.js';
import { graphProblems, poolForSkill, skills, STRANDS } from '../../js/skills.js';

const ORIGINAL_IDS = [
  'num-y1-take-away', 'num-y2-steps', 'num-y3-signs', 'num-y4-share', 'num-y5-order',
  'num-y6-fraction-of', 'num-y6-equivalent', 'num-y6-decimals', 'num-y6-percent', 'num-y6-ratio',
  'num-y6-negative', 'num-y6-algebra', 'num-y7-add-fractions', 'num-y7-percent-change',
  'num-y7-brackets', 'num-y7-across-zero', 'num-y8-multiply-fractions', 'num-y8-simplify-ratio',
  'num-y8-equations', 'num-y8-percent-share',
  'lit-y1-noun', 'lit-y1-verb', 'lit-y1-sentence', 'lit-y1-un', 'lit-y1-plural-s', 'lit-y1-plural-es',
  'lit-y1-plural-irregular', 'lit-y1-capital-i', 'lit-y1-question', 'lit-y1-exclamation', 'lit-y1-and',
  'lit-y2-adjective', 'lit-y2-adverb', 'lit-y2-superlative', 'lit-y2-past', 'lit-y2-present',
  'lit-y2-sentence-type', 'lit-y2-comma-list', 'lit-y2-contraction', 'lit-y2-possession',
  'lit-y2-conjunction', 'lit-y2-agreement', 'lit-y2-suffix', 'lit-y2-antonym', 'lit-y2-synonym',
  'lit-y3-article', 'lit-y3-prefix', 'lit-y3-preposition', 'lit-y3-conjunction', 'lit-y3-perfect',
  'lit-y3-speech', 'lit-y3-family', 'lit-y3-adverb',
  'lit-y4-possessive', 'lit-y4-possessive-plural', 'lit-y4-determiner', 'lit-y4-pronoun',
  'lit-y4-fronted', 'lit-y4-noun-phrase', 'lit-y4-speech', 'lit-y4-standard', 'lit-y4-cohesion',
  'lit-y5-modal', 'lit-y5-relative', 'lit-y5-parenthesis', 'lit-y5-comma', 'lit-y5-prefix',
  'lit-y5-suffix', 'lit-y5-synonym', 'lit-y5-antonym', 'lit-y5-agreement',
  'lit-y6-passive', 'lit-y6-colon', 'lit-y7-semicolon', 'lit-y7-hyphen', 'lit-y8-subjunctive',
];

describe('catalog integrity', () => {
  it('keeps every original skill id and adds the new strands', () => {
    const ids = new Set(skills.map((skill) => skill.id));
    for (const id of ORIGINAL_IDS) expect(ids.has(id), id).toBe(true);
    for (const skill of handsOnSkills) expect(ids.has(skill.id), skill.id).toBe(true);
    expect(STRANDS.numeracy.map(([id]) => id)).toEqual(expect.arrayContaining(['geometry', 'measure', 'money', 'data']));
    expect(graphProblems()).toEqual([]);
  });

  it('gives Years 5 to 8 a fuller set of skills, questions, examples and distinct hints', () => {
    for (const year of [6, 7, 8]) {
      const english = skills.filter((skill) => skill.subject === 'literacy' && skill.year === year);
      expect(english.length, `english ${year}`).toBeGreaterThanOrEqual(6);
    }
    expect(skills.filter((skill) => skill.subject === 'literacy' && skill.strand === 'text').length).toBeGreaterThan(1);
    expect(skills.filter((skill) => skill.subject === 'numeracy' && skill.year === 5).length).toBeGreaterThanOrEqual(6);

    for (const skill of skills) {
      const pool = poolForSkill(skill);
      expect(pool.length, skill.id).toBeGreaterThan(0);
      expect(skill.year).toBeGreaterThanOrEqual(1);
      expect(skill.year).toBeLessThanOrEqual(8);
      const hints = new Set(pool.map((item) => item.hint));
      if (pool.length > 1) expect(hints.size, skill.id).toBeGreaterThan(1);
      for (const item of pool) {
        expect(item.text, skill.id).toBeTruthy();
        expect(item.hint, item.text).toBeTruthy();
        expect(item.explanation, item.text).toBeTruthy();
        const scaffold = buildScaffold(item);
        expect(scaffold.steps.length, item.text).toBeGreaterThanOrEqual(2);
        expect(scaffold.ladder).toHaveLength(3);
        if (item.type === 'typed') {
          expect(skill.year, skill.id).toBeGreaterThanOrEqual(5);
          expect(item.correct).toBeTruthy();
        }
      }
    }
  });

  it('uses typed answers in older-year maths and English, and keeps placement on multiple choice', () => {
    const older = skills.filter((skill) => skill.year >= 5);
    const typedSkills = older.filter((skill) => poolForSkill(skill).some((item) => item.type === 'typed'));
    expect(typedSkills.some((skill) => skill.subject === 'numeracy')).toBe(true);
    expect(typedSkills.some((skill) => skill.subject === 'literacy')).toBe(true);
    for (const skill of skills) {
      const placement = poolForSkill(skill).filter((item) => !item.type || item.type === 'multiple-choice');
      expect(placement.length, skill.id).toBeGreaterThan(0);
    }
  });
});
