import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import {
  cast,
  castIntro,
  cheers,
  defaultCheer,
  gradeLabel,
  portrait,
  portraitLabel,
  ranks,
  valueLine,
} from '../../js/cast.js';
import { violationsIn } from '../../js/ip-denylist.js';
import { loadGame } from '../helpers/game.js';

const HAIR = ['long', 'short', 'hijab', 'curly', 'bob', 'coils', 'braid'];
const MARKS = ['star', 'heart', 'glasses', 'none'];
const GROWTH = /effort|strateg|try|trying|way|thinking|careful|plan|brave|curious/i;

describe('cast', () => {
  it('gives every mentor a distinct name, value, and kid-friendly voice', () => {
    expect(cast.length).toBeGreaterThanOrEqual(6);
    expect(new Set(cast.map((person) => person.id)).size).toBe(cast.length);
    expect(new Set(cast.map((person) => person.name)).size).toBe(cast.length);
    expect(new Set(cast.map((person) => person.value)).size).toBe(cast.length);
    for (const person of cast) {
      expect(person.name).toMatch(/^[A-Z][a-z]+$/);
      expect(['She', 'He']).toContain(person.pronouns.subject);
      expect(person.personality.trim().length).toBeGreaterThan(20);
      expect(person.speech.trim().length).toBeGreaterThan(10);
      expect(HAIR).toContain(person.hairStyle);
      expect(MARKS).toContain(person.mark);
      expect(person.skin).toMatch(/^#[0-9a-f]{6}$/i);
      expect(person.hair).toMatch(/^#[0-9a-f]{6}$/i);
      expect(person.cloth).toMatch(/^#[0-9a-f]{6}$/i);
      const blob = `${person.name} ${person.personality} ${person.speech} ${person.value}`;
      expect(violationsIn(blob), person.name).toEqual([]);
    }
    const subjects = cast.map((person) => person.pronouns.subject);
    expect(subjects).toContain('She');
    expect(subjects).toContain('He');
  });

  it('draws an accessible original portrait for each mentor', () => {
    for (const person of cast) {
      const svg = portrait(person);
      expect(svg).not.toMatch(/<script/i);
      const dom = new JSDOM(`<!doctype html><html><body>${svg}</body></html>`);
      const image = dom.window.document.querySelector('svg');
      expect(image, person.name).not.toBeNull();
      expect(image.getAttribute('role')).toBe('img');
      expect(image.getAttribute('aria-labelledby')).toBe('mentor-portrait-title');
      const title = image.querySelector('title');
      expect(title.textContent).toBe(portraitLabel(person));
      expect(title.textContent).toContain(person.name);
      expect(title.textContent.toLowerCase()).toContain(person.value.toLowerCase());
    }
  });

  it('names grades as a path of effort and praises strategy in the cheers', () => {
    expect(ranks.map((rank) => rank.grade)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(ranks.map((rank) => rank.title)).size).toBe(ranks.length);
    for (const rank of ranks) {
      expect(gradeLabel(rank.grade)).toBe(`Grade ${rank.grade} (${rank.title})`);
      expect(rank.blurb.trim().length).toBeGreaterThan(8);
      expect(violationsIn(`${rank.title} ${rank.blurb}`)).toEqual([]);
    }
    expect(cheers.length).toBeGreaterThanOrEqual(5);
    expect(new Set(cheers).size).toBe(cheers.length);
    expect(cheers).toContain(defaultCheer);
    for (const line of cheers) {
      expect(line).toMatch(GROWTH);
      expect(violationsIn(line)).toEqual([]);
    }
  });

  it('keeps the first paint of the page in step with the cast module', () => {
    const html = fs.readFileSync('index.html', 'utf8');
    expect(html).toContain(castIntro());
    expect(html).toContain(cast[0].name);
    expect(html).toContain(cast[0].speech);
    expect(html).toContain(valueLine(cast[0]));
    expect(html).toContain(defaultCheer);
    for (const rank of ranks) expect(html).toContain(gradeLabel(rank.grade));
  });

  it('shows a named portrait in a round and a cheer from the cast', () => {
    const dom = loadGame();
    const document = dom.window.document;
    for (const rank of ranks) {
      expect(document.querySelector(`#start-screen button[data-grade="${rank.grade}"]`).textContent).toBe(gradeLabel(rank.grade));
    }
    expect(document.getElementById('cast-note').textContent).toBe(castIntro());

    document.querySelector('#subject-screen button[data-subject="numeracy"]').click();
    document.querySelector('#start-screen button[data-grade="1"]').click();
    const name = document.getElementById('mentor-name').textContent;
    const person = cast.find((item) => item.name === name);
    expect(person).toBeTruthy();
    expect(document.getElementById('mentor-value').textContent).toBe(valueLine(person));
    expect(document.getElementById('mentor-speech').textContent).toBe(person.speech);
    const image = document.querySelector('#mentor-avatar svg');
    expect(image.getAttribute('role')).toBe('img');
    expect(image.querySelector('title').textContent).toContain(name);

    dom.window.showMeme();
    expect(cheers).toContain(document.getElementById('meme-text').innerText);
  });
});
