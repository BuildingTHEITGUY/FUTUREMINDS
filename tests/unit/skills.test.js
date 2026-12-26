import { describe, expect, it } from 'vitest';
import { violationsIn } from '../../js/ip-denylist.js';
import { upperEnglish } from '../../js/questions/english/upper.js';
import { countsByYearAndStrand, graphProblems, poolForSkill, skills } from '../../js/skills.js';

function gcd(a, b) {
  let left = Math.abs(a);
  let right = Math.abs(b);
  while (right) {
    const next = left % right;
    left = right;
    right = next;
  }
  return left || 1;
}

describe('skill graph', () => {
  it('has no cycles, no missing prerequisites, and a question for every skill', () => {
    expect(graphProblems()).toEqual([]);
  });

  it('covers both subjects in every year from 1 to 8', () => {
    for (const year of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const subject of ['numeracy', 'literacy']) {
        expect(skills.some((skill) => skill.year === year && skill.subject === subject), `${subject} ${year}`).toBe(true);
      }
    }
  });

  it('names the later maths and grammar starters', () => {
    const names = skills.map((skill) => skill.name.toLowerCase()).join(' | ');
    expect(names).toContain('fractions of an amount');
    expect(names).toContain('tenths and hundredths');
    expect(names).toContain('percentages of an amount');
    expect(names).toContain('simple ratio');
    expect(names).toContain('negative numbers');
    expect(names).toContain('find the value');
    expect(names).toContain('active and passive');
    expect(names).toContain('colons');
    expect(names).toContain('semicolons');
    expect(names).toContain('the subjunctive');
  });

  it('can be counted by year and strand', () => {
    const rows = countsByYearAndStrand();
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    expect(total).toBe(skills.length);
    expect(rows.some((row) => row.year === 6 && row.subject === 'numeracy' && row.strand === 'fractions')).toBe(true);
  });

  it('keeps borrowed names out of every skill question', () => {
    for (const skill of skills) {
      for (const item of poolForSkill(skill)) {
        const choices = Array.isArray(item.options) ? item.options.join(' ') : '';
        const blob = `${item.text} ${choices} ${item.hint} ${item.explanation}`;
        expect(violationsIn(blob), `${skill.id}: ${item.text}`).toEqual([]);
      }
    }
  });
});

describe('years 6 to 8 answers', () => {
  function check(skillId, assertItem) {
    const skill = skills.find((item) => item.id === skillId);
    const pool = poolForSkill(skill);
    expect(pool.length).toBeGreaterThanOrEqual(6);
    for (const item of pool) {
      expect(item.explanation.length).toBeGreaterThanOrEqual(20);
      if (item.type === 'typed') {
        expect(item.correct).toBeTruthy();
        expect(item.hint.length).toBeGreaterThan(8);
        continue;
      }
      expect(item.options).toHaveLength(4);
      expect(new Set(item.options).size).toBe(4);
      expect(item.options).toContain(item.correct);
      assertItem(item);
    }
  }

  it('computes the maths', () => {
    check('num-y6-fraction-of', (item) => {
      const match = item.text.match(/^What is (\d+)\/(\d+) of (\d+)\?$/);
      if (!match) return;
      expect(item.correct).toBe(String((Number(match[3]) / Number(match[2])) * Number(match[1])));
    });
    check('num-y6-equivalent', (item) => {
      const equal = item.text.match(/^Which fraction is equal to (\d+)\/(\d+) and has (\d+) on the bottom\?$/);
      const simple = item.text.match(/^Which fraction is (\d+)\/(\d+) in its simplest form\?$/);
      expect(equal || simple, item.text).not.toBeNull();
      if (equal) {
        const [num, den, bottom] = [Number(equal[1]), Number(equal[2]), Number(equal[3])];
        const [top, base] = item.correct.split('/').map(Number);
        expect(base).toBe(bottom);
        expect(top * den).toBe(num * base);
      } else {
        const [num, den] = [Number(simple[1]), Number(simple[2])];
        const divisor = gcd(num, den);
        expect(item.correct).toBe(`${num / divisor}/${den / divisor}`);
      }
    });
    check('num-y6-decimals', (item) => {
      const sum = item.text.match(/^What is (\d+\.\d+) \+ (\d+\.\d+)\?$/);
      const larger = item.text.match(/^Which number is larger, (\d+\.\d+) or (\d+\.\d+)\?$/);
      const place = item.text.match(/^Which digit is in the hundredths place in (\d+)\.(\d)(\d)\?$/);
      if (!(sum || larger || place)) return;
      if (sum) expect(Number(item.correct)).toBe(Math.round((Number(sum[1]) + Number(sum[2])) * 10) / 10);
      if (larger) expect(Number(item.correct)).toBe(Math.max(Number(larger[1]), Number(larger[2])));
      if (place) expect(item.correct).toBe(place[3]);
    });
    check('num-y6-percent', (item) => {
      const match = item.text.match(/^What is (\d+)% of (\d+)\?$/);
      if (!match) return;
      expect(item.correct).toBe(String((Number(match[2]) * Number(match[1])) / 100));
    });
    check('num-y6-ratio', (item) => {
      const match = item.text.match(/uses (\d+) parts red for every (\d+) parts blue\. There are (\d+) parts red/);
      expect(item.correct).toBe(String((Number(match[3]) / Number(match[1])) * Number(match[2])));
    });
    check('num-y6-negative', (item) => {
      const rise = item.text.match(/shows (-?\d+) degrees\. The temperature rises by (\d+)/);
      const fall = item.text.match(/shows (-?\d+) degrees\. The temperature falls by (\d+)/);
      const colder = item.text.match(/colder, (-?\d+) degrees or (-?\d+) degrees/);
      expect(rise || fall || colder, item.text).not.toBeNull();
      if (rise) expect(item.correct).toBe(String(Number(rise[1]) + Number(rise[2])));
      if (fall) expect(item.correct).toBe(String(Number(fall[1]) - Number(fall[2])));
      if (colder) expect(item.correct).toBe(String(Math.min(Number(colder[1]), Number(colder[2]))));
    });
    check('num-y6-algebra', (item) => {
      const match = item.text.match(/^n stands for (\d+)\. What is the value of (\d+)n \+ (\d+)\?$/);
      if (!match) return;
      expect(item.correct).toBe(String(Number(match[2]) * Number(match[1]) + Number(match[3])));
    });
    check('num-y7-add-fractions', (item) => {
      const match = item.text.match(/^What is (\d+)\/(\d+) \+ (\d+)\/(\d+)\?$/);
      if (!match) return;
      const num = Number(match[1]) * Number(match[4]) + Number(match[3]) * Number(match[2]);
      const den = Number(match[2]) * Number(match[4]);
      const divisor = gcd(num, den);
      expect(item.correct).toBe(`${num / divisor}/${den / divisor}`);
    });
    check('num-y7-percent-change', (item) => {
      const match = item.text.match(/^A ticket costs (\d+)\. The price goes (up|down) by (\d+)%/);
      const delta = (Number(match[1]) * Number(match[3])) / 100;
      const answer = match[2] === 'up' ? Number(match[1]) + delta : Number(match[1]) - delta;
      expect(item.correct).toBe(String(answer));
    });
    check('num-y7-brackets', (item) => {
      const match = item.text.match(/^n stands for (\d+)\. What is the value of (\d+)\(n \+ (\d+)\)\?$/);
      expect(item.correct).toBe(String(Number(match[2]) * (Number(match[1]) + Number(match[3]))));
    });
    check('num-y7-across-zero', (item) => {
      const match = item.text.match(/^Work out (-?\d+) - (-?\d+)\.$/);
      expect(item.correct).toBe(String(Number(match[1]) - Number(match[2])));
    });
    check('num-y8-multiply-fractions', (item) => {
      const match = item.text.match(/^What is (\d+)\/(\d+) × (\d+)\/(\d+)\?$/);
      const num = Number(match[1]) * Number(match[3]);
      const den = Number(match[2]) * Number(match[4]);
      const divisor = gcd(num, den);
      expect(item.correct).toBe(`${num / divisor}/${den / divisor}`);
    });
    check('num-y8-simplify-ratio', (item) => {
      const match = item.text.match(/^Which ratio is (\d+):(\d+) in its simplest form\?$/);
      const divisor = gcd(Number(match[1]), Number(match[2]));
      expect(item.correct).toBe(`${Number(match[1]) / divisor}:${Number(match[2]) / divisor}`);
    });
    check('num-y8-equations', (item) => {
      const match = item.text.match(/^What is n if (\d+)n \+ (\d+) = (\d+)\?$/);
      if (!match) return;
      expect(item.correct).toBe(String((Number(match[3]) - Number(match[2])) / Number(match[1])));
    });
    check('num-y8-percent-share', (item) => {
      const match = item.text.match(/^(\d+) out of (\d+) is what percentage\?$/);
      if (!match) return;
      expect(item.correct).toBe(`${(Number(match[1]) * 100) / Number(match[2])}%`);
    });
  });

  it('keys the new grammar', () => {
    const answer = new Map(upperEnglish.map((item) => [item.text, item.answer]));
    expect(answer.get('Which sentence about the cake is passive?')).toBe('The cake was eaten by the children.');
    expect(answer.get('Which sentence about the ball is active?')).toBe('Sam kicked the ball.');
    expect(answer.get('Which sentence about packing uses a colon correctly?')).toBe('I packed three things: a hat, a coat, and a bottle.');
    expect(answer.get('Which sentence about the sky uses a semicolon correctly?')).toBe('The sky turned grey; the match was delayed.');
    expect(answer.get('Which phrase about a break uses a hyphen so the describing words work as one?')).toBe('a ten-minute break');
    expect(answer.get('Which word completes the formal wish? If I ____ the captain, I would pass the ball.')).toBe('were');
    expect(answer.get('Which word completes the formal request? The teacher asks that everyone ____ quiet in the library.')).toBe('be');
    expect(answer.get('Which sentence uses the formal subjunctive for a wish that is not real?')).toBe('If I were you, I would ask for help.');
  });
});
