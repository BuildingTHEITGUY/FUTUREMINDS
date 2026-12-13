import { expect, test } from '@playwright/test';
import { answerCorrectly, openHome, startRound, trackErrors } from './helpers.js';

const subjects = ['numeracy', 'literacy'];
const grades = ['1', '2', '3', '4', '5'];

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

test('home screen offers numeracy and literacy', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await expect(page).toHaveTitle('Future Minds');
  await expect(page.getByRole('heading', { level: 1, name: 'FUTURE MINDS' })).toBeVisible();
  await expect(page.locator('#subject-screen button[data-subject="numeracy"]')).toBeVisible();
  await expect(page.locator('#subject-screen button[data-subject="literacy"]')).toBeVisible();
  await expect(page.locator('#start-screen')).toBeHidden();
  await expect(page.locator('#game-screen')).toBeHidden();
  assertNoErrors();
});

test('back and quit return toward the subject screen', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#subject-screen button[data-subject="numeracy"]').click();
  await page.locator('#btn-back-subject').click();
  await expect(page.locator('#subject-screen')).toBeVisible();
  await expect(page.locator('#start-screen')).toBeHidden();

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
      await expect(page.locator('.btn-option.correct')).toBeVisible();
      await expect(page.locator('#score-display')).toHaveText('Score: 10');
      await expect(page.locator('#streak-display')).toHaveText('🔥 Streak: 1');
      assertNoErrors();
    });
  }
}
