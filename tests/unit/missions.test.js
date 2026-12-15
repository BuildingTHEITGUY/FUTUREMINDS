import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../../js/bag.js';
import { cast } from '../../js/cast.js';
import { violationsIn } from '../../js/ip-denylist.js';
import {
  emptyProgress,
  loadProgress,
  PROGRESS_KEY,
  recordAnswer,
  saveProgress,
} from '../../js/mastery.js';
import {
  CASEL,
  MISSIONS_KEY,
  REFLECT_POINTS,
  advance,
  badgeViews,
  badges,
  beginRun,
  catalogProblems,
  completeMission,
  currentStep,
  emptyMissions,
  loadMissions,
  masteryEvent,
  missionById,
  missionCopy,
  missions,
  normalizeMissions,
  saveMissions,
  setQuestion,
  submitChoice,
  submitQuestion,
  yearLabel,
} from '../../js/missions.js';
import { present } from '../../js/question.js';
import { poolForSkill, skillById } from '../../js/skills.js';
import { loadGame } from '../helpers/game.js';

const TODAY = '2026-06-01';
const LATER = '2026-06-02';
const FIXED_ABILITY = /\b(genius|gifted|talented|clever|natural talent|born leader|you are smart|you're smart|so smart|intelligent)\b/i;

function press(window, key) {
  const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  window.document.dispatchEvent(event);
}

function seedProgress(storage) {
  const progress = emptyProgress();
  progress.bagMigrated = true;
  progress.skills['lit-y1-noun'] = {
    credits: [{ session: 'keep-me', day: '2020-01-02' }],
    masteredOn: null,
    intervalDays: 1,
    dueOn: null,
  };
  saveProgress(storage, progress);
  return storage.getItem(PROGRESS_KEY);
}

describe('mission catalog', () => {
  it('ties every step to a real skill and a real mentor', () => {
    expect(catalogProblems()).toEqual([]);
    expect(missions.length).toBeGreaterThanOrEqual(7);
    expect(new Set(missions.map((mission) => mission.mentorId))).toEqual(new Set(cast.map((person) => person.id)));
    for (const mission of missions) {
      expect(mission.steps.length).toBeGreaterThanOrEqual(3);
      expect(mission.steps.length).toBeLessThanOrEqual(5);
      expect(mission.steps.some((step) => step.type === 'question')).toBe(true);
      expect(mission.steps.some((step) => step.type === 'reflect')).toBe(true);
      for (const step of mission.steps) {
        expect(skillById(step.skillId).id).toBe(step.skillId);
      }
    }
  });

  it('covers years 1 to 8 and all five CASEL competencies', () => {
    const years = new Set();
    for (const mission of missions) {
      for (const step of mission.steps) {
        if (step.type === 'question') years.add(skillById(step.skillId).year);
      }
    }
    expect([...years].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(new Set(missions.map((mission) => mission.sel))).toEqual(new Set(CASEL));
    expect(yearLabel(missionById('priya-team'))).toBe('Years 7–8');
    expect(yearLabel(missionById('noor-notice'))).toBe('Year 1');
  });

  it('keeps the language warm and free of borrowed phrases or fixed-ability praise', () => {
    const copy = missionCopy();
    expect(violationsIn(copy)).toEqual([]);
    expect(copy).not.toMatch(FIXED_ABILITY);
    for (const mission of missions) {
      for (const step of mission.steps) {
        if (step.type !== 'reflect') continue;
        expect(step.choices.length).toBeGreaterThanOrEqual(2);
        for (const choice of step.choices) {
          expect(choice.debrief).not.toMatch(/wrong|incorrect|bad choice/i);
        }
      }
    }
    for (const badge of Object.values(badges)) {
      expect(`${badge.earned} ${badge.growing}`).toMatch(/grow|effort|try|care|plan|notice|listen|step/i);
    }
  });
});

describe('mission engine', () => {
  it('scores a first try, a second try, and a revealed answer like a normal round', () => {
    const mission = missionById('noor-notice');
    const run = beginRun(mission);
    const pool = poolForSkill(skillById('num-y1-take-away'));
    setQuestion(run, present(pool[0]));
    const correct = run.currentQuestion.correct;
    const wrong = run.currentQuestion.options.find((option) => option !== correct);

    const first = submitQuestion(run, correct);
    expect(first).toMatchObject({ correct: true, firstTry: true, retry: false, reveal: false });
    expect(run.score).toBe(10);
    expect(run.streak).toBe(1);
    expect(masteryEvent(mission.steps[0], first, 's1', TODAY)).toMatchObject({
      skillId: 'num-y1-take-away',
      firstTry: true,
      revealed: false,
    });

    setQuestion(run, present(pool[1]));
    const miss = submitQuestion(run, run.currentQuestion.options.find((option) => option !== run.currentQuestion.correct));
    expect(miss).toMatchObject({ correct: false, retry: true, reveal: false, firstTry: false });
    expect(run.score).toBe(10);
    expect(run.streak).toBe(1);
    const second = submitQuestion(run, run.currentQuestion.correct);
    expect(second).toMatchObject({ correct: true, firstTry: false });
    expect(run.score).toBe(15);
    expect(run.streak).toBe(1);

    setQuestion(run, present(pool[2]));
    submitQuestion(run, run.currentQuestion.options.find((option) => option !== run.currentQuestion.correct));
    const revealed = submitQuestion(run, run.currentQuestion.options.find((option) => option !== run.currentQuestion.correct));
    expect(revealed).toMatchObject({ correct: false, reveal: true, firstTry: false });
    expect(run.streak).toBe(0);
    expect(revealed.explanation.length).toBeGreaterThan(0);
    expect(wrong).toBeTruthy();
  });

  it('treats every reflection choice as worth the same, with no mastery credit', () => {
    const mission = missionById('samir-share');
    const step = mission.steps.find((item) => item.type === 'reflect');
    const scores = step.choices.map((choice) => {
      const run = beginRun(mission);
      run.streak = 2;
      run.score = 10;
      const result = submitChoice(run, step, choice.id);
      expect(result.reflect).toBe(true);
      expect(result.debrief).toBe(choice.debrief);
      expect(run.streak).toBe(2);
      expect(run.score).toBe(10 + REFLECT_POINTS);
      expect(masteryEvent(step, result, 's1', TODAY)).toBeNull();
      return run.score;
    });
    expect(new Set(scores).size).toBe(1);
    expect(() => submitChoice(beginRun(mission), step, 'not-a-choice')).toThrow(/Unknown choice/);
  });

  it('awards each virtue badge once, in growth-mindset language', () => {
    const record = emptyMissions();
    const mission = missionById('hana-truth');
    const first = completeMission(record, mission, TODAY);
    expect(first.awarded).toBe(true);
    expect(first.badge.earned).toMatch(/grow/i);
    expect(first.badge.earned).not.toMatch(FIXED_ABILITY);
    const again = completeMission(record, mission, LATER);
    expect(again.awarded).toBe(false);
    expect(record.badges.honesty).toEqual({ on: TODAY, missionId: 'hana-truth' });
    expect(record.completed['hana-truth']).toEqual({ on: TODAY });
    expect(record.completed['hana-truth'].choices).toBeUndefined();
    const views = badgeViews(record);
    expect(views).toHaveLength(7);
    expect(views.find((view) => view.id === 'honesty')).toMatchObject({ earned: true, state: 'Earned' });
    expect(views.find((view) => view.id === 'kindness')).toMatchObject({ earned: false, state: 'Still growing' });
  });

  it('remembers a mission choice without marking it right or wrong', () => {
    const mission = missionById('noor-notice');
    const step = mission.steps.find((item) => item.type === 'reflect');
    const run = beginRun(mission);
    run.index = mission.steps.indexOf(step);
    submitChoice(run, step, 'friend');
    const record = emptyMissions();
    completeMission(record, mission, TODAY, run.choices);
    expect(record.completed['noor-notice'].choices).toEqual([{ step: run.index, choiceId: 'friend' }]);
    expect(normalizeMissions(record).completed['noor-notice'].choices).toEqual([{ step: run.index, choiceId: 'friend' }]);
    const again = completeMission(record, mission, LATER, [{ step: run.index, choiceId: 'look' }]);
    expect(again.awarded).toBe(false);
    expect(record.completed['noor-notice'].on).toBe(TODAY);
    expect(record.completed['noor-notice'].choices).toEqual([{ step: run.index, choiceId: 'look' }]);
    expect(normalizeMissions({
      version: 1,
      completed: { 'noor-notice': { on: TODAY, choices: [{ step: 0, choiceId: 'look' }, { step: 99, choiceId: 'nope' }] } },
      badges: {},
    }).completed['noor-notice']).toEqual({ on: TODAY });
  });

  it('can finish every mission and credit only first-try question answers', () => {
    for (const mission of missions) {
      const run = beginRun(mission);
      const progress = emptyProgress();
      let questions = 0;
      while (!run.finished) {
        const step = currentStep(mission, run);
        expect(step.skillId).toBeTruthy();
        expect(cast.some((person) => person.id === mission.mentorId)).toBe(true);
        if (step.type === 'question') {
          questions += 1;
          const pool = poolForSkill(skillById(step.skillId));
          setQuestion(run, present(pool[0]));
          const result = submitQuestion(run, run.currentQuestion.correct);
          recordAnswer(progress, masteryEvent(step, result, 'same-session', TODAY));
          recordAnswer(progress, masteryEvent(step, result, 'same-session', TODAY));
        } else {
          submitChoice(run, step, step.choices[0].id);
        }
        advance(run, mission);
      }
      expect(questions).toBeGreaterThan(0);
      expect(run.finished).toBe(true);
      const record = emptyMissions();
      expect(completeMission(record, mission, TODAY).awarded).toBe(true);
      for (const step of mission.steps) {
        if (step.type !== 'question') continue;
        expect(progress.skills[step.skillId].credits).toEqual([{ session: 'same-session', day: TODAY }]);
      }
    }
  });
});

describe('mission persistence', () => {
  it('round-trips badges and ignores a corrupt or foreign version without writing', () => {
    const storage = memoryStorage();
    const record = emptyMissions();
    completeMission(record, missionById('yusuf-plan'), TODAY);
    saveMissions(storage, record);
    expect(loadMissions(storage).badges.responsibility).toEqual({ on: TODAY, missionId: 'yusuf-plan' });

    storage.setItem(MISSIONS_KEY, '{');
    expect(loadMissions(storage)).toEqual(emptyMissions());
    expect(storage.getItem(MISSIONS_KEY)).toBe('{');

    const foreign = JSON.stringify({ version: 2, badges: { curiosity: { on: TODAY, missionId: 'noor-notice' } }, completed: {} });
    storage.setItem(MISSIONS_KEY, foreign);
    expect(loadMissions(storage).badges).toEqual({});
    expect(storage.getItem(MISSIONS_KEY)).toBe(foreign);
  });

  it('drops broken entries and keeps a valid badge', () => {
    const loaded = normalizeMissions({
      version: 1,
      completed: {
        'noor-notice': { on: TODAY },
        '': { on: TODAY },
        'bad day': { on: 'yesterday' },
      },
      badges: {
        curiosity: { on: TODAY, missionId: 'noor-notice' },
        superpowers: { on: TODAY, missionId: 'noor-notice' },
        kindness: { on: 'nope', missionId: 'samir-share' },
      },
    });
    expect(loaded.completed).toEqual({ 'noor-notice': { on: TODAY } });
    expect(loaded.badges).toEqual({ curiosity: { on: TODAY, missionId: 'noor-notice' } });
    expect(normalizeMissions(null)).toEqual(emptyMissions());
    expect(normalizeMissions([])).toEqual(emptyMissions());
  });

  it('does not rewrite futureminds.progress.v1 when missions are saved', () => {
    const storage = memoryStorage();
    const raw = seedProgress(storage);
    storage.setItem(MISSIONS_KEY, 'not-json');
    expect(loadMissions(storage).completed).toEqual({});
    expect(storage.getItem(PROGRESS_KEY)).toBe(raw);

    const record = emptyMissions();
    completeMission(record, missionById('noor-notice'), TODAY);
    saveMissions(storage, record);
    expect(storage.getItem(PROGRESS_KEY)).toBe(raw);
    expect(loadProgress(storage).skills['lit-y1-noun'].credits[0].session).toBe('keep-me');
    expect(loadMissions(storage).badges.curiosity.missionId).toBe('noor-notice');
  });

  it('credits a mission answer through mastery without wiping another skill', () => {
    const storage = memoryStorage();
    seedProgress(storage);
    const progress = loadProgress(storage);
    const step = { type: 'question', skillId: 'num-y1-take-away' };
    const event = masteryEvent(step, { correct: true, firstTry: true, reveal: false }, 's1', TODAY);
    recordAnswer(progress, event);
    recordAnswer(progress, masteryEvent(step, { correct: true, firstTry: true, reveal: false }, 's1', TODAY));
    recordAnswer(progress, masteryEvent(step, { correct: false, firstTry: false, reveal: false, retry: true }, 's2', LATER));
    saveProgress(storage, progress);
    const saved = loadProgress(storage);
    expect(saved.version).toBe(1);
    expect(saved.skills['lit-y1-noun'].credits).toEqual([{ session: 'keep-me', day: '2020-01-02' }]);
    expect(saved.skills['num-y1-take-away'].credits).toEqual([{ session: 's1', day: TODAY }]);
    expect(storage.getItem(MISSIONS_KEY)).toBeNull();
  });
});

describe('mission screen', () => {
  it('opens from home, focuses the question, and answers with the keyboard', () => {
    const storage = memoryStorage();
    const raw = seedProgress(storage);
    const dom = loadGame(storage);
    const document = dom.window.document;
    document.getElementById('btn-missions').click();
    expect(document.getElementById('missions-screen').classList.contains('hidden')).toBe(false);
    expect(document.querySelectorAll('#mission-list [data-mission]')).toHaveLength(missions.length);
    expect(document.querySelectorAll('#badge-shelf [data-earned="false"]')).toHaveLength(7);

    document.querySelector('[data-mission="noor-notice"]').click();
    expect(document.activeElement.id).toBe('mission-question');
    expect(document.getElementById('mission-step-label').textContent).toBe('Step 1 of 4');
    const buttons = [...document.querySelectorAll('#mission-options .btn-option')];
    expect(buttons.map((button) => button.getAttribute('aria-keyshortcuts'))).toEqual(['1', '2', '3', '4']);
    const question = dom.window.missionState.question;
    const index = question.options.findIndex((option) => option === question.correct);

    const queued = [];
    dom.window.setTimeout = (fn) => {
      queued.push(fn);
      return 0;
    };
    press(dom.window, String(index + 1));
    expect(document.querySelector('#mission-options .btn-option.correct').textContent).toContain('Correct');
    expect(queued).toHaveLength(1);
    queued[0]();
    expect(document.getElementById('mission-step-label').textContent).toBe('Step 2 of 4');
    expect(document.activeElement.id).toBe('mission-question');

    const saved = loadProgress(storage);
    expect(saved.version).toBe(1);
    expect(saved.skills['lit-y1-noun'].credits[0].session).toBe('keep-me');
    expect(saved.skills['num-y1-take-away'].credits).toHaveLength(1);
    expect(storage.getItem(MISSIONS_KEY)).toBeNull();
    expect(storage.getItem(PROGRESS_KEY)).not.toBe(raw);
  });
});
