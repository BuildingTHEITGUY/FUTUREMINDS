import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openHome, trackErrors } from './helpers.js';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PHONE = { width: 390, height: 844 };

function trackConsole(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return () => expect(errors).toEqual([]);
}

async function mapTop(page) {
  return page.evaluate(() => {
    const world = document.getElementById('world-wrap');
    const list = document.getElementById('map-list-wrap');
    const target = world && !world.classList.contains('hidden') ? world : list;
    const rect = target.getBoundingClientRect();
    return {
      top: rect.top,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
}

async function overlappingControls(page) {
  return page.locator('#map-screen button, #map-screen summary, #map-screen a').evaluateAll((elements) => {
    const visible = elements.filter((element) => {
      if (element.closest('[hidden], .hidden')) return false;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    }).map((element) => {
      const box = element.getBoundingClientRect();
      return {
        text: (element.innerText || element.getAttribute('aria-label') || element.id || '').trim(),
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    });
    const hits = [];
    for (let i = 0; i < visible.length; i += 1) {
      for (let j = i + 1; j < visible.length; j += 1) {
        const a = visible[i];
        const b = visible[j];
        const overlap = !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
        if (overlap) hits.push(`${a.text} ∩ ${b.text}`);
      }
    }
    return { hits, small: visible.filter((box) => box.width < 44 || box.height < 44).map((box) => box.text) };
  });
}

test.describe('phone map layout', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

  for (const land of [
    { id: '#land-numeracy', name: 'Number Wilds' },
    { id: '#land-literacy', name: 'Grammar Coast' },
  ]) {
    test(`${land.name} puts the map in the first phone screen`, async ({ page }) => {
      const assertNoErrors = trackConsole(page);
      await openHome(page);
      await page.locator(land.id).click();
      await expect(page.locator('#map-screen')).toBeVisible();
      await expect(page.locator('.region-pin').first()).toBeVisible();
      const metrics = await mapTop(page);
      expect(metrics.top, `${land.name} map top`).toBeLessThan(400);
      expect(metrics.top).toBeGreaterThanOrEqual(0);
      expect(metrics.overflowX).toBe(false);

      const layout = await overlappingControls(page);
      expect(layout.hits, 'overlapping map controls').toEqual([]);
      expect(layout.small, 'undersized map controls').toEqual([]);

      await page.locator('#view-list').click();
      await expect(page.locator('#map-board')).toBeVisible();
      const listMetrics = await mapTop(page);
      expect(listMetrics.top, `${land.name} skill list top`).toBeLessThan(400);
      expect(listMetrics.overflowX).toBe(false);
      assertNoErrors();
    });
  }

  test('mentors, badges, and the map key open and close by keyboard and touch', async ({ page }) => {
    const assertNoErrors = trackConsole(page);
    await openHome(page);
    await page.locator('#land-numeracy').click();
    await expect(page.locator('#map-screen')).toBeVisible();

    const folds = [
      { fold: '#map-cast-fold', body: '#map-cast' },
      { fold: '#map-badges-fold', body: '#map-badges' },
      { fold: '#map-legend-fold', body: '.map-legend' },
    ];

    for (const item of folds) {
      const fold = page.locator(item.fold);
      const summary = fold.locator('summary');
      await expect(fold).toHaveJSProperty('open', false);
      await expect(page.locator(item.body)).toBeHidden();

      await summary.tap();
      await expect(fold).toHaveJSProperty('open', true);
      await expect(page.locator(item.body)).toBeVisible();

      await summary.tap();
      await expect(fold).toHaveJSProperty('open', false);
      await expect(page.locator(item.body)).toBeHidden();

      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(fold).toHaveJSProperty('open', true);
      await expect(page.locator(item.body)).toBeVisible();

      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(fold).toHaveJSProperty('open', false);
    }

    const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
    expect(results.violations, 'WCAG 2.2 AA violations on the phone map').toEqual([]);
    assertNoErrors();
  });
});

test('an empty typed answer asks the child to type first', async ({ page }) => {
  test.setTimeout(60000);
  const assertNoErrors = trackErrors(page);
  await openHome(page);
  await page.evaluate(() => {
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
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
      skills: { 'num-y5-order': { hintCount: 0, maxLevel: 0, exampleOn: iso, phase: 'independent', hidden: 0 } },
    }));
  });
  await page.reload();
  await page.locator('#land-numeracy').click();
  await page.locator('#view-list').click();
  await page.locator('#map-board button[data-skill="num-y5-order"]').click();
  await expect(page.locator('#game-screen')).toBeVisible();
  for (let guard = 0; guard < 80; guard += 1) {
    if (await page.locator('#meme-overlay').isVisible()) {
      await page.locator('#btn-continue').click();
      continue;
    }
    if (await page.locator('#options-container .typed-input').count()) break;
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
    if (question.type === 'typed') break;
    const button = page.locator(`#options-container .btn-option[data-choice="${question.correct}"]`);
    if (await button.count()) await button.click();
    await page.waitForTimeout(1100);
  }
  const input = page.locator('#practice-typed-answer');
  await expect(input).toBeVisible();
  const before = await page.evaluate(() => ({
    attempt: currentState.attempt,
    score: currentState.score,
    streak: currentState.streak,
  }));
  await page.locator('#options-container .typed-check').click();
  await expect(page.locator('#practice-typed-prompt')).toHaveText('Type your answer first');
  await expect(input).toBeFocused();
  const after = await page.evaluate(() => ({
    attempt: currentState.attempt,
    score: currentState.score,
    streak: currentState.streak,
  }));
  expect(after).toEqual(before);
  assertNoErrors();
});
