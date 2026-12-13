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

async function clickEnabled(page, predicate) {
  const buttons = page.locator('#options-container .btn-option:not([disabled])');
  const count = await buttons.count();
  for (let index = 0; index < count; index += 1) {
    const choice = await buttons.nth(index).getAttribute('data-choice');
    if (predicate(choice)) {
      await buttons.nth(index).click();
      return choice;
    }
  }
  throw new Error('No matching choice');
}

export async function answerCorrectly(page) {
  const correct = await page.evaluate(() => currentState.currentQuestion.correct);
  await clickEnabled(page, (choice) => choice === String(correct));
  return correct;
}

export async function answerWrong(page) {
  const correct = await page.evaluate(() => currentState.currentQuestion.correct);
  return clickEnabled(page, (choice) => choice !== String(correct));
}
