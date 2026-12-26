import { expect } from '@playwright/test';
import { skillById } from '../../js/skills.js';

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

const ROUND_SKILL = {
  numeracy: {
    1: ['numeracy-calculate-y1', 'num-y1-take-away'],
    2: ['numeracy-number-y2', 'num-y2-steps'],
    3: ['numeracy-calculate-y3', 'num-y3-signs'],
    4: ['numeracy-calculate-y4', 'num-y4-share'],
    5: ['numeracy-calculate-y5', 'num-y5-order'],
  },
  literacy: {
    1: ['literacy-word-y1', 'lit-y1-noun'],
    2: ['literacy-word-y2', 'lit-y2-adjective'],
    3: ['literacy-sentence-y3', 'lit-y3-article'],
    4: ['literacy-sentence-y4', 'lit-y4-pronoun'],
    5: ['literacy-sentence-y5', 'lit-y5-modal'],
  },
};

function ancestorIds(id) {
  const seen = new Set();
  const walk = (current) => {
    for (const pre of skillById(current).prerequisites) {
      if (seen.has(pre)) continue;
      seen.add(pre);
      walk(pre);
    }
  };
  walk(id);
  return [...seen];
}

export async function startRound(page, subject, grade) {
  const pair = ROUND_SKILL[subject]?.[grade];
  if (!pair) throw new Error(`No round skill for ${subject} year ${grade}`);
  const [region, skillId] = pair;
  await openHome(page);
  await page.evaluate(({ id, prereqs }) => {
    const iso = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    const now = new Date();
    const today = iso(now);
    const due = new Date(now);
    due.setDate(due.getDate() + 40);
    let progress = { version: 1, bagMigrated: true, placementYears: {}, skills: {} };
    try {
      const raw = localStorage.getItem('futureminds.progress.v1');
      if (raw) progress = JSON.parse(raw);
    } catch {
      progress = { version: 1, bagMigrated: true, placementYears: {}, skills: {} };
    }
    if (!progress.skills || typeof progress.skills !== 'object') progress.skills = {};
    const record = {
      credits: [
        { session: 'round-a', day: '2020-01-01' },
        { session: 'round-b', day: '2020-01-02' },
        { session: 'round-c', day: '2020-01-03' },
      ],
      masteredOn: '2020-01-03',
      intervalDays: 60,
      dueOn: iso(due),
    };
    for (const pre of prereqs) progress.skills[pre] = record;
    localStorage.setItem('futureminds.progress.v1', JSON.stringify(progress));
    let hints = { version: 1, skills: {} };
    try {
      const raw = localStorage.getItem('futureminds.hints.v1');
      if (raw) hints = JSON.parse(raw);
    } catch {
      hints = { version: 1, skills: {} };
    }
    if (!hints.skills || typeof hints.skills !== 'object') hints.skills = {};
    hints.version = 1;
    hints.skills[id] = {
      hintCount: 0,
      maxLevel: 0,
      exampleOn: today,
      phase: 'independent',
      hidden: 0,
    };
    localStorage.setItem('futureminds.hints.v1', JSON.stringify(hints));
  }, { id: skillId, prereqs: ancestorIds(skillId) });
  await page.reload();
  await page.locator(`#land-${subject}`).click();
  await expect(page.locator('#map-screen')).toBeVisible();
  const listFirst = (await page.locator('#view-list').getAttribute('aria-pressed')) === 'true';
  if (listFirst) {
    await page.locator(`#map-board button[data-skill="${skillId}"]`).click();
  } else {
    await page.locator(`.region-pin[data-region="${region}"]`).click();
    await page.locator(`#region-skills button[data-skill="${skillId}"]`).click();
  }
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#question-text')).not.toHaveText('Loading question...');
  await expect.poll(async () => {
    const typed = await page.locator('#options-container .typed-input').count();
    const choices = await page.locator('#options-container .btn-option').count();
    return typed === 1 || choices === 4;
  }).toBe(true);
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
  const typed = page.locator('#options-container .typed-input');
  if (await typed.count()) {
    const correct = await page.evaluate(() => currentState.currentQuestion.correct);
    await typed.fill(String(correct));
    await typed.press('Enter');
    return correct;
  }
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
  const typed = page.locator('#mission-options .typed-input');
  if (await typed.count()) {
    const correct = await page.evaluate(() => String(missionState.question.correct));
    await typed.fill(correct);
    await typed.press('Enter');
  } else {
    const correct = await page.evaluate(() => String(missionState.question.correct));
    const index = await page.locator('#mission-options .btn-option').evaluateAll((buttons, key) => {
      return buttons.findIndex((button) => button.getAttribute('data-choice') === key);
    }, correct);
    if (index < 0) throw new Error(`Missing correct choice ${correct}`);
    await page.keyboard.press(String(index + 1));
  }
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

export async function resetDevice(page) {
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('futureminds.')) localStorage.removeItem(key);
    }
  });
  await page.reload();
}

export async function finishPlacementPerfect(page) {
  await openHome(page);
  await resetDevice(page);
  await page.locator('#btn-hero').click();
  await page.locator('#btn-place-numeracy').click();
  await page.locator('#btn-place-middle').click();
  await expect(page.locator('#placement-question')).toBeFocused();
  for (let guard = 0; guard < 20; guard += 1) {
    if (await page.locator('#placement-result').isVisible()) return;
    await answerPlacementCorrectly(page);
  }
  await expect(page.locator('#placement-result')).toBeVisible();
}

export async function seedFamily(page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('futureminds.family.seeded') === '1') return;
    sessionStorage.setItem('futureminds.family.seeded', '1');
    const iso = (offset) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    const days = [-4, -3, -2].map(iso);
    localStorage.setItem('futureminds.progress.v1', JSON.stringify({
      version: 1,
      bagMigrated: true,
      placementYears: { numeracy: 2 },
      skills: {
        'num-y1-take-away': {
          credits: days.map((day, index) => ({ session: `seed-${index}`, day })),
          masteredOn: days[2],
          intervalDays: 1,
          dueOn: iso(0),
        },
        'lit-y1-noun': {
          credits: [{ session: 'noun-1', day: days[0] }],
          masteredOn: null,
          intervalDays: 1,
          dueOn: null,
        },
      },
    }));
    localStorage.setItem('futureminds.hints.v1', JSON.stringify({
      version: 1,
      skills: {
        'num-y1-take-away': { hintCount: 4, maxLevel: 3, exampleOn: days[1], phase: 'independent', hidden: 0 },
        'lit-y1-noun': { hintCount: 1, maxLevel: 1, exampleOn: null, phase: 'independent', hidden: 0 },
      },
    }));
    localStorage.setItem('futureminds.placement.v1', JSON.stringify({
      version: 1,
      introSeen: true,
      subjects: { numeracy: { placedYear: 2, source: 'warmup', startYear: 4, takenOn: days[2] } },
    }));
    localStorage.setItem('futureminds.missions.v1', JSON.stringify({
      version: 1,
      completed: { 'noor-notice': { on: days[1], choices: [{ step: 3, choiceId: 'look' }] } },
      badges: { curiosity: { on: days[1], missionId: 'noor-notice' } },
    }));
    localStorage.setItem('futureminds.visits.v1', JSON.stringify({
      version: 1,
      days: { [iso(0)]: 1, [iso(-1)]: 2 },
    }));
  });
}

export async function openFamily(page) {
  await openHome(page);
  await page.locator('#link-family').click();
  await expect(page.locator('#family-overlay')).toBeVisible();
  await page.locator('#family-answer').fill('96');
  await page.locator('#family-form button[type="submit"]').click();
  await expect(page.locator('#family-screen')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.id)).toBe('family-title');
}

export async function answerWrong(page) {
  const correct = await page.evaluate(() => currentState.currentQuestion.correct);
  return clickEnabled(page, (choice) => choice !== String(correct));
}
