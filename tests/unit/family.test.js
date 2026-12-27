import { describe, expect, it } from 'vitest';
import { AVATAR_KEY } from '../../js/avatar.js';
import { BAG_KEY } from '../../js/bag.js';
import {
  HEAVY_HINT_LEVEL,
  PRACTICE_LIMIT,
  STARTER_INTRO,
  applyImport,
  conversationStarters,
  dashboardModel,
  exportDocument,
  goingWell,
  mergeProgress,
  practiceNext,
  resetDevice,
  validateImport,
  weeklySummary,
} from '../../js/family.js';
import { HINTS_KEY } from '../../js/scaffold.js';
import {
  PROGRESS_KEY,
  creditWeight,
  emptyProgress,
  isMastered,
} from '../../js/mastery.js';
import { MISSIONS_KEY, emptyMissions } from '../../js/missions.js';
import { PLACEMENT_KEY } from '../../js/placement.js';
import { REWARDS_KEY } from '../../js/rewards.js';
import { VISITS_KEY } from '../../js/visits.js';

const TODAY = '2026-06-15';
const TONE = /\b(genius|gifted|talented|clever|natural talent|born leader|ranking|fail|behind|other children)\b/i;

const catalog = [
  { id: 'due-heavy', subject: 'numeracy', strand: 'calculate', year: 2, name: 'Share', prerequisites: [] },
  { id: 'due-plain', subject: 'numeracy', strand: 'number', year: 1, name: 'Count', prerequisites: [] },
  { id: 'hinted', subject: 'literacy', strand: 'word', year: 1, name: 'Nouns', prerequisites: [] },
  { id: 'open-late', subject: 'literacy', strand: 'sentence', year: 3, name: 'Clauses', prerequisites: [] },
  { id: 'locked', subject: 'numeracy', strand: 'calculate', year: 3, name: 'Later', prerequisites: ['missing'] },
];

function memory() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    get length() {
      return data.size;
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
  };
}

function mastered(days, dueOn, intervalDays = 7) {
  return {
    credits: days.map((day, index) => ({ session: `s-${index}`, day })),
    masteredOn: days[days.length - 1],
    intervalDays,
    dueOn,
  };
}

function progressWith(skills, placementYears = {}) {
  return { version: 1, bagMigrated: true, placementYears, skills };
}

describe('what to practise next', () => {
  it('puts due reviews first, then heavy hint use, and keeps three', () => {
    const progress = progressWith({
      'due-heavy': mastered(['2026-06-01', '2026-06-02', '2026-06-03'], '2026-06-01', 14),
      'due-plain': mastered(['2026-05-01', '2026-05-02', '2026-05-03'], TODAY, 30),
      hinted: {
        credits: [{ session: 'h1', day: '2026-06-10' }],
        masteredOn: null,
        intervalDays: 1,
        dueOn: null,
      },
    });
    const hints = {
      version: 1,
      skills: {
        'due-heavy': { hintCount: 4, maxLevel: 3, exampleOn: null, phase: 'independent', hidden: 0 },
        hinted: { hintCount: 1, maxLevel: HEAVY_HINT_LEVEL, exampleOn: null, phase: 'independent', hidden: 0 },
      },
    };
    const next = practiceNext(progress, hints, TODAY, catalog);
    expect(next.map((item) => item.skillId)).toEqual(['due-heavy', 'due-plain', 'hinted']);
    expect(next).toHaveLength(PRACTICE_LIMIT);
    expect(next[0].reason).toBe('due');
    expect(next[0].heavy).toBe(true);
    expect(next[1].reason).toBe('due');
    expect(next[2].reason).toBe('hints');
    expect(next.map((item) => item.skillId)).not.toContain('locked');
    expect(next.map((item) => item.skillId)).not.toContain('open-late');
    for (const item of next) {
      expect(item.line).not.toMatch(TONE);
      expect(item.line).not.toMatch(/\bgrade\b/i);
      expect(item.line).toMatch(/careful|strategy|hint|review|try/i);
    }
  });

  it('breaks a tie by year, then by name', () => {
    const opens = [
      { id: 'bee', subject: 'numeracy', strand: 'number', year: 2, name: 'Bee', prerequisites: [] },
      { id: 'ant', subject: 'numeracy', strand: 'number', year: 1, name: 'Ant', prerequisites: [] },
      { id: 'cat', subject: 'numeracy', strand: 'number', year: 1, name: 'Cat', prerequisites: [] },
      { id: 'doe', subject: 'numeracy', strand: 'number', year: 3, name: 'Doe', prerequisites: [] },
    ];
    const next = practiceNext(emptyProgress(), { version: 1, skills: {} }, TODAY, opens);
    expect(next.map((item) => item.name)).toEqual(['Ant', 'Cat', 'Bee']);
  });
});

describe('weekly summary', () => {
  const progress = progressWith({
    'num-y1-take-away': mastered(['2026-06-13', '2026-06-14', '2026-06-15'], '2026-06-16', 1),
    'lit-y1-noun': {
      ...mastered(['2026-05-01', '2026-05-02', '2026-05-03'], '2026-06-14', 7),
      credits: [
        { session: 'old-1', day: '2026-05-01' },
        { session: 'old-2', day: '2026-05-02' },
        { session: 'old-3', day: '2026-05-03' },
        { session: 'review', day: '2026-06-14' },
      ],
    },
    'num-y2-steps': {
      credits: [{ session: 'grow', day: '2026-06-12' }],
      masteredOn: null,
      intervalDays: 1,
      dueOn: null,
    },
  });

  it('counts the last 7 days and leaves the day before that out', () => {
    const week = weeklySummary({
      progress,
      missions: {
        version: 1,
        completed: { 'noor-notice': { on: '2026-06-15' } },
        badges: { curiosity: { on: '2026-06-15', missionId: 'noor-notice' } },
      },
      visits: { version: 1, days: { '2026-06-15': 2, '2026-06-14': 1, '2026-06-08': 9 } },
      today: TODAY,
    });
    expect(week.from).toBe('2026-06-09');
    expect(week.to).toBe(TODAY);
    expect(week.sessions).toHaveLength(7);
    expect(week.sessionTotal).toBe(3);
    expect(week.activeDays).toBe(2);
    expect(week.sessions.some((item) => item.day === '2026-06-08')).toBe(false);
    expect(week.newlyMastered).toContain('Take away');
    expect(week.reviewed).toContain('Naming words');
    expect(week.practised).toContain('Count in steps');
    expect(week.missions.map((item) => item.id)).toEqual(['noor-notice']);
    expect(week.paragraph).toMatch(/Showing up/);
    expect(week.paragraph).not.toMatch(TONE);
    expect(week.paragraph).not.toMatch(/incorrect/i);
  });

  it('says a quiet week is not a grade', () => {
    const week = weeklySummary({
      progress: emptyProgress(),
      missions: emptyMissions(),
      visits: { version: 1, days: {} },
      today: TODAY,
    });
    expect(week.sessionTotal).toBe(0);
    expect(week.paragraph).toMatch(/not a grade/i);
    expect(week.paragraph).toMatch(/not a comparison/i);
    expect(week.paragraph).not.toMatch(TONE);
  });
});

describe('conversation starters', () => {
  it('uses a finished mission first and keeps two or three', () => {
    const record = {
      version: 1,
      completed: {
        'noor-notice': { on: '2026-06-10', choices: [{ step: 3, choiceId: 'look' }] },
      },
      badges: { curiosity: { on: '2026-06-10', missionId: 'noor-notice' } },
    };
    const starters = conversationStarters(record);
    expect(starters.length).toBeGreaterThanOrEqual(2);
    expect(starters.length).toBeLessThanOrEqual(3);
    expect(starters[0].virtue).toBe('curiosity');
    expect(starters[0].finished).toBe(true);
    expect(starters[0].line).toMatch(/Look closely, then ask one question/);
    expect(starters[0].line).toMatch(/no single right answer/i);
    expect(STARTER_INTRO).toMatch(/Jubilee Centre/);
    expect(STARTER_INTRO).toMatch(/CASEL/);
    for (const starter of starters) {
      expect(starter.line).not.toMatch(/incorrect|wrong choice|haven't|have not finished/i);
      expect(starter.line).not.toMatch(TONE);
    }
  });

  it('offers three invitations when no mission is finished', () => {
    const starters = conversationStarters(emptyMissions());
    expect(starters).toHaveLength(3);
    expect(starters.every((item) => item.finished === false)).toBe(true);
    expect(new Set(starters.map((item) => item.virtue)).size).toBe(3);
  });
});

describe('strengths first', () => {
  it('talks about effort when the device is empty, and about practice when it is not', () => {
    const empty = goingWell({
      progress: emptyProgress(),
      missions: emptyMissions(),
      rewards: { version: 1, unlocked: {}, activity: { reviews: 0, examples: 0, keptTrying: 0 } },
      visits: { version: 1, days: {} },
      today: TODAY,
      catalog,
    });
    expect(empty.join(' ')).toMatch(/first careful try/i);
    expect(empty.join(' ')).not.toMatch(TONE);

    const full = goingWell({
      progress: progressWith({
        'due-plain': mastered(['2026-06-01', '2026-06-02', '2026-06-14'], '2026-07-01', 14),
      }),
      missions: { version: 1, completed: {}, badges: { kindness: { on: '2026-06-02', missionId: 'samir-share' } } },
      rewards: { version: 1, unlocked: { 'pin-star': { on: '2026-06-02', source: 'mastery' } }, activity: { reviews: 0, examples: 0, keptTrying: 0 } },
      visits: { version: 1, days: { [TODAY]: 1 } },
      today: TODAY,
      catalog,
    });
    expect(full.join(' ')).toMatch(/stuck through careful practice/);
    expect(full.join(' ')).toMatch(/Showing up/);
    expect(full.join(' ')).not.toMatch(TONE);
  });
});

describe('export, import, and reset', () => {
  function seed(storage) {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progressWith({
      'num-y1-take-away': mastered(['2026-04-01', '2026-04-02', '2026-04-03'], '2026-08-01', 30),
    }, { numeracy: 4 })));
    storage.setItem(HINTS_KEY, JSON.stringify({
      version: 1,
      skills: { 'num-y1-take-away': { hintCount: 2, maxLevel: 1, exampleOn: '2026-04-02', phase: 'independent', hidden: 0 } },
    }));
    storage.setItem(MISSIONS_KEY, JSON.stringify({
      version: 1,
      completed: { 'noor-notice': { on: '2026-04-02', choices: [{ step: 3, choiceId: 'look' }] } },
      badges: { curiosity: { on: '2026-04-02', missionId: 'noor-notice' } },
    }));
    storage.setItem(REWARDS_KEY, JSON.stringify({
      version: 1,
      activity: { reviews: 1, examples: 0, keptTrying: 2 },
      unlocked: { 'pin-star': { on: '2026-04-03', source: 'mastery' } },
      pending: [],
      decorOn: {},
      welcomed: true,
    }));
    storage.setItem(PLACEMENT_KEY, JSON.stringify({
      version: 1,
      introSeen: true,
      subjects: { numeracy: { placedYear: 4, source: 'warmup', startYear: 4, takenOn: '2026-04-01' } },
    }));
    storage.setItem(VISITS_KEY, JSON.stringify({ version: 1, days: { '2026-04-02': 2 } }));
    storage.setItem(AVATAR_KEY, JSON.stringify({
      version: 1,
      skin: 'oak',
      hair: 'short',
      hairColor: 'ink',
      cover: 'none',
      glasses: 'none',
      mobility: 'none',
      top: 'tee',
      topColor: 'teal',
      bottom: 'trousers',
      bottomColor: 'navy',
      pin: 'none',
      cape: false,
      backpack: false,
    }));
    storage.setItem(BAG_KEY, JSON.stringify({ 'skill:num-y1-take-away': { order: ['a', 'b'], cursor: 1 } }));
    storage.setItem('futureminds.notes.v1', JSON.stringify({ hello: 'kept' }));
    storage.setItem('other-app', 'leave-me');
  }

  it('rejects a file that is not a Future Minds save and changes nothing', () => {
    const storage = memory();
    seed(storage);
    const before = storage.getItem(PROGRESS_KEY);
    expect(validateImport(null).ok).toBe(false);
    expect(validateImport([]).ok).toBe(false);
    expect(validateImport({ app: 'futureminds', stores: {} }).ok).toBe(false);
    const bad = applyImport(storage, {
      stores: {
        [PROGRESS_KEY]: { version: 2, skills: {} },
        [MISSIONS_KEY]: { version: 1, completed: {}, badges: { kindness: { on: '2026-06-01', missionId: 'samir-share' } } },
      },
    });
    expect(bad.ok).toBe(false);
    expect(bad.message).toMatch(/practice/i);
    expect(bad.message).toMatch(/Nothing was changed/);
    expect(storage.getItem(PROGRESS_KEY)).toBe(before);
    expect(JSON.parse(storage.getItem(MISSIONS_KEY)).badges.kindness).toBeUndefined();
  });

  it('exports every Future Minds key and merges without downgrading mastery', () => {
    const storage = memory();
    seed(storage);
    const file = exportDocument(storage, TODAY);
    expect(file.app).toBe('futureminds');
    expect(file.version).toBe(1);
    expect(file.stores[PROGRESS_KEY].skills['num-y1-take-away'].intervalDays).toBe(30);
    expect(file.stores['futureminds.notes.v1']).toEqual({ hello: 'kept' });
    expect(file.stores['other-app']).toBeUndefined();

    const lighter = mastered(['2026-04-01', '2026-04-02', '2026-04-03'], '2026-04-04', 1);
    lighter.credits = lighter.credits.map((credit) => ({ ...credit, weight: 0.5 }));
    lighter.credits.push({ session: 'from-other', day: '2026-05-01' });
    const incoming = {
      app: 'futureminds',
      version: 1,
      stores: {
        [PROGRESS_KEY]: progressWith({
          'num-y1-take-away': lighter,
          'lit-y1-noun': mastered(['2026-05-01', '2026-05-02', '2026-05-03'], '2026-05-04', 1),
        }, { numeracy: 1, literacy: 3 }),
        [HINTS_KEY]: {
          version: 1,
          skills: { 'num-y1-take-away': { hintCount: 6, maxLevel: 3, exampleOn: '2026-05-01', phase: 'fade', hidden: 2 } },
        },
        [MISSIONS_KEY]: {
          version: 1,
          completed: { 'samir-share': { on: '2026-05-02', choices: [{ step: 3, choiceId: 'share' }] } },
          badges: { kindness: { on: '2026-05-02', missionId: 'samir-share' } },
        },
        [REWARDS_KEY]: {
          version: 1,
          activity: { reviews: 0, examples: 2, keptTrying: 1 },
          unlocked: { 'map-sprouts': { on: '2026-05-02', source: 'mastery' } },
          pending: [],
          decorOn: {},
          welcomed: false,
        },
        [PLACEMENT_KEY]: {
          version: 1,
          introSeen: true,
          subjects: {
            numeracy: { placedYear: 1, source: 'adult', startYear: 1, takenOn: '2026-03-01' },
            literacy: { placedYear: 3, source: 'warmup', startYear: 4, takenOn: '2026-05-01' },
          },
        },
        [VISITS_KEY]: { version: 1, days: { '2026-04-02': 5, '2026-05-01': 1 } },
        [AVATAR_KEY]: { version: 1, skin: 'honey' },
        [BAG_KEY]: {
          'skill:num-y1-take-away': { order: ['a', 'b'], cursor: 2 },
          'skill:lit-y1-noun': { order: ['c'], cursor: 0 },
        },
        'futureminds.notes.v1': { hello: 'replaced' },
      },
    };
    const merged = applyImport(storage, incoming);
    expect(merged.ok).toBe(true);
    const progress = JSON.parse(storage.getItem(PROGRESS_KEY));
    const take = progress.skills['num-y1-take-away'];
    expect(isMastered(take)).toBe(true);
    expect(take.credits.some((credit) => credit.session === 'from-other')).toBe(true);
    expect(take.credits.filter((credit) => credit.session.startsWith('s-')).every((credit) => creditWeight(credit) === 1)).toBe(true);
    expect(take.intervalDays).toBe(30);
    expect(take.dueOn).toBe('2026-08-01');
    expect(isMastered(progress.skills['lit-y1-noun'])).toBe(true);
    expect(progress.placementYears).toEqual({ numeracy: 4, literacy: 3 });

    const hints = JSON.parse(storage.getItem(HINTS_KEY));
    expect(hints.skills['num-y1-take-away'].hintCount).toBe(6);
    expect(hints.skills['num-y1-take-away'].maxLevel).toBe(3);

    const missions = JSON.parse(storage.getItem(MISSIONS_KEY));
    expect(missions.badges.curiosity.missionId).toBe('noor-notice');
    expect(missions.badges.kindness.missionId).toBe('samir-share');
    expect(missions.completed['noor-notice'].choices).toEqual([{ step: 3, choiceId: 'look' }]);

    const rewards = JSON.parse(storage.getItem(REWARDS_KEY));
    expect(rewards.unlocked['pin-star']).toBeTruthy();
    expect(rewards.unlocked['map-sprouts']).toBeTruthy();
    expect(rewards.activity.reviews).toBe(1);
    expect(rewards.activity.examples).toBe(2);

    const placement = JSON.parse(storage.getItem(PLACEMENT_KEY));
    expect(placement.subjects.numeracy.placedYear).toBe(4);
    expect(placement.subjects.literacy.placedYear).toBe(3);

    const visits = JSON.parse(storage.getItem(VISITS_KEY));
    expect(visits.days['2026-04-02']).toBe(5);
    expect(visits.days['2026-05-01']).toBe(1);

    expect(JSON.parse(storage.getItem(AVATAR_KEY)).skin).toBe('oak');
    const bag = JSON.parse(storage.getItem(BAG_KEY));
    expect(bag['skill:num-y1-take-away'].cursor).toBe(1);
    expect(bag['skill:lit-y1-noun'].order).toEqual(['c']);
    expect(JSON.parse(storage.getItem('futureminds.notes.v1'))).toEqual({ hello: 'kept' });
    expect(storage.getItem('other-app')).toBe('leave-me');
  });

  it('keeps mastery when the imported practice record is empty', () => {
    const local = progressWith({
      'num-y1-take-away': mastered(['2026-04-01', '2026-04-02', '2026-04-03'], '2026-08-01', 30),
    });
    const merged = mergeProgress(local, { version: 1, skills: {} });
    expect(isMastered(merged.skills['num-y1-take-away'])).toBe(true);
    expect(merged.skills['num-y1-take-away'].intervalDays).toBe(30);
  });

  it('uses an imported look only when this device has none', () => {
    const storage = memory();
    const file = {
      stores: {
        [AVATAR_KEY]: {
          version: 1,
          skin: 'honey',
          hair: 'braids',
          hairColor: 'teal',
          cover: 'hijab',
          glasses: 'round',
          mobility: 'wheelchair',
          top: 'tunic',
          topColor: 'gold',
          bottom: 'skirt',
          bottomColor: 'plum',
          pin: 'none',
          cape: false,
          backpack: false,
        },
      },
    };
    expect(applyImport(storage, file).ok).toBe(true);
    expect(JSON.parse(storage.getItem(AVATAR_KEY)).cover).toBe('hijab');
  });

  it('erases Future Minds keys and leaves anything else', () => {
    const storage = memory();
    seed(storage);
    const removed = resetDevice(storage);
    expect(removed).toContain(PROGRESS_KEY);
    expect(removed).toContain('futureminds.notes.v1');
    expect(storage.getItem(PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(MISSIONS_KEY)).toBeNull();
    expect(storage.getItem(VISITS_KEY)).toBeNull();
    expect(storage.getItem(AVATAR_KEY)).toBeNull();
    expect(storage.getItem('futureminds.notes.v1')).toBeNull();
    expect(storage.getItem('other-app')).toBe('leave-me');
  });
});

describe('dashboard model', () => {
  it('reads the stores into plain notes', () => {
    const model = dashboardModel({
      progress: progressWith({
        'num-y1-take-away': mastered(['2026-06-01', '2026-06-02', '2026-06-03'], TODAY, 1),
      }),
      hints: {
        version: 1,
        skills: { 'num-y1-take-away': { hintCount: 4, maxLevel: 3, exampleOn: null, phase: 'independent', hidden: 0 } },
      },
      missions: {
        version: 1,
        completed: { 'noor-notice': { on: '2026-06-02', choices: [{ step: 3, choiceId: 'friend' }] } },
        badges: { curiosity: { on: '2026-06-02', missionId: 'noor-notice' } },
      },
      rewards: { version: 1, activity: { reviews: 0, examples: 1, keptTrying: 4 }, unlocked: {}, pending: [], decorOn: {}, welcomed: true },
      visits: { version: 1, days: { [TODAY]: 1 } },
      placement: {
        version: 1,
        introSeen: true,
        subjects: { numeracy: { placedYear: 2, source: 'warmup', startYear: 4, takenOn: '2026-06-01' } },
      },
      lookSaved: true,
    }, TODAY);
    expect(model.practice[0].skillId).toBe('num-y1-take-away');
    expect(model.week.sessions).toHaveLength(7);
    expect(model.missions.done[0].choices).toContain('Ask a friend to look with you.');
    expect(model.placement.lines[0].line).toMatch(/starting point/i);
    expect(model.hints.heavy[0].rung).toMatch(/near-complete/);
    expect(model.lookSaved).toBe(true);
    expect(model.starterIntro).toBe(STARTER_INTRO);
    expect(model.curriculum.some((item) => item.id === 'num-y4-angles' && /Common Core/.test(item.note))).toBe(true);
    const blob = JSON.stringify(model);
    expect(blob).not.toMatch(TONE);
  });
});
