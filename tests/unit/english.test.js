import { describe, expect, it } from 'vitest';
import { poolFor } from '../../js/questions/index.js';

const MINIMUM = 40;

const TOPICS = {
  1: [
    'plural-s',
    'plural-es',
    'plural-irregular',
    'prefix-un',
    'sentence-boundary',
    'capital-i',
    'question-mark',
    'exclamation',
    'noun',
    'verb',
    'conjunction-spot',
  ],
  2: [
    'adjective',
    'adverb',
    'superlative',
    'past-tense',
    'present-tense',
    'sentence-type',
    'comma-list',
    'contraction',
    'possession',
    'conjunction',
    'agreement',
    'suffix',
    'antonym',
    'synonym',
  ],
  3: ['article', 'prefix', 'preposition', 'conjunction-spot', 'present-perfect', 'speech', 'word-family', 'adverb'],
  4: [
    'possessive',
    'possessive-plural',
    'determiner',
    'pronoun',
    'fronted-adverbial',
    'noun-phrase',
    'speech',
    'standard-english',
    'cohesion',
  ],
  5: [
    'modal',
    'relative-clause',
    'parenthesis',
    'comma-clarity',
    'prefix',
    'suffix',
    'synonym',
    'antonym',
    'agreement',
  ],
};

const IRREGULAR = {
  child: 'children',
  man: 'men',
  tooth: 'teeth',
  mouse: 'mice',
  foot: 'feet',
};

const GRADE2_AGREEMENT = {
  'The dog ____ in the garden right now': 'sits',
  'The dogs ____ in the garden right now': 'sit',
  'The bird ____ in the tree right now': 'sings',
  'The birds ____ in the tree right now': 'sing',
  'My friend ____ football right now': 'plays',
  'My friends ____ football right now': 'play',
};

const GRADE5_AGREEMENT = {
  'The pile of books ____ on the desk right now': 'is',
  'Everyone ____ a pencil right now': 'needs',
  'The dogs in the kennel ____ hungry right now': 'are',
  'The bunch of flowers ____ fresh right now': 'is',
  'Each of the players ____ a bib right now': 'wears',
  'The children in the photo ____ smiling right now': 'are',
};

const PREFIX_WORDS = {
  'to write something again': 'rewrite',
  'to read something wrongly': 'misread',
  'to go out of sight, the opposite of appear': 'disappear',
  'to hold the opposite view': 'disagree',
  'to use something again': 'reuse',
  'to cook something for too long': 'overcook',
  'to put something in the wrong place': 'misplace',
  'to build something again': 'rebuild',
};

const SUFFIX_VERBS = {
  'to make something simple': 'simplify',
  'to make something pure': 'purify',
  'to make something solid': 'solidify',
  'to make something active': 'activate',
  'to make something modern': 'modernise',
  'to tell people about a product': 'advertise',
};

const PREPOSITIONS = new Set([
  'on', 'in', 'under', 'behind', 'between', 'during', 'across', 'over', 'with', 'from', 'into', 'near', 'beside', 'through', 'before', 'after',
]);

const CONJUNCTIONS = new Set(['because', 'before', 'after', 'while', 'so', 'when', 'if', 'but', 'or', 'and']);

const DETERMINERS = new Set(['Those', 'Many', 'Each', 'Some', 'Three', 'My', 'The', 'A', 'An', 'This', 'These', 'That', 'Every', 'Both']);

const PRONOUNS = new Set(['he', 'she', 'her', 'him', 'them', 'they', 'it', 'we', 'I', 'myself', 'mine', 'yours', 'his', 'their', 'our', 'me', 'us']);

const MODALS = new Set(['should', 'must', 'might', 'will', 'can', 'could', 'would', 'may']);

const RELATIVE = /\b(who|which|where|when|whose|that)\b/i;

const BANNED = [
  /\bnaruto\b/i,
  /\bmr\.?\s?beast\b/i,
  /\bgoku\b/i,
  /\bsakura\b/i,
  /\bishowspeed\b/i,
  /\bshowspeed\b/i,
  /\bginja\b/i,
  /\bdattebayo\b/i,
  /\bpokemon\b/i,
  /\bpikachu\b/i,
  /\bharry potter\b/i,
  /\bdisney\b/i,
  /\belsa\b/i,
  /\bspiderman\b/i,
  /\bspider-man\b/i,
  /\bminecraft\b/i,
  /\bsheesh\b/i,
  /\brizz\b/i,
  /\bsigma\b/i,
  /\byoutube\b/i,
  /\bgonna\b/i,
  /\bwanna\b/i,
  /\bbro\b/i,
  /\blol\b/i,
];

function expectsAn(phrase) {
  const sound = phrase.toLowerCase();
  if (sound.startsWith('hour')) return true;
  if (sound.startsWith('uni')) return false;
  return /^[aeiou]/.test(sound);
}

function quoted(text) {
  const match = text.match(/"([^"]+)"/);
  expect(match, text).not.toBeNull();
  return match[1];
}

function only(options, predicate) {
  return options.filter(predicate);
}

describe('english bank', () => {
  for (const grade of [1, 2, 3, 4, 5]) {
    it(`grade ${grade} has at least ${MINIMUM} unique, unambiguous questions`, () => {
      const pool = poolFor('literacy', grade);
      const texts = pool.map((item) => item.text);
      expect(pool.length).toBeGreaterThanOrEqual(MINIMUM);
      expect(new Set(texts).size).toBe(pool.length);

      const topics = new Map();
      for (const item of pool) {
        expect(item.options).toHaveLength(4);
        expect(new Set(item.options).size).toBe(4);
        expect(item.options.filter((option) => option === item.correct)).toHaveLength(1);
        expect(item.hint.trim().length).toBeGreaterThan(10);
        expect(item.explanation.trim().length).toBeGreaterThan(20);
        if (item.correct.length >= 4) {
          expect(item.hint.toLowerCase().includes(item.correct.toLowerCase()), item.text).toBe(false);
          expect(item.explanation.toLowerCase().includes(item.correct.toLowerCase()), item.text).toBe(true);
        }
        const blob = `${item.text} ${item.options.join(' ')} ${item.hint} ${item.explanation}`;
        for (const pattern of BANNED) expect(blob, item.text).not.toMatch(pattern);
        topics.set(item.topic, (topics.get(item.topic) ?? 0) + 1);
      }

      for (const topic of TOPICS[grade]) {
        expect(topics.get(topic) ?? 0, topic).toBeGreaterThanOrEqual(4);
      }
    });
  }

  it('builds plurals, articles, tenses, and agreement by a checkable rule', () => {
    for (const item of poolFor('literacy', 1)) {
      if (!item.topic.startsWith('plural')) continue;
      const word = item.text.match(/more than one ([a-z]+)\?/)[1];
      if (item.topic === 'plural-s') {
        expect(/s$|x$|ch$|sh$/.test(word), word).toBe(false);
        expect(item.correct).toBe(`${word}s`);
      }
      if (item.topic === 'plural-es') {
        expect(/s$|x$|ch$|sh$/.test(word), word).toBe(true);
        expect(item.correct).toBe(`${word}es`);
      }
      if (item.topic === 'plural-irregular') expect(item.correct).toBe(IRREGULAR[word]);
    }

    for (const item of poolFor('literacy', 2)) {
      if (item.topic === 'past-tense') {
        const verb = item.text.match(/doing word "([a-z]+)"/)[1];
        expect(item.text).toContain('Yesterday');
        expect(item.correct).toBe(`${verb}ed`);
      }
      if (item.topic === 'present-tense') {
        const verb = item.text.match(/doing word "([a-z]+)"/)[1];
        expect(item.text).toContain('Right now');
        expect(item.correct).toBe(verb);
        expect(item.options).toContain(`${verb}ed`);
      }
      if (item.topic === 'superlative') {
        const base = item.text.match(/more ([a-z]+) than all/)[1];
        expect(item.correct.startsWith(base)).toBe(true);
        expect(only(item.options, (option) => option.endsWith('est'))).toEqual([item.correct]);
      }
      if (item.topic === 'agreement') {
        expect(item.correct).toBe(GRADE2_AGREEMENT[quoted(item.text)]);
      }
      if (item.topic === 'conjunction') {
        if (item.text.includes('shows the reason')) expect(item.correct).toBe('because');
        if (item.text.includes('shows a difference')) expect(item.correct).toBe('but');
        if (item.text.includes('shows a choice')) expect(item.correct).toBe('or');
        if (item.text.includes('time link')) expect(item.correct).toBe('when');
        if (item.text.includes('depends on')) expect(item.correct).toBe('if');
      }
    }

    for (const item of poolFor('literacy', 3)) {
      if (item.topic === 'article') {
        const phrase = item.text.match(/____ (.+)"\?$/)[1];
        expect(new Set(item.options)).toEqual(new Set(['a', 'an', 'and', 'at']));
        expect(item.correct).toBe(expectsAn(phrase) ? 'an' : 'a');
      }
      if (item.topic === 'present-perfect') {
        expect(only(item.options, (option) => option.startsWith('has '))).toEqual([item.correct]);
      }
      if (item.topic === 'preposition') {
        expect(only(item.options, (option) => PREPOSITIONS.has(option))).toEqual([item.correct]);
      }
      if (item.topic === 'conjunction-spot') {
        expect(only(item.options, (option) => CONJUNCTIONS.has(option))).toEqual([item.correct]);
      }
      if (item.topic === 'word-family') {
        const root = item.text.match(/root "([a-z]+)"/)[1];
        expect(only(item.options, (option) => option.includes(root))).toEqual([item.correct]);
      }
    }

    for (const item of poolFor('literacy', 1).filter((entry) => entry.topic === 'conjunction-spot')) {
      expect(only(item.options, (option) => CONJUNCTIONS.has(option))).toEqual([item.correct]);
    }
  });

  it('keeps later-grade grammar points to a single defensible choice', () => {
    for (const item of poolFor('literacy', 4)) {
      if (item.topic === 'possessive') {
        expect(item.text).not.toContain('more than one');
        expect(only(item.options, (option) => option.includes("'s"))).toEqual([item.correct]);
      }
      if (item.topic === 'possessive-plural') {
        expect(item.text).toContain('more than one');
        if (item.text.includes('more than one child')) expect(item.correct).toContain("children's");
        else if (item.text.includes('more than one man')) expect(item.correct).toContain("men's");
        else expect(only(item.options, (option) => /s'/.test(option))).toEqual([item.correct]);
      }
      if (item.topic === 'determiner') {
        expect(only(item.options, (option) => DETERMINERS.has(option))).toEqual([item.correct]);
      }
      if (item.topic === 'pronoun') {
        expect(only(item.options, (option) => PRONOUNS.has(option))).toEqual([item.correct]);
      }
      if (item.topic === 'fronted-adverbial') {
        const adverbial = quoted(item.text);
        expect(only(item.options, (option) => option.startsWith(`${adverbial},`))).toEqual([item.correct]);
      }
    }

    for (const item of poolFor('literacy', 5)) {
      if (item.topic === 'relative-clause') {
        expect(only(item.options, (option) => RELATIVE.test(option))).toEqual([item.correct]);
      }
      if (item.topic === 'parenthesis' && item.text.includes('brackets')) {
        expect(only(item.options, (option) => /\([^)]+\)/.test(option))).toEqual([item.correct]);
      }
      if (item.topic === 'parenthesis' && item.text.includes('pair of commas')) {
        expect(only(item.options, (option) => option.split(',').length === 3)).toEqual([item.correct]);
      }
      if (item.topic === 'parenthesis' && item.text.includes('pair of dashes')) {
        expect(only(item.options, (option) => option.split('—').length === 3)).toEqual([item.correct]);
      }
      if (item.topic === 'comma-clarity') {
        expect(item.text).toContain('only the');
        expect(only(item.options, (option) => RELATIVE.test(option) && !option.includes(','))).toEqual([item.correct]);
      }
      if (item.topic === 'agreement') expect(item.correct).toBe(GRADE5_AGREEMENT[quoted(item.text)]);
      if (item.topic === 'modal' && item.text.includes('modal verb in')) {
        expect(only(item.options, (option) => MODALS.has(option))).toEqual([item.correct]);
      }
      if (item.text.includes('possible but not certain')) expect(item.correct).toContain('might');
      if (item.text.includes('has to be followed')) expect(item.correct).toContain('must');
      if (item.text.includes('definitely happening')) expect(item.correct).toContain('will');
      if (item.text.includes('able to swim')) expect(item.correct).toContain('can');
      if (item.text.includes('gentle advice')) expect(item.correct).toContain('should');
      if (item.text.includes('asks politely')) expect(item.correct).toContain('Could');
      if (item.text.includes('speaker is not sure')) expect(item.correct).toBe('Perhaps');
      for (const [meaning, answer] of Object.entries(PREFIX_WORDS)) {
        if (item.text.includes(meaning)) expect(item.correct).toBe(answer);
      }
      for (const [meaning, answer] of Object.entries(SUFFIX_VERBS)) {
        if (item.text.includes(meaning)) expect(item.correct).toBe(answer);
      }
    }
  });
});
