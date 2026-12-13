import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGame } from '../helpers/game.js';

function press(window, key, extra = {}) {
  const event = new window.KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...extra,
  });
  window.document.dispatchEvent(event);
  return event;
}

describe('accessible play', () => {
  it('keeps fonts and focus styles on the site itself', () => {
    const html = fs.readFileSync('index.html', 'utf8');
    const css = fs.readFileSync('style.css', 'utf8');
    const source = `${html}\n${css}`;
    expect(source).not.toMatch(/fonts\.googleapis|fonts\.gstatic|typekit|fontshare|cdnfonts/i);
    expect(css).toMatch(/fonts\/outfit-latin\.woff2/);
    expect(css).toMatch(/prefers-reduced-motion/);
    expect(css).not.toMatch(/outline\s*:\s*none/);
    expect(css).not.toMatch(/color\s*:\s*transparent/);
    expect(html).toMatch(/<html lang="en">/);
    expect(html).toMatch(/role="dialog"/);
    expect(fs.existsSync('fonts/outfit-latin.woff2')).toBe(true);
    expect(fs.existsSync('fonts/OFL.txt')).toBe(true);
  });

  it('answers with keys 1 to 4 and keeps the hint in the live region', () => {
    const dom = loadGame();
    const document = dom.window.document;
    document.getElementById('game-screen').classList.remove('hidden');
    const harness = dom.window.__futureMindsTest;
    harness.generateQuestion();
    const question = harness.getState().currentQuestion;
    const buttons = [...document.querySelectorAll('.btn-option')];
    expect(buttons.map((button) => button.getAttribute('aria-keyshortcuts'))).toEqual(['1', '2', '3', '4']);

    const wrongIndex = question.options.findIndex((option) => option !== question.correct);
    press(dom.window, String(wrongIndex + 1));

    const live = document.getElementById('feedback');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.getAttribute('role')).toBe('status');
    expect(live.textContent).toContain('Hint:');
    expect(live.textContent).toContain(question.hint);
    expect(buttons[wrongIndex].querySelector('.option-status').textContent).toBe('✗ Not this one');
    expect(buttons[wrongIndex].querySelector('.status-mark').getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelectorAll('.btn-option:not([disabled])')).toHaveLength(3);

    press(dom.window, String(wrongIndex + 1));
    expect(document.querySelectorAll('.btn-option.wrong')).toHaveLength(1);
    expect(harness.getState().attempt).toBe(1);
  });

  it('ignores answer keys until a round is on screen', () => {
    const dom = loadGame();
    press(dom.window, '1');
    expect(dom.window.document.querySelector('.btn-option')).toBeNull();
    expect(dom.window.document.getElementById('game-screen').classList.contains('hidden')).toBe(true);
  });

  it('traps focus in the reward dialog and returns it to the next question', () => {
    const dom = loadGame();
    const document = dom.window.document;
    document.getElementById('game-screen').classList.remove('hidden');
    dom.window.__futureMindsTest.generateQuestion();
    const before = document.getElementById('question-text').innerText;

    dom.window.showMeme();
    const overlay = document.getElementById('meme-overlay');
    expect(overlay.getAttribute('role')).toBe('dialog');
    expect(overlay.getAttribute('aria-modal')).toBe('true');
    expect(overlay.getAttribute('aria-labelledby')).toBe('meme-text');
    expect(overlay.classList.contains('hidden')).toBe(false);
    expect(document.activeElement.id).toBe('btn-continue');
    expect(document.getElementById('page').hasAttribute('inert')).toBe(true);
    expect(document.body.classList.contains('modal-open')).toBe(true);

    const tab = press(dom.window, 'Tab');
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement.id).toBe('btn-continue');
    const shift = press(dom.window, 'Tab', { shiftKey: true });
    expect(shift.defaultPrevented).toBe(true);
    expect(document.activeElement.id).toBe('btn-continue');

    press(dom.window, '2');
    expect(document.querySelectorAll('.btn-option:disabled')).toHaveLength(0);

    press(dom.window, 'Escape');
    expect(overlay.classList.contains('hidden')).toBe(true);
    expect(document.getElementById('page').hasAttribute('inert')).toBe(false);
    expect(document.body.classList.contains('modal-open')).toBe(false);
    expect(document.getElementById('question-text').innerText).not.toBe(before);
    expect(document.activeElement.id).toBe('question-text');
  });
});
