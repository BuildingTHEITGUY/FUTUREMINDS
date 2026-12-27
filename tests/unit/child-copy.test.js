import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { childSkillDetail } from '../../js/map-view.js';
import { emptyProgress } from '../../js/mastery.js';
import { buildScaffold } from '../../js/scaffold.js';
import { poolForSkill, skillById, skills } from '../../js/skills.js';
import { loadGame } from '../helpers/game.js';

const STANDARDS = /Common Core|UK Year/;

function walkFiles(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walkFiles(full, files);
    else if (entry.name.endsWith('.js')) files.push(full);
  }
  return files;
}

describe('child-facing copy', () => {
  it('keeps locked-skill text free of standards jargon', () => {
    const skill = skillById('num-y4-angles');
    const detail = childSkillDetail(skill, emptyProgress(), '2026-06-15');
    expect(detail).toContain('Right angles and turns');
    expect(detail).toContain('Year 4');
    expect(detail).toContain('Finish the skills before this one to open it.');
    expect(detail).not.toMatch(STANDARDS);

    const dom = loadGame();
    const document = dom.window.document;
    document.getElementById('land-numeracy').click();
    document.getElementById('view-list').click();
    const locked = document.querySelector('#map-board button[data-skill="num-y4-angles"]');
    expect(locked.getAttribute('data-status')).toBe('locked');
    locked.focus();
    const shown = document.getElementById('map-detail').textContent;
    expect(shown).toContain('Right angles and turns');
    expect(shown).toContain('Year 4');
    expect(shown).not.toMatch(STANDARDS);
    expect(document.getElementById('map-board').textContent).not.toMatch(STANDARDS);
  });

  it('leaves no PEMDAS in the question bank or scaffolds', () => {
    const roots = [
      path.join(process.cwd(), 'js/questions'),
      path.join(process.cwd(), 'js/scaffold.js'),
    ];
    const files = roots.flatMap((root) => (fs.statSync(root).isDirectory() ? walkFiles(root) : [root]));
    for (const file of files) {
      expect(fs.readFileSync(file, 'utf8'), file).not.toMatch(/PEMDAS/);
    }
    for (const skill of skills) {
      for (const item of poolForSkill(skill)) {
        const blob = `${item.text} ${item.hint} ${item.explanation} ${(item.options || []).join(' ')}`;
        expect(blob, skill.id).not.toMatch(/PEMDAS/);
        expect(JSON.stringify(buildScaffold(item)), skill.id).not.toMatch(/PEMDAS/);
      }
    }
  });
});
