import { expect, test } from '@playwright/test';
import { answerCorrectly, openHome, showSkillList, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

test('the skill map shows every year and starts an open skill', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#btn-map').click();
  await expect(page.locator('#map-screen')).toBeVisible();
  await expect(page.locator('.region-pin').first()).toBeVisible();
  await showSkillList(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Skill map' })).toBeVisible();
  await expect(page.locator('#map-mentor-name')).toHaveText('Noor');
  await expect(page.locator('#map-cast')).toContainText('Priya');
  await expect(page.locator('#map-board')).toContainText('Year 1');
  await expect(page.locator('#map-board')).toContainText('Year 8');

  const learning = page.locator('#map-board button[data-status="learning"]').first();
  const locked = page.locator('#map-board button[data-status="locked"]').first();
  await expect(learning).toContainText('Learning');
  await expect(locked).toContainText('Locked');
  await expect(locked).toHaveAttribute('aria-disabled', 'true');
  await locked.focus();
  await expect(locked).toBeFocused();

  await locked.click({ force: true });
  await expect(page.locator('#game-screen')).toBeHidden();
  await expect(page.locator('#map-screen')).toBeVisible();

  const takeAway = page.locator('#map-board button[data-skill="num-y1-take-away"]');
  await takeAway.focus();
  await expect(page.locator('#map-detail')).not.toHaveText('');
  await takeAway.click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#skill-label')).toContainText('Skill:');
  await expect(page.locator('#worked-kicker')).toContainText('Worked example');
  for (let guard = 0; guard < 6; guard += 1) {
    if (await page.locator('#options-container .btn-option').count() === 4) break;
    await page.locator('#btn-next').click();
  }
  await expect(page.locator('#options-container .btn-option')).toHaveCount(4);
  await answerCorrectly(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');
  assertNoErrors();
});

test('literacy on the map includes later grammar and the grade screen can open it', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#subject-screen button[data-subject="literacy"]').click();
  await page.locator('#btn-map-grades').click();
  await expect(page.locator('#map-screen')).toBeVisible();
  await showSkillList(page);
  await expect(page.locator('#map-literacy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#map-board')).toContainText('Naming words');
  await expect(page.locator('#map-board')).toContainText('Active and passive');
  await expect(page.locator('#map-board')).toContainText('Colons');
  await expect(page.locator('#map-board')).toContainText('Semicolons');
  await expect(page.locator('#map-board')).toContainText('The subjunctive');

  await page.locator('#btn-map-back').click();
  await expect(page.locator('#start-screen')).toBeVisible();
  await expect(page.locator('#map-screen')).toBeHidden();
  assertNoErrors();
});
