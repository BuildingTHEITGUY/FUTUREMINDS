import { expect, test } from '@playwright/test';
import { HANDS_ON_TYPES } from '../../js/items/registry.js';
import { demoSpec } from '../../js/questions/hands-on/pools.js';
import { openHome, trackErrors } from './helpers.js';

async function showDemo(page, type) {
  await openHome(page);
  await page.evaluate((spec) => window.serveHandsOn(spec), demoSpec(type));
  await expect(page.locator('#question-text')).toBeFocused();
  await expect(page.locator(`[data-type="${type}"]`)).toBeVisible();
  await expect(page.locator('[data-hands-key="check"]')).toBeVisible();
}

async function tabUntil(page, pattern) {
  await page.locator('#question-text').focus();
  for (let step = 0; step < 40; step += 1) {
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() => {
      const node = document.activeElement;
      if (!node) return '';
      return `${node.getAttribute('aria-label') || ''} ${node.textContent || ''}`.replace(/\s+/g, ' ').trim();
    });
    if (pattern.test(name)) return;
  }
  throw new Error(`Could not tab to ${pattern}`);
}

async function pressCheck(page) {
  await tabUntil(page, /^Check$/);
  await page.keyboard.press('Enter');
}

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(15000);
});

test('completes every hands-on type with the keyboard', async ({ page }) => {
  test.setTimeout(90000);
  const assertNoErrors = trackErrors(page);

  await showDemo(page, 'number-line');
  await tabUntil(page, /Marker on the number line/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await pressCheck(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'base-ten');
  await tabUntil(page, /Add a ten/);
  await page.keyboard.press('ArrowUp');
  await tabUntil(page, /Add a one/);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await pressCheck(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'bar-model');
  await tabUntil(page, /Bar length/);
  for (let step = 0; step < 5; step += 1) await page.keyboard.press('ArrowRight');
  await pressCheck(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'fraction-bar');
  await tabUntil(page, /Part 1 of 4/);
  await page.keyboard.press('Enter');
  await tabUntil(page, /Part 2 of 4/);
  await page.keyboard.press('Enter');
  await pressCheck(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'drag-word');
  for (const word of ['The', 'cat', 'sat.']) {
    await tabUntil(page, new RegExp(`Word ${word.replace('.', '\\.')}`));
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.dataset?.handsKey || '')).toMatch(/^slot-/);
    await page.keyboard.press('Enter');
  }
  await pressCheck(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'tap-word');
  await tabUntil(page, /^cat/);
  await page.keyboard.press('Enter');
  await pressCheck(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  expect(HANDS_ON_TYPES).toHaveLength(6);
  assertNoErrors();
});

test('completes every hands-on type with a pointer', async ({ page }) => {
  test.setTimeout(90000);
  const assertNoErrors = trackErrors(page);

  await showDemo(page, 'number-line');
  await page.getByRole('button', { name: 'Jump to 3' }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'base-ten');
  await page.getByRole('button', { name: 'Add a ten' }).click();
  await page.getByRole('button', { name: 'Add a one' }).click();
  await page.getByRole('button', { name: 'Add a one' }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'bar-model');
  await page.getByRole('button', { name: 'Set the bar to 5' }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'fraction-bar');
  await page.getByRole('button', { name: /Part 1 of 4/ }).click();
  await page.getByRole('button', { name: /Part 2 of 4/ }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'drag-word');
  for (const [index, word] of ['The', 'cat', 'sat.'].entries()) {
    await page.getByRole('button', { name: `Word ${word}` }).click();
    await page.getByRole('button', { name: `Position ${index + 1}, empty` }).click();
  }
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  await showDemo(page, 'tap-word');
  await page.getByRole('button', { name: 'cat', exact: true }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#score-display')).toHaveText('Score: 10');

  assertNoErrors();
});

test('shows a hint after a miss and scores the second try lower', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await showDemo(page, 'number-line');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#feedback')).toContainText('Hint:');
  await expect(page.locator('[data-hint="true"]')).toBeVisible();
  await expect(page.locator('#score-display')).toHaveText('Score: 0');
  await page.getByRole('button', { name: 'Jump to 3' }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#feedback')).toContainText('Correct');
  await expect(page.locator('#score-display')).toHaveText('Score: 5');
  assertNoErrors();
});
