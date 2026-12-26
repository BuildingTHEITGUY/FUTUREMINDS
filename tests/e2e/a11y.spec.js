import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { HANDS_ON_TYPES } from '../../js/items/registry.js';
import { demoSpec } from '../../js/questions/hands-on/pools.js';
import { finishMissionWithKeyboard, finishPlacementPerfect, openHome, openMission, playUntil, resetDevice, seedFamily, showSkillList, startRound, trackErrors } from './helpers.js';

// WCAG 2.2 Level A and AA. Findings are written to a11y-report/violations.json.
// Definite violations fail the run when A11Y_ENFORCE=1, which CI sets.
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const ENFORCE = process.env.A11Y_ENFORCE === '1';

test('scans WCAG 2.2 AA and records existing violations', async ({ page }) => {
  test.setTimeout(180000);
  const assertNoErrors = trackErrors(page);
  const findings = [];

  findings.push(await scan(page, 'subject-screen', async () => {
    await openHome(page);
  }));

  findings.push(await scan(page, 'grammar-coast', async () => {
    await openHome(page);
    await page.locator('#land-literacy').click();
    await expect(page.locator('#world-title')).toHaveText('Grammar Coast');
    await expect(page.locator('.region-pin').first()).toBeVisible();
  }));

  findings.push(await scan(page, 'numeracy-grade-1-question', async () => {
    await startRound(page, 'numeracy', '1');
  }));

  findings.push(await scan(page, 'literacy-grade-5-question', async () => {
    await startRound(page, 'literacy', '5');
  }));

  findings.push(await scan(page, 'typed-answer-question', async () => {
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
    await expect(page.locator('#options-container .typed-input')).toBeVisible();
    await expect(page.locator('label[for="practice-typed-answer"]')).toBeVisible();
  }));

  // Two misses reveal the keyed choice with words as well as colour, and
  // the page waits on Next instead of advancing on a timer.
  findings.push(await scan(page, 'numeracy-grade-1-wrong-answer', async () => {
    await startRound(page, 'numeracy', '1');
    const correct = await page.evaluate(() => currentState.currentQuestion.correct);
    for (let miss = 0; miss < 2; miss += 1) {
      const buttons = page.locator('#options-container .btn-option:not([disabled])');
      const count = await buttons.count();
      let clicked = false;
      for (let index = 0; index < count; index += 1) {
        const choice = await buttons.nth(index).getAttribute('data-choice');
        if (choice !== String(correct)) {
          await buttons.nth(index).click();
          clicked = true;
          break;
        }
      }
      expect(clicked).toBe(true);
    }
    await expect(page.locator('.btn-option.wrong')).toHaveCount(2);
    await expect(page.locator('.btn-option.correct')).toBeVisible();
    await expect(page.locator('#feedback')).toContainText('The answer is');
    await expect(page.locator('#btn-next')).toBeVisible();
  }));

  findings.push(await scan(page, 'adventure-map', async () => {
    await openHome(page);
    await page.locator('#land-numeracy').click();
    await expect(page.locator('#view-world')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.region-pin').first()).toBeVisible();
    await expect(page.locator('.world-sky line').first()).toBeVisible();
  }));

  findings.push(await scan(page, 'region-panel', async () => {
    await openHome(page);
    await page.locator('#land-numeracy').click();
    await page.locator('.region-pin[data-region="numeracy-number-y1"]').click();
    await expect(page.locator('#region-panel-title')).toBeFocused();
    await expect(page.locator('#region-skills button').first()).toBeVisible();
  }));

  findings.push(await scan(page, 'skill-map', async () => {
    await openHome(page);
    await page.locator('#land-numeracy').click();
    await showSkillList(page);
    await expect(page.locator('#map-screen')).toBeVisible();
    await expect(page.locator('#map-board button[data-status="learning"]').first()).toBeVisible();
    await expect(page.locator('#map-board button[data-status="locked"]').first()).toBeVisible();
  }));

  findings.push(await scan(page, 'avatar-builder', async () => {
    await openHome(page);
    await page.locator('#btn-look').click();
    await expect(page.locator('#look-title')).toBeFocused();
    await expect(page.locator('input[name="mobility"]')).toHaveCount(5);
    await expect(page.locator('input[name="cover"][value="hijab"]')).toBeVisible();
  }));

  findings.push(await scan(page, 'rewards', async () => {
    await openHome(page);
    await page.locator('#btn-rewards').click();
    await expect(page.locator('#rewards-title')).toBeFocused();
    await expect(page.locator('#reward-growing')).toContainText('Still growing');
  }));

  findings.push(await scan(page, 'missions-list', async () => {
    await openHome(page);
    await page.locator('#btn-missions').click();
    await expect(page.locator('#missions-screen')).toBeVisible();
    await expect(page.locator('#mission-list .mission-card')).toHaveCount(7);
  }));

  findings.push(await scan(page, 'mission-question', async () => {
    await openMission(page, 'noor-notice');
    await expect(page.locator('#mission-options .btn-option')).toHaveCount(4);
  }));

  findings.push(await scan(page, 'mission-choice', async () => {
    await playUntil(page, 'reflect', 'noor-notice');
    await expect(page.locator('#mission-screen')).toHaveAttribute('data-step', 'reflect');
    await expect(page.locator('#mission-options .btn-option')).toHaveCount(3);
  }));

  findings.push(await scan(page, 'mission-badge', async () => {
    await finishMissionWithKeyboard(page, 'noor-notice');
    await expect(page.locator('#mission-overlay')).toBeVisible();
    await expect(page.locator('#mission-done-title')).toContainText('badge');
  }));

  for (const type of HANDS_ON_TYPES) {
    findings.push(await scan(page, `hands-on-${type}`, async () => {
      await openHome(page);
      await page.evaluate((spec) => window.serveHandsOn(spec), demoSpec(type));
      await expect(page.locator('#question-text')).toBeFocused();
      await expect(page.locator('[data-hands-key="check"]')).toBeVisible();
    }));
  }

  findings.push(await scan(page, 'worked-example', async () => {
    await openHome(page);
    await page.evaluate(() => localStorage.removeItem('futureminds.hints.v1'));
    await page.reload();
    await page.locator('#land-numeracy').click();
    await showSkillList(page);
    await page.locator('#map-board button[data-skill="num-y1-take-away"]').click();
    await expect(page.locator('#game-screen')).toHaveAttribute('data-mode', 'example');
    await expect(page.locator('#worked-kicker')).toContainText('Worked example');
    await expect(page.locator('#btn-next')).toBeVisible();
    await page.locator('#btn-next').click();
    await expect(page.locator('.worked-step')).toHaveCount(1);
  }));

  findings.push(await scan(page, 'faded-step', async () => {
    await openHome(page);
    await page.evaluate(() => localStorage.removeItem('futureminds.hints.v1'));
    await page.reload();
    await page.locator('#land-literacy').click();
    await showSkillList(page);
    await page.locator('#map-board button[data-skill="lit-y1-noun"]').evaluate((node) => node.click());
    await expect(page.locator('#game-screen')).toHaveAttribute('data-mode', 'example');
    for (let guard = 0; guard < 6; guard += 1) {
      if (await page.locator('#options-container .btn-option').count() === 4) break;
      await page.locator('#btn-next').click();
    }
    await expect(page.locator('#game-screen')).toHaveAttribute('data-mode', 'fade');
    await expect(page.locator('#worked-kicker')).toContainText('last step');
    await expect(page.locator('#btn-hint')).toBeVisible();
  }));

  findings.push(await scan(page, 'hint-ladder', async () => {
    await startRound(page, 'numeracy', '1');
    await page.locator('#btn-hint').click();
    await expect(page.locator('.hint-rung')).toHaveCount(1);
    await page.locator('#btn-hint').click();
    await page.locator('#btn-hint').click();
    await expect(page.locator('.hint-rung')).toHaveCount(3);
    await expect(page.locator('#btn-hint')).toBeDisabled();
  }));

  findings.push(await scan(page, 'meme-overlay', async () => {
    await startRound(page, 'numeracy', '1');
    await page.evaluate(() => showMeme());
    await expect(page.locator('#meme-overlay')).toBeVisible();
    await expect(page.locator('#meme-text')).not.toHaveText('');
  }));

  findings.push(await scan(page, 'placement-choose', async () => {
    await openHome(page);
    await resetDevice(page);
    await page.locator('#btn-hero').click();
    await expect(page.locator('#placement-choose-title')).toBeVisible();
  }));

  findings.push(await scan(page, 'placement-start', async () => {
    await openHome(page);
    await resetDevice(page);
    await page.locator('#btn-hero').click();
    await page.locator('#btn-place-numeracy').click();
    await expect(page.locator('#placement-start-title')).toBeVisible();
    await expect(page.locator('#placement-years button')).toHaveCount(8);
  }));

  findings.push(await scan(page, 'placement-question', async () => {
    await openHome(page);
    await resetDevice(page);
    await page.locator('#btn-hero').click();
    await page.locator('#btn-place-numeracy').click();
    await page.locator('#btn-place-middle').click();
    await expect(page.locator('#placement-question')).toBeFocused();
    await expect(page.locator('#placement-options .btn-option')).toHaveCount(4);
  }));

  findings.push(await scan(page, 'placement-result', async () => {
    await finishPlacementPerfect(page);
    await expect(page.locator('#placement-result-title')).toBeVisible();
  }));

  findings.push(await scan(page, 'adult-gate', async () => {
    await openHome(page);
    await page.locator('#link-family').click();
    await page.locator('#family-answer').fill('96');
    await page.locator('#family-form button[type="submit"]').click();
    await expect(page.locator('#family-screen')).toBeVisible();
    await page.locator('#btn-adult').click();
    await expect(page.locator('#adult-overlay')).toBeVisible();
    await expect(page.locator('#adult-answer')).toBeFocused();
  }));

  findings.push(await scan(page, 'adult-years', async () => {
    await openHome(page);
    await page.locator('#link-family').click();
    await page.locator('#family-answer').fill('96');
    await page.locator('#family-form button[type="submit"]').click();
    await page.locator('#btn-adult').click();
    await page.locator('#adult-answer').fill('96');
    await page.locator('#adult-form button[type="submit"]').click();
    await page.locator('[data-adult-subject="numeracy"]').click();
    await expect(page.locator('#adult-years button')).toHaveCount(8);
  }));

  findings.push(await scan(page, 'map-after-placement', async () => {
    await finishPlacementPerfect(page);
    await page.locator('#btn-placement-map').click();
    await expect(page.locator('#map-board button[data-recommended="true"]').first()).toBeVisible();
  }));

  await seedFamily(page);

  findings.push(await scan(page, 'family-gate', async () => {
    await openHome(page);
    await page.locator('#link-family').click();
    await expect(page.locator('#family-overlay')).toBeVisible();
    await expect(page.locator('#family-answer')).toBeFocused();
  }));

  findings.push(await scan(page, 'family-dashboard', async () => {
    await openHome(page);
    await page.locator('#link-family').click();
    await page.locator('#family-answer').fill('96');
    await page.locator('#family-form button[type="submit"]').click();
    await expect(page.locator('#family-title')).toBeFocused();
    await expect(page.locator('#family-weekly table')).toBeVisible();
    await expect(page.locator('#btn-family-export')).toBeVisible();
    await expect(page.locator('#family-import')).toBeVisible();
  }));

  findings.push(await scan(page, 'family-print', async () => {
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#family-weekly')).toBeVisible();
    await expect(page.locator('#family-data')).toBeHidden();
  }));
  await page.emulateMedia({ media: 'screen' });

  findings.push(await scan(page, 'family-reset', async () => {
    await page.locator('#btn-family-reset').click();
    await expect(page.locator('#family-reset')).toBeVisible();
    await expect(page.locator('#btn-family-reset-cancel')).toBeFocused();
  }));

  const report = {
    standard: 'WCAG 2.2 Level A and AA',
    axeTags: WCAG_22_AA,
    enforce: ENFORCE,
    howToEnforce: 'A11Y_ENFORCE=1 npm run test:e2e',
    screens: findings.map((finding) => finding.screen),
    violationCount: findings.reduce((sum, finding) => sum + finding.violations.length, 0),
    incompleteCount: findings.reduce((sum, finding) => sum + finding.incomplete.length, 0),
    violations: findings.flatMap((finding) => finding.violations),
    incomplete: findings.flatMap((finding) => finding.incomplete),
  };

  const directory = path.join(process.cwd(), 'a11y-report');
  fs.mkdirSync(directory, { recursive: true });
  const json = JSON.stringify(report, null, 2);
  fs.writeFileSync(path.join(directory, 'violations.json'), json);
  const summary = markdownSummary(report);
  fs.writeFileSync(path.join(directory, 'summary.md'), summary);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
  console.log(summary);

  await test.info().attach('axe-violations.json', {
    body: json,
    contentType: 'application/json',
  });

  assertNoErrors();
  expect(report.screens).toHaveLength(30 + HANDS_ON_TYPES.length);
  if (ENFORCE) {
    expect(report.violations, 'WCAG 2.2 AA violations').toEqual([]);
  }
});

async function scan(page, screen, arrange) {
  await arrange();
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  return {
    screen,
    violations: results.violations.map((violation) => compact(screen, violation)),
    incomplete: results.incomplete.map((item) => compact(screen, item)),
  };
}

function compact(screen, violation) {
  return {
    screen,
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    helpUrl: violation.helpUrl,
    tags: violation.tags,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      html: node.html,
      failureSummary: node.failureSummary,
    })),
  };
}

function detailLine(node) {
  const lines = node.failureSummary.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines[lines.length - 1] || node.failureSummary;
}

function markdownSummary(report) {
  const lines = [
    '# Accessibility scan',
    '',
    `Standard: ${report.standard}.`,
    `Screens: ${report.screens.join(', ')}.`,
    `Violations: ${report.violationCount}. Incomplete checks: ${report.incompleteCount}.`,
    '',
    'Definite violations fail the run only when `A11Y_ENFORCE=1`. Incomplete checks are axe saying it could not decide.',
    '',
  ];

  if (report.violationCount === 0) {
    lines.push('## Violations', '', 'No WCAG 2.2 A/AA violations.', '');
  } else {
    lines.push('## Violations', '');
    for (const violation of report.violations) {
      lines.push(`### ${violation.screen} — \`${violation.id}\` (${violation.impact})`, '');
      lines.push(`${violation.help}`, '');
      for (const node of violation.nodes) {
        lines.push(`- \`${node.target.join(' ')}\`: ${detailLine(node)}`);
      }
      lines.push('');
    }
  }

  if (report.incompleteCount > 0) {
    lines.push('## Incomplete', '');
    const groups = new Map();
    for (const item of report.incomplete) {
      for (const node of item.nodes) {
        const key = `${item.screen}\n${detailLine(node)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(node.target.join(' '));
      }
    }
    let lastScreen = '';
    for (const [key, targets] of groups) {
      const [screen, reason] = key.split('\n');
      if (screen !== lastScreen) {
        lines.push(`### ${screen}`, '');
        lastScreen = screen;
      }
      lines.push(`- ${reason}`);
      lines.push(`  - ${targets.map((target) => `\`${target}\``).join(', ')}`);
    }
    lines.push('');
  }

  lines.push(`Enforce violations with \`${report.howToEnforce}\`.`, '');
  return lines.join('\n');
}
