import { expect, test } from '@playwright/test';
import { openFamily, openHome, seedFamily, trackErrors } from './helpers.js';

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(15000);
});

test('the grown-up link uses the multiplication gate and says it is not a lock', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await seedFamily(page);
  await openHome(page);
  const link = page.locator('#link-family');
  await link.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#family-overlay');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#family-gate-note')).toContainText('not a security lock');
  await expect(page.locator('#family-answer')).toBeFocused();
  await expect(page.locator('#page')).toHaveAttribute('inert', '');

  await page.keyboard.type('95');
  await page.keyboard.press('Enter');
  await expect(page.locator('#family-gate-feedback')).toContainText('does not open');
  await expect(page.locator('#family-answer')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#family-screen')).toBeHidden();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
  await expect(page.locator('#page')).not.toHaveAttribute('inert', '');

  await page.keyboard.press('Enter');
  await page.locator('#family-answer').fill('96');
  await page.keyboard.press('Enter');
  await expect(page.locator('#family-title')).toBeFocused();
  await expect(page.locator('#family-boundary')).toContainText('not a security lock');
  await expect(page.locator('#family-boundary')).toContainText('do not give a grade');
  await expect(page.locator('#family-next [data-skill="num-y1-take-away"]')).toContainText('Take away');
  await expect(page.locator('#family-starters [data-virtue="curiosity"]')).toContainText('Look closely');
  await expect(page.locator('#family-starters')).toContainText('Jubilee Centre');
  await expect(page.locator('#family-starters')).toContainText('CASEL');
  await expect(page.locator('#family-missions [data-mission="noor-notice"]')).toContainText('no single right answer');
  await expect(page.locator('#family-privacy')).toContainText('Nothing is sent to a server');
  await expect(page.locator('#family-weekly table')).toContainText('Sessions');
  await expect(page.locator('#family-strands table caption')).toHaveText('Skills by strand and year');

  await page.keyboard.press('Escape');
  await expect(page.locator('#subject-screen')).toBeVisible();
  await expect(page.locator('#home-title')).toBeFocused();
  assertNoErrors();
});

test('the weekly card prints and the data controls stay on the screen', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await seedFamily(page);
  await openFamily(page);
  await page.evaluate(() => {
    window.__printed = 0;
    window.print = () => {
      window.__printed += 1;
    };
  });
  await page.locator('#btn-family-print').click();
  expect(await page.evaluate(() => window.__printed)).toBe(1);

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#family-weekly')).toBeVisible();
  await expect(page.locator('#family-print-title')).toBeVisible();
  await expect(page.locator('#family-data')).toBeHidden();
  await expect(page.locator('#btn-family-print')).toBeHidden();
  await expect(page.locator('#family-going')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(page.locator('#btn-family-export')).toBeVisible();
  await expect(page.locator('#family-import')).toBeVisible();
  await expect(page.locator('#btn-family-reset')).toBeVisible();
  assertNoErrors();
});

test('export, import, and reset keep mastery on this device only', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await seedFamily(page);
  await openFamily(page);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#btn-family-export').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^futureminds-\d{4}-\d{2}-\d{2}\.json$/);
  const text = await download.path().then(async (file) => {
    const fs = await import('node:fs');
    return fs.readFileSync(file, 'utf8');
  });
  const exported = JSON.parse(text);
  expect(exported.app).toBe('futureminds');
  expect(exported.stores['futureminds.progress.v1'].skills['num-y1-take-away'].credits).toHaveLength(3);
  expect(exported.stores['futureminds.missions.v1'].completed['noor-notice'].choices[0].choiceId).toBe('look');
  await expect(page.locator('#family-status')).toContainText('not uploaded');

  await page.locator('#family-import').setInputFiles({
    name: 'not-ours.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"stores":{"futureminds.progress.v1":{"version":2}}}'),
  });
  await expect(page.locator('#family-status')).toContainText('Nothing was changed');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.progress.v1')).skills['num-y1-take-away'].credits.length)).toBe(3);

  const incoming = {
    app: 'futureminds',
    version: 1,
    stores: {
      'futureminds.progress.v1': {
        version: 1,
        bagMigrated: true,
        placementYears: { numeracy: 1 },
        skills: {
          'num-y1-take-away': {
            credits: [
              { session: 'seed-0', day: '2020-01-01', weight: 0.5 },
              { session: 'seed-1', day: '2020-01-02', weight: 0.5 },
              { session: 'seed-2', day: '2020-01-03', weight: 0.5 },
            ],
            masteredOn: '2020-01-03',
            intervalDays: 1,
            dueOn: '2020-01-04',
          },
          'lit-y1-noun': {
            credits: [
              { session: 'noun-a', day: '2020-02-01' },
              { session: 'noun-b', day: '2020-02-02' },
              { session: 'noun-c', day: '2020-02-03' },
            ],
            masteredOn: '2020-02-03',
            intervalDays: 1,
            dueOn: '2020-02-04',
          },
        },
      },
    },
  };
  await page.locator('#family-import').setInputFiles({
    name: 'futureminds-other.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(incoming)),
  });
  await expect(page.locator('#btn-family-import')).toBeEnabled();
  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.locator('#btn-family-import').click();
  await navigation;
  await expect(page.locator('#family-flash')).toContainText('Mastery already here was kept');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.progress.v1')));
  expect(after.skills['num-y1-take-away'].credits).toHaveLength(3);
  expect(after.skills['num-y1-take-away'].credits.every((credit) => credit.weight == null)).toBe(true);
  expect(after.skills['num-y1-take-away'].intervalDays).toBe(1);
  expect(after.skills['lit-y1-noun'].credits).toHaveLength(4);
  expect(after.placementYears.numeracy).toBe(2);

  await page.locator('#link-family').click();
  await page.locator('#family-answer').fill('96');
  await page.locator('#family-form button[type="submit"]').click();
  await page.locator('#btn-family-reset').click();
  const reset = page.locator('#family-reset');
  await expect(reset).toBeVisible();
  await expect(page.locator('#btn-family-reset-cancel')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-family-reset-confirm')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#btn-family-reset-cancel')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(reset).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('futureminds.progress.v1'))).toBeTruthy();

  await page.locator('#btn-family-reset').click();
  const erased = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.locator('#btn-family-reset-confirm').click();
  await erased;
  await expect(page.locator('#family-flash')).toContainText('erased');
  const cleared = await page.evaluate(() => JSON.parse(localStorage.getItem('futureminds.progress.v1')));
  expect(cleared.skills).toEqual({});
  expect(await page.evaluate(() => localStorage.getItem('futureminds.missions.v1'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('futureminds.hints.v1'))).toBeNull();
  assertNoErrors();
});

test('the dashboard fits a narrow screen and still has the session table', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFamily(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openFamily(page);
  const button = await page.locator('#btn-family-export').boundingBox();
  expect(button.height).toBeGreaterThanOrEqual(44);
  expect(button.width).toBeGreaterThanOrEqual(44);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  expect(overflow).toBe(true);
  await expect(page.locator('#family-weekly table tbody tr')).toHaveCount(7);
  assertNoErrors();
});
