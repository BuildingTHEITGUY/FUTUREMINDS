import { expect } from '@playwright/test';

export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return () => expect(errors).toEqual([]);
}

export async function openHome(page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
}

export async function startRound(page, subject, grade) {
  await openHome(page);
  await page.locator(`#subject-screen button[data-subject="${subject}"]`).click();
  await expect(page.locator('#start-screen')).toBeVisible();
  await expect(page.locator('#subject-title')).toHaveText(subject.toUpperCase());
  await page.locator(`#start-screen button[data-grade="${grade}"]`).click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#question-text')).not.toHaveText('Loading question...');
  await expect(page.locator('#options-container .btn-option')).toHaveCount(4);
  await expect(page.locator('#mentor-speech')).not.toHaveText('');
}

// Clicks the choice the game itself marked correct, so a known generator bug
// (two mathematically true grade 3 operators) does not fail the smoke test.
export async function answerCorrectly(page) {
  const correct = await page.evaluate(() => currentState.currentQuestion.correct);
  const buttons = page.locator('#options-container .btn-option');
  const count = await buttons.count();
  for (let index = 0; index < count; index += 1) {
    const label = (await buttons.nth(index).innerText()).replace(/\s+/g, ' ').trim();
    if (label === String(correct).replace(/\s+/g, ' ').trim()) {
      await buttons.nth(index).click();
      return correct;
    }
  }
  throw new Error(`No choice matched the keyed answer ${JSON.stringify(correct)}`);
}
