import { expect, test } from '@playwright/test';
import { openHome, showSkillList, startRound, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});

const SAVED_PLAYER = {
  progress: {
    version: 1,
    bagMigrated: true,
    placementYears: {},
    skills: {
      'num-y1-take-away': {
        credits: [
          { session: 's1', day: '2026-01-01' },
          { session: 's2', day: '2026-01-02' },
          { session: 's3', day: '2026-01-03' },
        ],
        masteredOn: '2026-01-03',
        intervalDays: 7,
        dueOn: '2026-12-01',
      },
    },
  },
  hints: {
    version: 1,
    skills: {
      'num-y1-take-away': { hintCount: 4, maxLevel: 2, exampleOn: '2026-01-02', phase: 'independent', hidden: 0 },
    },
  },
  missions: {
    version: 1,
    completed: { 'noor-notice': { on: '2026-01-04' } },
    badges: { curiosity: { on: '2026-01-04', missionId: 'noor-notice' } },
  },
};

test('the adventure map is keyboard navigable and does not lock a skill', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.locator('#land-numeracy').click();
  await expect(page.locator('#world-title')).toHaveText('Number Wilds');
  await expect(page.locator('.strand-head', { hasText: 'Fractions' })).toBeVisible();
  await expect(page.locator('.world-sky line').first()).toBeVisible();

  const start = page.locator('.region-pin[data-region="numeracy-number-y1"]');
  await start.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.region-pin[data-region="numeracy-calculate-y1"]')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.region-pin:focus')).not.toHaveAttribute('data-region', 'numeracy-calculate-y1');
  await page.keyboard.press('Enter');
  await expect(page.locator('#region-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#region-panel')).toBeHidden();

  await page.locator('.region-pin[data-region="numeracy-number-y2"]').click();
  const locked = page.locator('#region-skills button[data-status="locked"]').first();
  await expect(locked).toBeVisible();
  await expect(locked).not.toHaveAttribute('aria-disabled', 'true');
  await expect(locked).toContainText('You can still choose this');
  await locked.click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#you-game svg')).toBeVisible();
  assertNoErrors();
});

test('reduced motion opens the skill list, and the list still waits on earlier skills', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHome(page);
  await page.locator('#land-numeracy').click();
  await expect(page.locator('#view-list')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#world-wrap')).toBeHidden();
  await expect(page.locator('#map-board button[data-status="locked"]').first()).toHaveAttribute('aria-disabled', 'true');
  await showSkillList(page);
  await page.locator('#view-world').click();
  await expect(page.locator('.region-pin').first()).toBeVisible();
  assertNoErrors();
});

test('a child can build an inclusive look and see it beside a mentor', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('futureminds.progress.v1', JSON.stringify({
      version: 1,
      bagMigrated: true,
      placementYears: {},
      skills: {
        'num-y1-take-away': {
          credits: [{ session: 'look', day: '2026-01-01' }],
          masteredOn: null,
          intervalDays: 1,
          dueOn: null,
        },
      },
    }));
  });
  await openHome(page);
  await page.locator('#btn-look').click();
  await expect(page.locator('#look-title')).toBeFocused();
  await page.locator('input[name="skin"][value="oak"]').check();
  await page.locator('input[name="hair"][value="coils"]').check();
  await page.locator('input[name="cover"][value="hijab"]').check();
  await page.locator('input[name="glasses"][value="square"]').check();
  await page.locator('input[name="mobility"][value="wheelchair"]').check();
  await page.locator('input[name="bottom"][value="skirt"]').check();
  await expect(page.locator('#avatar-preview svg')).toHaveAttribute('data-mobility', 'wheelchair');
  await expect(page.locator('#avatar-preview svg')).toHaveAttribute('data-cover', 'hijab');
  await expect(page.locator('input[name="pin"][value="pin-star"]')).toHaveCount(0);
  await expect(page.locator('#avatar-form')).toContainText('Still growing: Cape');

  await page.locator('#btn-look-back').click();
  await page.reload();
  await page.locator('#btn-look').click();
  await expect(page.locator('input[name="mobility"][value="wheelchair"]')).toBeChecked();
  await expect(page.locator('input[name="cover"][value="hijab"]')).toBeChecked();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.avatar.v1')));
  expect(saved.skin).toBe('oak');
  expect(saved.mobility).toBe('wheelchair');
  expect(saved.cape).toBe(false);

  await startRound(page, 'numeracy', '1');
  await expect(page.locator('#you-game svg')).toHaveAttribute('data-cover', 'hijab');
  await expect(page.locator('#you-game svg')).toHaveAttribute('data-mobility', 'wheelchair');
  assertNoErrors();
});

test('existing practice backfills white-hat rewards the child can show or hide', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.addInitScript((saved) => {
    localStorage.setItem('futureminds.progress.v1', JSON.stringify(saved.progress));
    localStorage.setItem('futureminds.hints.v1', JSON.stringify(saved.hints));
    localStorage.setItem('futureminds.missions.v1', JSON.stringify(saved.missions));
  }, SAVED_PLAYER);
  await openHome(page);
  await page.locator('#btn-rewards').click();
  await expect(page.locator('#reward-earned')).toContainText('Sprouts');
  await expect(page.locator('#reward-earned')).toContainText('Lantern pin');
  await expect(page.locator('#reward-earned')).toContainText('Curiosity pin');
  await expect(page.locator('#reward-earned')).toContainText('Curiosity banner');
  await expect(page.locator('#rewards-screen')).not.toContainText(/loot|countdown|leaderboard|buy now|hurry/i);
  await expect(page.locator('#reward-growing')).toContainText('Still growing: Cape');

  await page.locator('#decor-map-sprouts').uncheck();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.rewards.v1')));
  expect(stored.version).toBe(1);
  expect(stored.decorOn['map-sprouts']).toBe(false);
  expect(stored.unlocked['pin-star'].source).toBe('mastery');

  await page.reload();
  await page.locator('#btn-rewards').click();
  await expect(page.locator('#decor-map-sprouts')).not.toBeChecked();
  await page.locator('#btn-rewards-back').click();
  await page.locator('#land-numeracy').click();
  await expect(page.locator('.world-sky [data-decor="map-sprouts"]')).toHaveCount(0);
  await page.locator('#btn-rewards-map').click();
  await page.locator('#decor-map-sprouts').check();
  await page.locator('#btn-rewards-back').click();
  await expect(page.locator('.world-sky [data-decor="map-sprouts"]').first()).toBeVisible();
  assertNoErrors();
});
