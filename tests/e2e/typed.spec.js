import { expect, test } from '@playwright/test';
import { openHome, trackErrors } from './helpers.js';

async function openTypedSkill(page, skillId) {
  await openHome(page);
  await page.evaluate(({ id }) => {
    const iso = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    const today = iso(new Date());
    const record = {
      credits: [
        { session: 'round-a', day: '2020-01-01' },
        { session: 'round-b', day: '2020-01-02' },
        { session: 'round-c', day: '2020-01-03' },
      ],
      masteredOn: '2020-01-03',
      intervalDays: 60,
      dueOn: '2099-01-01',
    };
    localStorage.setItem('futureminds.progress.v1', JSON.stringify({
      version: 1,
      bagMigrated: true,
      placementYears: {},
      skills: {
        'num-y1-take-away': record,
        'num-y2-steps': record,
        'num-y3-signs': record,
        'num-y4-share': record,
      },
    }));
    localStorage.setItem('futureminds.hints.v1', JSON.stringify({
      version: 1,
      skills: { [id]: { hintCount: 0, maxLevel: 0, exampleOn: today, phase: 'independent', hidden: 0 } },
    }));
  }, { id: skillId });
  await page.reload();
  await page.locator('#land-numeracy').click();
  await page.locator('#view-list').click();
  const skill = page.locator(`#map-board button[data-skill="${skillId}"]`);
  await skill.scrollIntoViewIfNeeded();
  await skill.click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#skill-label')).toContainText('Multiply before you add');
  for (let guard = 0; guard < 80; guard += 1) {
    if (await page.locator('#meme-overlay').isVisible()) {
      await page.locator('#btn-continue').click();
      continue;
    }
    if (await page.locator('#options-container .typed-input').count()) return;
    const next = page.locator('#btn-next');
    if (await next.isVisible()) {
      await next.click();
      continue;
    }
    const question = await page.evaluate(() => window.currentState?.currentQuestion || null);
    if (!question) {
      await page.waitForTimeout(200);
      continue;
    }
    if (question.type === 'typed') return;
    const button = page.locator(`#options-container .btn-option[data-choice="${question.correct}"]`);
    if (await button.count()) await button.click();
    await page.waitForTimeout(1100);
  }
  throw new Error('Did not reach a typed question');
}

test('a typed answer accepts a forgiving number, rejects a wrong one, and submits with Enter', async ({ page }) => {
  test.setTimeout(60000);
  const assertNoErrors = trackErrors(page);
  await openTypedSkill(page, 'num-y5-order');
  const input = page.locator('#practice-typed-answer');
  await expect(page.locator('label[for="practice-typed-answer"]')).toHaveText('Your answer');
  await expect(input).toHaveAttribute('inputmode', /decimal|numeric/);
  await input.focus();
  await expect(input).toBeFocused();

  const correct = await page.evaluate(() => String(currentState.currentQuestion.correct));
  await input.fill(` ${correct} `);
  await input.press('Enter');
  await expect(page.locator('#feedback')).toContainText('Correct');

  await openTypedSkill(page, 'num-y5-order');
  const again = page.locator('#practice-typed-answer');
  await again.fill('not-the-answer');
  await again.press('Enter');
  await expect(page.locator('#feedback')).toContainText('Not quite');
  await again.fill('still-wrong');
  await page.locator('#options-container .typed-check').click();
  await expect(page.locator('#feedback')).toContainText('The answer is');
  await expect(page.locator('#btn-next')).toBeVisible();
  assertNoErrors();
});

test('the adventure map shows the new maths strands and upper-year English skills', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#land-numeracy').click();
  await expect(page.locator('.strand-head', { hasText: 'Geometry' })).toBeVisible();
  await expect(page.locator('.strand-head', { hasText: 'Measure' })).toBeVisible();
  await expect(page.locator('.strand-head', { hasText: 'Money' })).toBeVisible();
  await expect(page.locator('.strand-head', { hasText: 'Data' })).toBeVisible();
  await page.locator('.region-pin[data-region="numeracy-geometry-y1"]').click();
  await expect(page.locator('#region-skills')).toContainText('Flat shapes');

  await page.locator('#btn-map-back').click();
  await page.locator('#land-literacy').click();
  await page.locator('#view-list').click();
  await expect(page.locator('#map-board')).toContainText('Paragraph links');
  await expect(page.locator('#map-board')).toContainText('Formal and informal');
  await expect(page.locator('#map-board')).toContainText('Precise wording');
  assertNoErrors();
});
