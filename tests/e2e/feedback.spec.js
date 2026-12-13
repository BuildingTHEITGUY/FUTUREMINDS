import { expect, test } from '@playwright/test';
import { answerCorrectly, answerWrong, startRound, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

test('a wrong literacy answer shows a hint and a retry can still score', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await startRound(page, 'literacy', '2');
  const hint = await page.evaluate(() => currentState.currentQuestion.hint);
  await expect(page.locator('#feedback')).toHaveAttribute('aria-live', 'polite');

  await answerWrong(page);

  await expect(page.locator('#feedback')).toContainText('Hint:');
  await expect(page.locator('#feedback')).toContainText(hint);
  await expect(page.locator('.btn-option.wrong')).toContainText('Not this one');
  await expect(page.locator('.btn-option.wrong')).toContainText('✗');
  await expect(page.locator('.btn-option.correct')).toHaveCount(0);
  await expect(page.locator('#score-display')).toHaveText('Score: 0');
  await expect(page.locator('#options-container .btn-option:not([disabled])')).toHaveCount(3);

  await answerCorrectly(page);

  await expect(page.locator('.btn-option.correct')).toContainText('Correct');
  await expect(page.locator('.btn-option.correct')).toContainText('✓');
  await expect(page.locator('#feedback')).toContainText('Correct');
  await expect(page.locator('#score-display')).toHaveText('Score: 5');
  await expect(page.locator('#streak-display')).toHaveText('🔥 Streak: 0');
  assertNoErrors();
});

test('a second wrong answer explains the question and waits for Next', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await startRound(page, 'numeracy', '1');
  const before = await page.locator('#question-text').innerText();
  const correct = await page.evaluate(() => currentState.currentQuestion.correct);
  const explanation = await page.evaluate(() => currentState.currentQuestion.explanation);

  await answerWrong(page);
  await answerWrong(page);

  await expect(page.locator('#feedback')).toContainText(`The answer is ${correct}`);
  await expect(page.locator('#feedback')).toContainText(explanation);
  await expect(page.locator('.btn-option.correct')).toContainText('Answer');
  await expect(page.locator('.btn-option.correct')).toContainText('✓');
  await expect(page.locator('.btn-option.wrong')).toHaveCount(2);
  await expect(page.locator('.btn-option.wrong').nth(0)).toContainText('✗');
  await expect(page.locator('.btn-option.wrong').nth(1)).toContainText('✗');
  await expect(page.locator('.btn-option.wrong').nth(0)).toContainText('Not this one');
  await expect(page.locator('.btn-option.wrong').nth(1)).toContainText('Not this one');
  await expect(page.locator('#btn-next')).toBeVisible();
  await expect(page.locator('#score-display')).toHaveText('Score: 0');

  await page.waitForTimeout(2500);
  await expect(page.locator('#question-text')).toHaveText(before);

  await page.locator('#btn-next').click();
  await expect(page.locator('#question-text')).not.toHaveText(before);
  await expect(page.locator('#options-container .btn-option')).toHaveCount(4);
  assertNoErrors();
});
