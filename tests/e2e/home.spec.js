import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openHome, trackErrors } from './helpers.js';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const VIEWPORTS = [
  [390, 844],
  [820, 1180],
  [1180, 820],
  [1440, 900],
];

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(15000);
});

function visibleChoices(page) {
  return page.locator('#subject-screen .home-hero button:not(.btn-listen), #subject-screen .land-grid button, #subject-screen .home-more button');
}

test('a first visit has one start button and hides grown-up items', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await expect(page.locator('#btn-hero')).toHaveText(/Start your adventure/);
  await expect(page.locator('#home-speech')).toHaveText('Hi! Ready to explore?');
  await expect(page.locator('#you-home svg')).toBeVisible();
  await expect(page.locator('#home-mentor svg')).toBeVisible();
  await expect(page.locator('#home-more')).toBeHidden();

  const shown = [];
  const choices = visibleChoices(page);
  const count = await choices.count();
  for (let index = 0; index < count; index += 1) {
    if (await choices.nth(index).isVisible()) shown.push((await choices.nth(index).innerText()).replace(/\s+/g, ' ').trim());
  }
  expect(shown.length).toBeLessThanOrEqual(4);
  expect(shown).toEqual([
    'Start your adventure',
    expect.stringMatching(/Number Wilds/),
    expect.stringMatching(/Grammar Coast/),
  ]);

  const home = page.locator('#subject-screen');
  await expect(home).not.toContainText('set a starting year');
  await expect(home).not.toContainText('Dedicated with boundless love');
  await expect(home).not.toContainText('Choose your path');
  await expect(home).not.toContainText('Numeracy (Math');
  await expect(home).not.toContainText(/Grade \d/);

  await page.locator('#btn-hero').click();
  await expect(page.locator('#placement-screen')).toBeVisible();
  await expect(page.locator('#placement-choose-title')).toBeFocused();
  assertNoErrors();
});

test('a returning child continues the next skill', async ({ page }) => {
  const assertNoErrors = trackErrors(page);
  await page.addInitScript(() => {
    const iso = (offset) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    const days = [-3, -2, -1].map(iso);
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
      },
    }));
    localStorage.setItem('futureminds.placement.v1', JSON.stringify({
      version: 1,
      introSeen: true,
      subjects: { numeracy: { placedYear: 2, source: 'warmup', startYear: 4, takenOn: days[2] } },
    }));
  });
  await openHome(page);
  await expect(page.locator('#btn-hero')).toHaveText(/Continue: Take away/);
  await expect(page.locator('#btn-hero')).toHaveAttribute('data-reason', 'review');
  await expect(page.locator('#land-numeracy .review-badge')).toBeVisible();
  await expect(page.locator('#land-numeracy .review-badge')).toHaveText('Review ready');
  await expect(page.locator('#land-literacy .review-badge')).toBeHidden();
  await expect(page.locator('#land-numeracy .ring-count')).toHaveText(/\d+ of \d+/);
  await expect(page.locator('#home-more')).toBeVisible();
  await expect(page.locator('#btn-missions')).toBeVisible();
  await expect(page.locator('#btn-look')).toBeVisible();
  await expect(page.locator('#btn-rewards')).toBeVisible();

  const home = page.locator('#subject-screen');
  await expect(home).not.toContainText('set a starting year');
  await expect(home).not.toContainText('Dedicated with boundless love');

  await page.locator('#btn-hero').click();
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#skill-label')).toContainText('Take away');
  assertNoErrors();
});

test('home layout and axe hold at four viewports', async ({ page }) => {
  test.setTimeout(120000);
  const assertNoErrors = trackErrors(page);
  for (const [width, height] of VIEWPORTS) {
    await page.setViewportSize({ width, height });
    await openHome(page);
    const hero = await page.locator('.home-hero').boundingBox();
    const lands = await page.locator('.land-grid').boundingBox();
    const button = await page.locator('#btn-hero').boundingBox();
    const app = await page.locator('#app').boundingBox();
    expect(button.height, `${width}x${height} hero`).toBeGreaterThanOrEqual(72);
    expect(app.width, `${width}x${height} width`).toBeLessThanOrEqual(960);
    if (width < 600) {
      expect(lands.y, `${width} stacked`).toBeGreaterThan(hero.y + hero.height - 4);
      expect(button.width, `${width} full width`).toBeGreaterThan(hero.width * 0.9);
    } else {
      expect(lands.x, `${width} lands on the right`).toBeGreaterThan(hero.x + 40);
      expect(Math.abs(lands.y - hero.y), `${width} aligned`).toBeLessThan(48);
    }
    if (width >= 1100) expect(app.width).toBeGreaterThan(900);
    const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
    expect(results.violations, `${width}x${height}`).toEqual([]);
    await page.screenshot({ path: `test-results/home-${width}x${height}.png`, fullPage: true });
  }
  assertNoErrors();
});
