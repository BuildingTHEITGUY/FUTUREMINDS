import { expect } from '@playwright/test';

export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return () => expect(errors).toEqual([]);
}

export async function openHome(page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
}

export async function showSkillList(page) {
  const list = page.locator('#view-list');
  if ((await list.getAttribute('aria-pressed')) !== 'true') await list.click();
  await expect(page.locator('#map-board')).toBeVisible();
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

export async function openMission(page, id = 'noor-notice') {
  await openHome(page);
  await page.locator('#btn-missions').click();
  await expect(page.locator('#missions-screen')).toBeVisible();
  const card = page.locator(`#mission-list button[data-mission="${id}"]`);
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mission-screen')).toBeVisible();
  await expect(page.locator('#mission-question')).toBeFocused();
}

export async function answerMissionStep(page) {
  const kind = await page.evaluate(() => missionState.step && missionState.step.type);
  if (kind === 'reflect') {
    await page.keyboard.press('1');
    await expect(page.locator('#btn-mission-next')).toBeFocused();
    const note = page.locator('#mission-feedback');
    await expect(note).not.toHaveText('');
    await expect(note).not.toContainText(/wrong|incorrect|not quite/i);
    await page.keyboard.press('Enter');
    return;
  }
  const before = await page.locator('#mission-step-label').innerText();
  const correct = await page.evaluate(() => String(missionState.question.correct));
  const index = await page.locator('#mission-options .btn-option').evaluateAll((buttons, key) => {
    return buttons.findIndex((button) => button.getAttribute('data-choice') === key);
  }, correct);
  if (index < 0) throw new Error(`Missing correct choice ${correct}`);
  await page.keyboard.press(String(index + 1));
  await expect.poll(async () => {
    if (await page.locator('#mission-overlay').isVisible()) return 'done';
    const label = await page.locator('#mission-step-label').innerText();
    return label !== before ? 'next' : '';
  }).not.toBe('');
}

export async function playUntil(page, type, id = 'noor-notice') {
  await openMission(page, id);
  for (let guard = 0; guard < 8; guard += 1) {
    const kind = await page.evaluate(() => missionState.step && missionState.step.type);
    if (kind === type) return;
    await answerMissionStep(page);
  }
  throw new Error(`Did not reach ${type}`);
}

export async function finishMissionWithKeyboard(page, id = 'noor-notice') {
  await openMission(page, id);
  for (let guard = 0; guard < 8; guard += 1) {
    if (await page.locator('#mission-overlay').isVisible()) return;
    await expect(page.locator('#mission-question')).toBeFocused();
    await answerMissionStep(page);
  }
  await expect(page.locator('#mission-overlay')).toBeVisible();
}

export async function answerPlacementCorrectly(page) {
  await expect(page.locator('#placement-question')).toBeFocused();
  const before = await page.locator('#placement-question').innerText();
  const correct = await page.evaluate(() => String(placementState.question.correct));
  const index = await page.locator('#placement-options .btn-option').evaluateAll((buttons, key) => {
    return buttons.findIndex((button) => button.getAttribute('data-choice') === key);
  }, correct);
  if (index < 0) throw new Error(`Missing placement choice for ${correct}`);
  await page.keyboard.press(String(index + 1));
  await expect.poll(async () => {
    if (await page.locator('#placement-result').isVisible()) return 'done';
    const text = await page.locator('#placement-question').innerText();
    const focused = await page.locator('#placement-question').evaluate((node) => node === document.activeElement);
    if (text !== before && focused) return 'next';
    return '';
  }).not.toBe('');
}

export async function finishPlacementPerfect(page) {
  await openHome(page);
  await page.locator('#btn-placement').click();
  await page.locator('#btn-place-numeracy').click();
  await page.locator('#btn-place-middle').click();
  await expect(page.locator('#placement-question')).toBeFocused();
  for (let guard = 0; guard < 20; guard += 1) {
    if (await page.locator('#placement-result').isVisible()) return;
    await answerPlacementCorrectly(page);
  }
  await expect(page.locator('#placement-result')).toBeVisible();
}

export async function answerWrong(page) {
  const correct = await page.evaluate(() => currentState.currentQuestion.correct);
  return clickEnabled(page, (choice) => choice !== String(correct));
}
