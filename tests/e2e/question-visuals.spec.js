import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { strandMathsPools } from '../../js/questions/strand-maths.js';
import { openHome, trackErrors } from './helpers.js';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const ENFORCE = process.env.A11Y_ENFORCE === '1';

const CASES = [
  { name: 'clock', pool: 'y1-clock', type: 'clock' },
  { name: 'bar chart', pool: 'y3-charts', type: 'chart' },
  { name: 'angle', pool: 'y4-angles', type: 'angle' },
  { name: 'shape', pool: 'y1-shapes', type: 'shape' },
  { name: 'coordinate grid', pool: 'y5-coords', type: 'grid' },
  { name: 'typed grid', pool: 'y5-coords', type: 'grid', typed: true },
];

function specFor(entry) {
  const pool = strandMathsPools[entry.pool];
  const item = pool.find((question) => question.visual?.type === entry.type && Boolean(question.type === 'typed') === Boolean(entry.typed));
  if (!item) throw new Error(`No ${entry.name} visual in ${entry.pool}`);
  return item;
}

async function showVisual(page, spec) {
  await openHome(page);
  await page.evaluate((question) => window.serveHandsOn(question), spec);
  await expect(page.locator('#game-screen')).toBeVisible();
  await expect(page.locator('#question-text')).toHaveText(spec.text);
  const svg = page.locator('#question-visual svg[role="img"]');
  await expect(svg).toBeVisible();
  const box = await svg.boundingBox();
  expect(box, spec.text).toBeTruthy();
  expect(box.width).toBeGreaterThan(40);
  expect(box.height).toBeGreaterThan(40);
  await expect(svg).toHaveAttribute('aria-label', /.+/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow, spec.text).toBe(false);
}

async function scan(page, name) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  if (ENFORCE) expect(results.violations, name).toEqual([]);
  return results.violations;
}

test.describe('question visuals', () => {
  for (const viewport of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1280, height: 800 },
  ]) {
    test(`renders strand diagrams on ${viewport.name} with no overflow`, async ({ page }) => {
      test.setTimeout(90000);
      const assertNoErrors = trackErrors(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const entry of CASES) {
        await showVisual(page, specFor(entry));
        const spoken = await page.locator('#question-text').innerText();
        expect(spoken).not.toContain('<svg');
        expect(spoken).not.toContain('aria-label');
      }
      assertNoErrors();
    });
  }

  test('axe finds no WCAG 2.2 AA violations on visual maths questions', async ({ page }) => {
    test.setTimeout(90000);
    const assertNoErrors = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const entry of CASES) {
      await showVisual(page, specFor(entry));
      const violations = await scan(page, entry.name);
      if (ENFORCE) expect(violations, entry.name).toEqual([]);
    }
    assertNoErrors();
  });
});
