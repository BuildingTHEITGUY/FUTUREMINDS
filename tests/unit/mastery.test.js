import { describe, expect, it } from 'vitest';
import { BAG_KEY, createBag, memoryStorage } from '../../js/bag.js';
import { poolFor } from '../../js/questions/index.js';
import { createScheduler } from '../../js/schedule.js';
import { migrateStoredBags, poolForSkill, skillById } from '../../js/skills.js';
import {
  MASTERY_DAYS,
  MASTERY_SESSIONS,
  NEARLY_SESSIONS,
  REVIEW_INTERVALS,
  addDays,
  emptyProgress,
  expandInterval,
  isMastered,
  isNearly,
  isUnlocked,
  loadProgress,
  masteryCheer,
  normalizeProgress,
  recordAnswer,
  skillStatus,
} from '../../js/mastery.js';
import { loadGame } from '../helpers/game.js';

const TODAY = '2026-04-02';

function credit(session, day) {
  return { session, day };
}

describe('dates', () => {
  it('steps across a month end', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-01', 14)).toBe('2026-03-15');
  });
});

describe('mastery rule', () => {
  it('needs three first-try sessions on at least two days, and one sitting counts once', () => {
    expect(MASTERY_SESSIONS).toBe(3);
    expect(MASTERY_DAYS).toBe(2);
    expect(NEARLY_SESSIONS).toBe(2);
    const progress = emptyProgress();
    const skillId = 'num-y1-take-away';
    const again = recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 's1', today: '2026-04-01' });
    recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 's1', today: '2026-04-01' });
    expect(again.newlyMastered).toBe(false);
    expect(progress.skills[skillId].credits).toHaveLength(1);
    expect(isNearly(progress.skills[skillId])).toBe(false);

    recordAnswer(progress, { skillId, firstTry: false, revealed: false, sessionId: 's2', today: '2026-04-01' });
    expect(progress.skills[skillId].credits).toHaveLength(1);

    recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 's2', today: '2026-04-01' });
    expect(isNearly(progress.skills[skillId])).toBe(true);
    expect(isMastered(progress.skills[skillId])).toBe(false);

    const sameDay = recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 's3', today: '2026-04-01' });
    expect(sameDay.newlyMastered).toBe(false);
    expect(isMastered(progress.skills[skillId])).toBe(false);

    const mastered = recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 's4', today: TODAY });
    expect(mastered.newlyMastered).toBe(true);
    expect(isMastered(progress.skills[skillId])).toBe(true);
    expect(progress.skills[skillId].dueOn).toBe(addDays(TODAY, 1));
    expect(masteryCheer(skillById(skillId))).toMatch(/careful practice/i);
  });

  it('unlocks the next skill once the prerequisite is nearly mastered', () => {
    const progress = emptyProgress();
    const next = skillById('num-y2-steps');
    expect(skillStatus(next, progress, TODAY)).toBe('locked');
    progress.skills['num-y1-take-away'] = {
      credits: [credit('s1', '2026-04-01'), credit('s2', '2026-04-01')],
      masteredOn: null,
      intervalDays: 1,
      dueOn: null,
    };
    expect(isUnlocked(next, progress)).toBe(true);
    expect(skillStatus(next, progress, TODAY)).toBe('learning');
    expect(isUnlocked(skillById('num-y1-take-away'), progress)).toBe(true);
  });

  it('expands the review gap, holds it on a second try, and pulls it forward after a miss', () => {
    expect(REVIEW_INTERVALS).toEqual([1, 3, 7, 14, 30, 60]);
    expect(expandInterval(1)).toBe(3);
    expect(expandInterval(60)).toBe(60);
    const progress = emptyProgress();
    const skillId = 'num-y1-take-away';
    progress.skills[skillId] = {
      credits: [credit('s1', '2026-04-01'), credit('s2', '2026-04-02'), credit('s3', '2026-04-03')],
      masteredOn: '2026-04-03',
      intervalDays: 1,
      dueOn: '2026-04-04',
    };
    expect(skillStatus(skillById(skillId), progress, '2026-04-03')).toBe('mastered');
    expect(skillStatus(skillById(skillId), progress, '2026-04-04')).toBe('due');

    recordAnswer(progress, { skillId, firstTry: true, revealed: false, sessionId: 's9', today: '2026-04-04' });
    expect(progress.skills[skillId].intervalDays).toBe(3);
    expect(progress.skills[skillId].dueOn).toBe('2026-04-07');
    expect(isMastered(progress.skills[skillId])).toBe(true);

    recordAnswer(progress, { skillId, firstTry: false, revealed: false, sessionId: 's10', today: '2026-04-07' });
    expect(progress.skills[skillId].intervalDays).toBe(3);
    expect(progress.skills[skillId].dueOn).toBe('2026-04-10');

    recordAnswer(progress, { skillId, firstTry: false, revealed: true, sessionId: 's11', today: '2026-04-10' });
    expect(progress.skills[skillId].intervalDays).toBe(1);
    expect(progress.skills[skillId].dueOn).toBe('2026-04-11');
    expect(isMastered(progress.skills[skillId])).toBe(true);
  });

  it('keeps a versioned record and drops a record it does not understand', () => {
    const storage = memoryStorage();
    expect(loadProgress(storage)).toEqual(emptyProgress());
    storage.setItem('futureminds.progress.v1', '{');
    expect(loadProgress(storage).version).toBe(1);
    storage.setItem('futureminds.progress.v1', JSON.stringify({ version: 1, bagMigrated: true, skills: { 'num-y1-take-away': { credits: [{ session: 's', day: '2026-04-01' }, { session: 's', day: '2026-04-02' }, { nope: true }], intervalDays: 99 } } }));
    const loaded = loadProgress(storage);
    expect(loaded.bagMigrated).toBe(true);
    expect(loaded.skills['num-y1-take-away'].credits).toEqual([credit('s', '2026-04-01')]);
    expect(loaded.skills['num-y1-take-away'].intervalDays).toBe(1);
    expect(normalizeProgress({ version: 2, skills: {} }).skills).toEqual({});
  });
});

describe('migration', () => {
  it('keeps unseen grade-bag questions ahead of the ones already seen', () => {
    const storage = memoryStorage();
    const pool = poolFor('numeracy', 1);
    const first = createBag(storage).next('numeracy', 1, pool);
    migrateStoredBags(storage);
    const skill = skillById('num-y1-take-away');
    const next = createBag(storage).next('skill', skill.id, poolForSkill(skill));
    expect(next.text).not.toBe(first.text);
    expect(pool.map((item) => item.text)).toContain(next.text);

    const saved = JSON.parse(storage.getItem(BAG_KEY));
    migrateStoredBags(storage);
    expect(JSON.parse(storage.getItem(BAG_KEY))[`skill:${skill.id}`]).toEqual(saved[`skill:${skill.id}`]);
    expect(saved['numeracy:1']).toBeTruthy();
  });
});

describe('schedule', () => {
  const sample = [
    { id: 'a', subject: 'numeracy', year: 1, prerequisites: [] },
    { id: 'b', subject: 'numeracy', year: 1, prerequisites: [] },
    { id: 'c', subject: 'numeracy', year: 1, prerequisites: [] },
    { id: 'later', subject: 'numeracy', year: 2, prerequisites: ['a'] },
  ];

  function run(progress, turns, focusSkillId = null) {
    const scheduler = createScheduler(() => 0);
    const seen = [];
    for (let turn = 0; turn < turns; turn += 1) {
      seen.push(scheduler.next({
        skills: sample,
        progress,
        subject: 'numeracy',
        focusYear: 1,
        focusSkillId,
        today: TODAY,
      }));
    }
    return seen;
  }

  it('interleaves frontier skills before it repeats one', () => {
    const seen = run(emptyProgress(), 3);
    expect(seen.map((item) => item.role)).toEqual(['frontier', 'frontier', 'frontier']);
    expect(new Set(seen.map((item) => item.skillId)).size).toBe(3);
  });

  it('uses every fourth question for a skill that is due', () => {
    const progress = emptyProgress();
    progress.skills.a = {
      credits: [credit('s1', '2026-04-01'), credit('s2', '2026-04-02'), credit('s3', '2026-04-03')],
      masteredOn: '2026-04-03',
      intervalDays: 1,
      dueOn: '2026-04-01',
    };
    const seen = run(progress, 4);
    expect(seen.slice(0, 3).every((item) => item.role === 'frontier' && item.skillId !== 'a')).toBe(true);
    expect(seen[3]).toMatchObject({ role: 'review', skillId: 'a' });
  });

  it('stays on a chosen skill except for the review turn', () => {
    const progress = emptyProgress();
    progress.skills.a = {
      credits: [credit('s1', '2026-04-01'), credit('s2', '2026-04-02'), credit('s3', '2026-04-03')],
      masteredOn: '2026-04-03',
      intervalDays: 1,
      dueOn: '2026-04-01',
    };
    const seen = run(progress, 4, 'b');
    expect(seen.slice(0, 3).every((item) => item.skillId === 'b')).toBe(true);
    expect(seen[3].skillId).toBe('a');
  });
});

describe('map and grade start', () => {
  it('keeps the grade 1 heading and opens the map without starting a locked skill', () => {
    const dom = loadGame();
    const document = dom.window.document;
    document.querySelector('#subject-screen button[data-subject="numeracy"]').click();
    document.querySelector('#start-screen button[data-grade="1"]').click();
    expect(document.getElementById('game-heading').innerText).toBe('Numeracy · Grade 1');
    expect(document.getElementById('skill-label').textContent).toBe('Skill: Take away');
    expect(document.getElementById('mentor-speech').textContent.length).toBeGreaterThan(0);

    document.getElementById('btn-quit').click();
    document.getElementById('btn-map').click();
    const board = document.getElementById('map-board');
    expect(document.getElementById('map-screen').classList.contains('hidden')).toBe(false);
    expect(board.textContent).toContain('Year 8');
    expect(board.textContent).toContain('Take away');
    expect(document.querySelector('#map-cast').textContent).toContain('Priya');
    const locked = document.querySelector('#map-board button[data-status="locked"]');
    expect(locked.textContent).toContain('Locked');
    locked.click();
    expect(document.getElementById('game-screen').classList.contains('hidden')).toBe(true);

    document.getElementById('map-literacy').click();
    expect(board.textContent).toContain('The subjunctive');
    expect(board.textContent).toContain('Active and passive');
    document.getElementById('btn-map-back').click();
    expect(document.getElementById('subject-screen').classList.contains('hidden')).toBe(false);
  });
});
