import { expect, test } from '@playwright/test';
import { answerWrong, openHome, startRound, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

function contrastRatio(foreground, background) {
  const lum = (hex) => {
    const value = hex.replace('#', '');
    const channel = (pair) => {
      const srgb = Number.parseInt(pair, 16) / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(value.slice(0, 2)) + 0.7152 * channel(value.slice(2, 4)) + 0.0722 * channel(value.slice(4, 6));
  };
  const light = Math.max(lum(foreground), lum(background));
  const dark = Math.min(lum(foreground), lum(background));
  return (light + 0.05) / (dark + 0.05);
}

async function expectRoomyTargets(page, selector) {
  const boxes = await page.locator(selector).evaluateAll((elements) => elements.filter((element) => {
    if (element.closest('[hidden], .hidden')) return false;
    if (element.getClientRects().length === 0) return false;
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }).map((element) => {
    const box = element.getBoundingClientRect();
    return { width: box.width, height: box.height, text: element.innerText };
  }));
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(box.height, box.text).toBeGreaterThanOrEqual(44);
    expect(box.width, box.text).toBeGreaterThanOrEqual(44);
  }
}

test('home is in English, with landmarks, a focus ring, and no third-party fonts', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  const urls = [];
  page.on('request', (request) => urls.push(request.url()));
  await openHome(page);
  await page.evaluate(() => document.fonts.ready);

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Choose a land' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Future Minds' })).toBeVisible();

  const titleColor = await page.locator('#home-title').evaluate((element) => getComputedStyle(element).color);
  expect(titleColor).toBe('rgb(255, 255, 255)');

  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  const skipOutline = await page.locator('.skip-link').evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(skipOutline.style).not.toBe('none');
  expect(skipOutline.width).toBeGreaterThanOrEqual(2);

  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-sound')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#link-family')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-listen-home')).toBeFocused();
  await page.keyboard.press('Tab');
  const subject = page.locator('#btn-hero');
  await expect(subject).toBeFocused();
  const buttonOutline = await subject.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(buttonOutline.style).not.toBe('none');
  expect(buttonOutline.width).toBeGreaterThanOrEqual(2);

  await expectRoomyTargets(page, '#subject-screen button');
  const outfit = await page.evaluate(async () => {
    await document.fonts.load('900 64px Outfit');
    return document.fonts.check('900 64px Outfit');
  });
  expect(outfit).toBe(true);
  const thirdParty = urls.filter((url) => {
    const host = new URL(url).hostname;
    return host !== '127.0.0.1' && host !== 'localhost';
  });
  expect(thirdParty).toEqual([]);
  expect(urls.some((url) => url.includes('/fonts/outfit-latin.woff2'))).toBe(true);
  assertNoErrors();
});

test('the home button, land cards, and answer keys are large enough to tap', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.keyboard.press('1');
  await expect(page.locator('#game-screen')).toBeHidden();

  const hero = await page.locator('#btn-hero').boundingBox();
  expect(hero.height).toBeGreaterThanOrEqual(72);
  await expectRoomyTargets(page, '#subject-screen button');

  await page.locator('#land-literacy').click();
  await expect(page.locator('#map-title')).toBeFocused();

  await startRound(page, 'numeracy', '1');
  await expect(page.locator('#question-text')).toBeFocused();
  await expect(page.locator('#game-heading')).toHaveText('Numeracy · Year 1');
  await expectRoomyTargets(page, '#game-screen button');
  const shortcuts = await page.locator('.btn-option').evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-keyshortcuts')));
  expect(shortcuts).toEqual(['1', '2', '3', '4']);

  await page.keyboard.press('4');
  await expect(page.locator('.btn-option').nth(3)).toBeDisabled();
  await expect(page.locator('.btn-option').nth(3).locator('.option-status')).toContainText(/Correct|Not this one/);
  assertNoErrors();
});

test('the reward dialog traps focus and Next Level passes contrast', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await startRound(page, 'numeracy', '1');
  const before = await page.locator('#question-text').innerText();
  await page.evaluate(() => showMeme());

  const dialog = page.locator('#meme-overlay');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('role', 'dialog');
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog).toHaveAttribute('aria-labelledby', 'meme-text');
  await expect(page.locator('#btn-continue')).toBeFocused();
  await expect(page.locator('#page')).toHaveAttribute('inert', '');

  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-continue')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#btn-continue')).toBeFocused();
  await page.keyboard.press('2');
  await expect(page.locator('#options-container .btn-option:not([disabled])')).toHaveCount(4);

  const colors = await page.locator('#btn-continue').evaluate((element) => {
    const style = getComputedStyle(element);
    const hex = (value) => {
      const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      const channel = (part) => Number(part).toString(16).padStart(2, '0');
      return `#${channel(match[1])}${channel(match[2])}${channel(match[3])}`;
    };
    return { foreground: hex(style.color), background: hex(style.backgroundColor) };
  });
  expect(contrastRatio(colors.foreground, colors.background)).toBeGreaterThanOrEqual(4.5);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#page')).not.toHaveAttribute('inert', '');
  await expect(page.locator('#question-text')).not.toHaveText(before);
  await expect(page.locator('#question-text')).toBeFocused();
  assertNoErrors();
});

test('wrong-answer shake is removed when the user prefers less motion', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startRound(page, 'numeracy', '1');
  await answerWrong(page);
  const reduced = await page.locator('.btn-option.wrong').evaluate((element) => getComputedStyle(element).animationName);
  expect(reduced).toBe('none');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await startRound(page, 'numeracy', '2');
  await answerWrong(page);
  const full = await page.locator('.btn-option.wrong').evaluate((element) => getComputedStyle(element).animationName);
  expect(full).toBe('shake');
  assertNoErrors();
});
