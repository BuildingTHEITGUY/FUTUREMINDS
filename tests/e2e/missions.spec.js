import { expect, test } from '@playwright/test';
import { finishMissionWithKeyboard, openHome, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

test('a child finishes a mission by keyboard and sees a character badge', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('futureminds.progress.v1', JSON.stringify({
      version: 1,
      bagMigrated: true,
      skills: {
        'lit-y1-noun': {
          credits: [{ session: 'keep-me', day: '2020-01-02' }],
          masteredOn: null,
          intervalDays: 1,
          dueOn: null,
        },
      },
    }));
  });

  await finishMissionWithKeyboard(page, 'noor-notice');
  const dialog = page.locator('#mission-overlay');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('role', 'dialog');
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#mission-done-title')).toHaveText('Curiosity badge');
  await expect(page.locator('#mission-done-text')).toContainText('curiosity grows');
  await expect(page.locator('#btn-mission-done')).toBeFocused();
  await expect(page.locator('#page')).toHaveAttribute('inert', '');

  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-mission-done')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#btn-mission-done')).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(dialog).toBeHidden();
  await expect(page.locator('#missions-screen')).toBeVisible();
  const badge = page.locator('#badge-shelf [data-virtue="curiosity"]');
  await expect(badge).toHaveAttribute('data-earned', 'true');
  await expect(badge).toContainText('Earned');
  await expect(badge).toContainText('careful looking');
  await expect(badge).toBeFocused();
  await expect(page.locator('#mission-list button[data-mission="noor-notice"]')).toContainText('Finished');

  const saved = await page.evaluate(() => ({
    missions: JSON.parse(localStorage.getItem('futureminds.missions.v1')),
    progress: JSON.parse(localStorage.getItem('futureminds.progress.v1')),
  }));
  expect(saved.missions.version).toBe(1);
  expect(saved.missions.badges.curiosity.missionId).toBe('noor-notice');
  expect(saved.missions.completed['noor-notice'].choices).toEqual([{ step: 3, choiceId: 'look' }]);
  expect(saved.progress.version).toBe(1);
  expect(saved.progress.skills['lit-y1-noun'].credits[0].session).toBe('keep-me');
  expect(saved.progress.skills['num-y1-take-away'].credits.length).toBeGreaterThan(0);

  await page.locator('#btn-missions-back').click();
  await page.locator('#land-numeracy').click();
  await expect(page.locator('#map-screen')).toBeVisible();
  await expect(page.locator('#map-badges [data-virtue="curiosity"]')).toHaveAttribute('data-earned', 'true');
  await expect(page.locator('#map-badges [data-virtue="kindness"]')).toHaveAttribute('data-earned', 'false');
  assertNoErrors();
});

test('the mission list shows every mentor before a badge is earned', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('futureminds.progress.v1', JSON.stringify({
      version: 1,
      bagMigrated: true,
      placementYears: {},
      skills: {
        'num-y1-take-away': {
          credits: [{ session: 'started', day: '2026-01-01' }],
          masteredOn: null,
          intervalDays: 1,
          dueOn: null,
        },
      },
    }));
  });
  await openHome(page);
  await page.locator('#btn-missions').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Leader missions' })).toBeVisible();
  await expect(page.locator('#mission-list .mission-card')).toHaveCount(7);
  await expect(page.locator('#badge-shelf [data-earned="false"]')).toHaveCount(7);
  await expect(page.locator('#mission-list')).toContainText('Noor');
  await expect(page.locator('#mission-list')).toContainText('Priya');
  await page.locator('#btn-missions-back').click();
  await expect(page.locator('#subject-screen')).toBeVisible();
  assertNoErrors();
});
