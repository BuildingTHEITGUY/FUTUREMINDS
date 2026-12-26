import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openHome, startRound, trackErrors } from './helpers.js';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function mockSpeech(page) {
  await page.addInitScript(() => {
    const spoken = [];
    window.__spoken = spoken;
    window.__cancelled = 0;
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.speak = (utterance) => {
      spoken.push(String(utterance?.text || ''));
      utterance?.onstart?.();
    };
    synth.cancel = () => {
      window.__cancelled += 1;
    };
    synth.getVoices = () => [];
  });
}

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(15000);
  await mockSpeech(page);
});

test('speaker buttons appear and toggle aria-pressed', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  const homeListen = page.locator('#btn-listen-home');
  await expect(homeListen).toBeVisible();
  await expect(homeListen).toHaveAttribute('aria-pressed', 'false');
  await homeListen.click();
  await expect(homeListen).toHaveAttribute('aria-pressed', 'true');
  await expect(homeListen).toHaveAttribute('aria-label', /Stop/);
  expect(await page.evaluate(() => window.__spoken.at(-1))).toMatch(/Ready to explore/);
  await homeListen.click();
  await expect(homeListen).toHaveAttribute('aria-pressed', 'false');

  await startRound(page, 'numeracy', '1');
  const listen = page.locator('#btn-listen-question');
  await expect(listen).toBeVisible();
  await listen.click();
  await expect(listen).toHaveAttribute('aria-pressed', 'true');
  const spoken = await page.evaluate(() => window.__spoken.at(-1));
  expect(spoken.length).toBeGreaterThan(8);
  await listen.click();
  await expect(listen).toHaveAttribute('aria-pressed', 'false');
  assertNoErrors();
});

test('mute persists across reload and blocks speech', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  const sound = page.locator('#btn-sound');
  await expect(sound).toBeVisible();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect(sound).toContainText('Muted');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.audio.v1')))).toEqual({
    version: 1,
    muted: true,
  });

  await page.reload();
  await expect(page.locator('#btn-sound')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#btn-listen-home').click();
  expect(await page.evaluate(() => window.__spoken)).toEqual([]);
  await expect(page.locator('#audio-live')).toContainText('muted');
  assertNoErrors();
});

test('picture cues render on home and Year 1 practice', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await expect(page.locator('#land-numeracy .land-art svg')).toBeVisible();
  await expect(page.locator('#land-literacy .land-art svg')).toBeVisible();
  await expect(page.locator('#btn-hero .choice-icon')).toBeVisible();
  await expect(page.locator('#btn-listen-home svg')).toBeVisible();

  await startRound(page, 'numeracy', '1');
  const cue = page.locator('#question-cue');
  await expect(cue).toBeVisible();
  await expect(cue).toHaveAttribute('data-cue', /calculate|number/);
  await expect(cue.locator('svg')).toBeVisible();
  await expect(page.locator('#game-heading .header-strand-icon svg')).toBeVisible();
  await expect(page.locator('#btn-hint svg')).toBeVisible();
  assertNoErrors();
});

test('updated home and Year 1 practice pass axe WCAG 2.2 AA', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  let results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);

  await startRound(page, 'numeracy', '1');
  results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);

  await page.locator('#btn-hint').click();
  await expect(page.locator('.hint-rung .btn-listen')).toBeVisible();
  results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(results.violations).toEqual([]);
  assertNoErrors();
});
