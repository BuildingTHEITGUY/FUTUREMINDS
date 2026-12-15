import { expect, test } from '@playwright/test';
import { answerCorrectly, answerWrong, openHome, showSkillList, startRound, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

async function openSkill(page, skillId, subject = 'numeracy') {
  await openHome(page);
  await page.locator('#btn-map').click();
  if (subject === 'literacy') await page.locator('#map-literacy').click();
  await showSkillList(page);
  const skill = page.locator(`#map-board button[data-skill="${skillId}"]`);
  await skill.scrollIntoViewIfNeeded();
  await skill.click({ position: { x: 24, y: 16 } });
  await expect(page.locator('#game-screen')).toBeVisible();
}

async function leaveExample(page) {
  await expect(page.locator('#worked-kicker')).toContainText('Worked example');
  for (let guard = 0; guard < 6; guard += 1) {
    if (await page.locator('#options-container .btn-option').count() === 4) return;
    await page.locator('#btn-next').focus();
    await expect(page.locator('#btn-next')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('#options-container .btn-option')).toHaveCount(4);
}

test('a mentor walks a new skill, then fades the last steps', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openSkill(page, 'num-y1-take-away');
  await expect(page.locator('#mentor-speech')).toContainText('walk through one together');
  await expect(page.locator('#btn-hint')).toBeHidden();
  const problem = await page.locator('#question-text').innerText();
  await page.locator('#btn-next').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.worked-step')).toHaveCount(1);
  await expect(page.locator('#scaffold-live')).not.toHaveText('');
  await leaveExample(page);
  await expect(page.locator('#question-text')).not.toHaveText(problem);
  await expect(page.locator('#worked-kicker')).toContainText('last step');
  await expect(page.locator('.worked-step').first()).toBeVisible();
  await answerCorrectly(page);
  await expect(page.locator('#score-display')).toHaveText('Score: 10');
  await expect.poll(async () => page.locator('#worked-kicker').innerText()).toContain('last two');
  assertNoErrors();
});

test('a missed faded step restores one step on the next item', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openSkill(page, 'num-y1-take-away');
  await leaveExample(page);
  await expect(page.locator('#worked-kicker')).toContainText('last step');
  await answerWrong(page);
  await expect(page.locator('#feedback')).toContainText("That's part of learning");
  await answerWrong(page);
  await page.locator('#btn-next').click();
  await expect(page.locator('#game-screen')).toHaveAttribute('data-mode', 'example');
  await expect(page.locator('#worked-kicker')).toContainText('Worked example');
  assertNoErrors();
});

test('the hint ladder stores depth and still credits a careful try', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openSkill(page, 'lit-y1-verb', 'literacy');
  await leaveExample(page);
  await page.locator('#btn-hint').click();
  await expect(page.locator('.hint-rung')).toContainText('Hint 1');
  await page.locator('#btn-hint').click();
  await expect(page.locator('.hint-rung')).toHaveCount(2);
  await page.locator('#btn-hint').click();
  await expect(page.locator('#btn-hint')).toBeDisabled();
  await expect(page.locator('#mentor-speech')).toContainText('strong move');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.hints.v1')));
  expect(saved.version).toBe(1);
  expect(saved.skills['lit-y1-verb']).toMatchObject({ hintCount: 3, maxLevel: 3 });
  const answer = await page.evaluate(() => currentState.currentQuestion.correct);
  for (const rung of await page.locator('.hint-rung').allInnerTexts()) {
    expect(rung.trim()).not.toBe(String(answer));
  }
  await answerCorrectly(page);
  await expect(page.locator('#mentor-speech')).toContainText('still counts');
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.progress.v1')));
  expect(progress.skills['lit-y1-verb'].credits[0].weight).toBe(0.5);
  assertNoErrors();
});

test('a long pause offers a hint without opening it', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.clock.install({ time: new Date('2026-12-14T12:00:00Z') });
  await startRound(page, 'literacy', '3');
  await expect(page.locator('#btn-hint')).toBeVisible();
  await expect(page.locator('#hint-offer')).toHaveText('');
  await page.clock.fastForward(45000);
  await expect(page.locator('#hint-offer')).toContainText('I need a hint');
  await expect(page.locator('.hint-rung')).toHaveCount(0);
  assertNoErrors();
});
