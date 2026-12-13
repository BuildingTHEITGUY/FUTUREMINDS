import { expect, test } from '@playwright/test';
import { answerPlacementCorrectly, openHome, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(15000);
});

test('a keyboard warm-up finds a starting point and the map shows it', async ({ page }) => {
  test.setTimeout(60000);
  const assertNoErrors = trackErrors(page);
  await openHome(page);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-placement')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#placement-choose-title')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-place-numeracy')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#placement-start-title')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-place-middle')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#placement-question')).toBeFocused();
  const ring = await page.locator('#placement-question').evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(ring.style).not.toBe('none');
  expect(ring.width).toBeGreaterThanOrEqual(3);
  await expect(page.locator('#placement-ask')).not.toContainText('Hint:');
  await expect(page.locator('#score-display')).toBeHidden();

  for (let guard = 0; guard < 20; guard += 1) {
    if (await page.locator('#placement-result').isVisible()) break;
    await answerPlacementCorrectly(page);
  }

  await expect(page.locator('#placement-result-title')).toBeFocused();
  await expect(page.locator('#placement-result-title')).toHaveText("Here's where your adventure starts");
  await expect(page.locator('#placement-result-lead')).toContainText('Year 8');
  await expect(page.locator('#placement-result')).not.toContainText(/score|fail|passed|incorrect/i);

  const saved = await page.evaluate(() => ({
    placement: JSON.parse(localStorage.getItem('futureminds.placement.v1')),
    progress: JSON.parse(localStorage.getItem('futureminds.progress.v1')),
  }));
  expect(saved.placement.version).toBe(1);
  expect(saved.placement.subjects.numeracy.placedYear).toBe(8);
  expect(saved.progress.version).toBe(1);
  expect(saved.progress.placementYears.numeracy).toBe(8);

  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-placement-map')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#map-screen')).toBeVisible();
  await expect(page.locator('#map-year-numeracy-8')).toBeFocused();
  const next = page.locator('#map-board button[data-skill="num-y8-equations"]');
  await expect(next).toHaveAttribute('data-status', 'learning');
  await expect(next).toHaveAttribute('data-recommended', 'true');
  await expect(next).toContainText('A good next step');
  await expect(page.locator('#map-board button[data-skill="num-y1-take-away"]')).toHaveAttribute('data-status', 'mastered');
  await expect(page.locator('#map-legend-next')).toBeVisible();
  assertNoErrors();
});

test('not sure yet moves on without penalty words', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#btn-placement').click();
  await page.locator('#btn-place-numeracy').click();
  await page.locator('#btn-place-middle').click();
  await expect(page.locator('#placement-question')).toBeFocused();

  await page.locator('#btn-placement-unsure').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#placement-feedback')).toContainText("That's okay");
  await expect(page.locator('#placement-feedback')).not.toContainText(/wrong|fail|incorrect|hint/i);
  await expect(page.locator('#placement-question')).toBeFocused();

  await page.locator('#btn-placement-quit').click();
  await expect(page.locator('#subject-screen')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.placement.v1')));
  expect(saved.subjects.numeracy).toBeUndefined();
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.progress.v1')));
  expect(progress.skills).toEqual({});
  assertNoErrors();
});

test('a grown-up can set the year, and grade buttons still start a round', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#btn-adult').click();
  const dialog = page.locator('#adult-overlay');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#page')).toHaveAttribute('inert', '');
  await expect(page.locator('#adult-answer')).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#btn-adult-cancel')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#adult-answer')).toBeFocused();

  await page.keyboard.type('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('#adult-feedback')).toContainText('does not open');
  await expect(dialog).toBeVisible();

  await page.locator('#adult-answer').fill('96');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-adult-subject="numeracy"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-adult-subject="literacy"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-adult-year="1"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-adult-year="2"]')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('#placement-result-lead')).toContainText('Year 2');
  await expect(page.locator('#placement-result-lead')).toContainText('grown-up');
  await page.locator('#btn-placement-map').click();
  await expect(page.locator('#map-literacy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#map-board button[data-skill="lit-y2-adjective"]')).toContainText('A good next step');
  await expect(page.locator('#map-board button[data-skill="lit-y1-noun"]')).toHaveAttribute('data-status', 'mastered');
  await expect(page.locator('#map-board button[data-skill="lit-y5-modal"]')).toHaveAttribute('data-status', 'locked');

  await page.locator('#btn-map-back').click();
  await expect(page.locator('#subject-screen')).toBeVisible();
  await page.locator('#subject-screen button[data-subject="numeracy"]').click();
  await page.locator('#start-screen button[data-grade="3"]').click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#options-container .btn-option')).toHaveCount(4);
  await expect(page.locator('#question-text')).toBeFocused();
  assertNoErrors();
});

test('the grade screen can open the warm-up for the subject already chosen', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#subject-screen button[data-subject="literacy"]').click();
  await expect(page.locator('#start-screen button[data-grade="1"]')).toBeVisible();
  await page.locator('#btn-placement-grades').click();
  await expect(page.locator('#placement-screen')).toBeVisible();
  await expect(page.locator('#placement-choose')).toBeHidden();
  await expect(page.locator('#placement-start-title')).toBeFocused();
  await expect(page.locator('#placement-kicker')).toHaveText('English grammar');
  await page.locator('#btn-placement-quit').click();
  await expect(page.locator('#start-screen')).toBeVisible();
  await page.locator('#start-screen button[data-grade="2"]').click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#game-heading')).toContainText('Grade 2');
  assertNoErrors();
});
