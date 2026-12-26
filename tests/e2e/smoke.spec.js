import { expect, test } from '@playwright/test';
import { answerCorrectly, openHome, startRound, trackErrors } from './helpers.js';

const subjects = ['numeracy', 'literacy'];
const grades = ['1', '2', '3', '4', '5'];

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

test('home screen offers two lands and one start button', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await expect(page).toHaveTitle('Future Minds');
  await expect(page.getByRole('heading', { level: 1, name: 'Future Minds' })).toBeVisible();
  await expect(page.locator('#land-numeracy')).toBeVisible();
  await expect(page.locator('#land-literacy')).toBeVisible();
  await expect(page.locator('#btn-hero')).toHaveText(/Start your adventure/);
  await expect(page.locator('#map-screen')).toBeHidden();
  await expect(page.locator('#game-screen')).toBeHidden();
  assertNoErrors();
});

test('a land opens the map, and quit returns home', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#land-numeracy').click();
  await expect(page.locator('#map-screen')).toBeVisible();
  await expect(page.locator('#world-title')).toHaveText('Number Wilds');
  await page.locator('#btn-map-back').click();
  await expect(page.locator('#subject-screen')).toBeVisible();
  await expect(page.locator('#map-screen')).toBeHidden();

  await startRound(page, 'literacy', '3');
  await page.locator('#btn-quit').click();
  await expect(page.locator('#subject-screen')).toBeVisible();
  await expect(page.locator('#game-screen')).toBeHidden();
  assertNoErrors();
});

for (const subject of subjects) {
  for (const grade of grades) {
    test(`${subject} grade ${grade}: a correct answer scores`, async ({ page }) => {
      const assertNoErrors = trackErrors(page);
      await startRound(page, subject, grade);
      await answerCorrectly(page);
      const typed = await page.locator('#options-container .typed-input').count();
      if (typed) await expect(page.locator('#feedback')).toContainText('Correct');
      else await expect(page.locator('.btn-option.correct')).toBeVisible();
      await expect(page.locator('#score-display')).toHaveText('Score: 10');
      await expect(page.locator('#streak-display')).toHaveText('🔥 Streak: 1');
      assertNoErrors();
    });
  }
}
