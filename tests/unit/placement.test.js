import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../../js/bag.js';
import {
    addDays,
    emptyProgress,
    isMastered,
    loadProgress,
    saveProgress,
    skillStatus,
} from '../../js/mastery.js';
import {
    ADULT_GATE,
    MAX_ITEMS,
    MIDDLE_YEAR,
    MIN_ITEMS,
    PLACEMENT_KEY,
    adultGateAccepts,
    applyPlacementSeed,
    beginPlacement,
    choosePlacementSkill,
    drawPlacementQuestion,
    emptyPlacement,
    loadPlacement,
    placedYearFrom,
    recordPlacementAnswer,
    rememberPlacement,
    resultCopy,
    shouldStop,
    simulateLearner,
    stepSize,
} from '../../js/placement.js';
import { poolForSkill, skillById, skills } from '../../js/skills.js';

const TODAY = '2026-04-02';

describe('staircase', () => {
    it('uses bigger steps at the start and smaller steps later', () => {
        expect(stepSize(0)).toBe(2);
        expect(stepSize(2)).toBe(2);
        expect(stepSize(3)).toBe(1);
        expect(stepSize(5)).toBe(1);
        expect(stepSize(6)).toBe(0.5);
        expect(MIDDLE_YEAR).toBe(4);
        expect(MIN_ITEMS).toBe(8);
        expect(MAX_ITEMS).toBe(15);
    });

    it('stops early when the estimate settles, and always by 15 items', () => {
        expect(shouldStop([4, 4, 4, 4, 4, 4, 4])).toBe(false);
        expect(shouldStop([8, 8, 8, 8, 8, 8, 8, 8])).toBe(true);
        const wobble = Array.from({ length: 12 }, (_, index) => (index % 2 === 0 ? 4 : 5));
        expect(shouldStop(wobble.slice(0, 8))).toBe(false);
        expect(shouldStop(wobble.slice(0, 11))).toBe(false);
        expect(shouldStop(wobble)).toBe(true);
        const wild = Array.from({ length: 14 }, (_, index) => (index % 2 === 0 ? 1 : 8));
        expect(shouldStop(wild)).toBe(false);
        expect(shouldStop([...wild, 1])).toBe(true);
    });

    it('reads the placed year from the recent estimates', () => {
        expect(placedYearFrom([8, 8, 8, 8])).toBe(8);
        expect(placedYearFrom([1, 1.5, 1, 1.5])).toBe(1);
        expect(placedYearFrom([4, 4.5, 4, 4.5])).toBe(4);
    });

    it('places a weak, a middle, and a strong learner within one year', () => {
        const learners = [
            { name: 'weak', trueYear: 1 },
            { name: 'middle', trueYear: 4 },
            { name: 'strong', trueYear: 8 },
        ];
        for (const subject of ['numeracy', 'literacy']) {
            for (const learner of learners) {
                for (const seed of [1, 2, 9]) {
                    const run = simulateLearner({ subject, trueYear: learner.trueYear, seed });
                    expect(Math.abs(run.placedYear - learner.trueYear), `${subject} ${learner.name} seed ${seed}`).toBeLessThanOrEqual(1);
                    expect(run.answers.length).toBeGreaterThanOrEqual(MIN_ITEMS);
                    expect(run.answers.length).toBeLessThanOrEqual(MAX_ITEMS);
                    expect(run.answers.length * 20).toBeLessThan(6 * 60);
                }
            }
        }
    });

    it('starts at the middle, or at a chosen year, and still lands near the truth', () => {
        expect(simulateLearner({ trueYear: 8, startYear: 1, seed: 3 }).placedYear).toBeGreaterThanOrEqual(7);
        expect(simulateLearner({ trueYear: 1, startYear: 8, seed: 4 }).placedYear).toBeLessThanOrEqual(2);
        const chosen = simulateLearner({ subject: 'literacy', trueYear: 6, startYear: 6, seed: 5 });
        expect(Math.abs(chosen.placedYear - 6)).toBeLessThanOrEqual(1);
    });

    it('treats "not sure" as a miss and steps down', () => {
        const session = beginPlacement({ subject: 'numeracy', startYear: 4, random: () => 0 });
        let skill = choosePlacementSkill(session);
        expect(skill.year).toBe(4);
        recordPlacementAnswer(session, { skill, correct: true });
        expect(session.estimate).toBe(6);
        skill = choosePlacementSkill(session);
        expect(skill.year).toBe(6);
        recordPlacementAnswer(session, { skill, unsure: true });
        expect(session.estimate).toBe(4);
        expect(session.answers[1]).toMatchObject({ correct: false, unsure: true });

        const unsure = beginPlacement({ subject: 'numeracy', startYear: 4, random: () => 0 });
        while (!unsure.finished) {
            recordPlacementAnswer(unsure, { skill: choosePlacementSkill(unsure), unsure: true });
        }
        expect(unsure.placedYear).toBe(1);
        expect(unsure.answers.every((answer) => answer.unsure && answer.correct === false)).toBe(true);
    });

    it('samples strands and draws from the skill bank', () => {
        const session = beginPlacement({ subject: 'numeracy', startYear: 6, random: () => 0 });
        const seen = new Set();
        for (let count = 0; count < 4; count += 1) {
            const skill = choosePlacementSkill(session);
            seen.add(skill.strand);
            session.strandCounts[skill.strand] = (session.strandCounts[skill.strand] || 0) + 1;
            session.recentSkillIds.push(skill.id);
        }
        expect(seen.size).toBe(4);

        const strong = simulateLearner({ subject: 'numeracy', trueYear: 8, seed: 1 });
        expect(new Set(strong.answers.map((answer) => answer.strand)).size).toBeGreaterThan(1);

        const skill = skillById('num-y1-take-away');
        const pool = poolForSkill(skill);
        expect(pool.length).toBeGreaterThan(1);
        const first = drawPlacementQuestion(skill, [], () => 0);
        const second = drawPlacementQuestion(skill, [first.text], () => 0);
        expect(pool.map((item) => item.text)).toContain(first.text);
        expect(second.text).not.toBe(first.text);
        expect(first.options).toHaveLength(4);
        expect(first.options).toContain(first.correct);
    });
});

describe('mastery seeding', () => {
    it('masters earlier skills with a review due tomorrow, and leaves the placed year learning', () => {
        const progress = emptyProgress();
        applyPlacementSeed(progress, { subject: 'numeracy', placedYear: 5, today: TODAY });
        expect(progress.version).toBe(1);
        expect(progress.placementYears.numeracy).toBe(5);

        expect(isMastered(progress.skills['num-y3-signs'])).toBe(true);
        expect(progress.skills['num-y3-signs'].intervalDays).toBe(1);
        expect(progress.skills['num-y3-signs'].dueOn).toBe(addDays(TODAY, 1));
        expect(skillStatus(skillById('num-y3-signs'), progress, TODAY, skills)).toBe('mastered');
        expect(skillStatus(skillById('num-y3-signs'), progress, addDays(TODAY, 1), skills)).toBe('due');

        expect(progress.skills['num-y5-order']).toBeUndefined();
        expect(skillStatus(skillById('num-y5-order'), progress, TODAY, skills)).toBe('learning');
        expect(progress.skills['num-y6-algebra']).toBeUndefined();
        expect(skillStatus(skillById('num-y6-algebra'), progress, TODAY, skills)).toBe('locked');
        expect(progress.skills['lit-y1-noun']).toBeUndefined();
    });

    it('keeps a same-year chain in order and holds later years until a real try', () => {
        const progress = emptyProgress();
        applyPlacementSeed(progress, { subject: 'literacy', placedYear: 2, today: TODAY });
        expect(skillStatus(skillById('lit-y2-adjective'), progress, TODAY, skills)).toBe('learning');
        expect(skillStatus(skillById('lit-y2-superlative'), progress, TODAY, skills)).toBe('locked');
        expect(isMastered(progress.skills['lit-y1-noun'])).toBe(true);
        expect(skillStatus(skillById('lit-y5-modal'), progress, TODAY, skills)).toBe('locked');

        progress.skills['lit-y2-adjective'] = {
            credits: [{ session: 'placement-seed-fake', day: TODAY }],
            masteredOn: null,
            intervalDays: 1,
            dueOn: null,
        };
        expect(skillStatus(skillById('lit-y5-modal'), progress, TODAY, skills)).toBe('locked');
        progress.skills['lit-y2-adjective'].credits.push({ session: 'class-real', day: TODAY });
        expect(skillStatus(skillById('lit-y5-modal'), progress, TODAY, skills)).toBe('learning');
    });

    it('never downgrades earned credit, and a retake only raises the seed', () => {
        const progress = emptyProgress();
        const earned = {
            credits: [
                { session: 'class-1', day: '2026-04-01' },
                { session: 'class-2', day: '2026-04-02' },
                { session: 'class-3', day: '2026-04-03' },
            ],
            masteredOn: '2026-04-03',
            intervalDays: 30,
            dueOn: '2026-05-03',
        };
        progress.skills['num-y2-steps'] = structuredClone(earned);
        progress.skills['num-y1-take-away'] = {
            credits: [{ session: 'real-once', day: '2026-04-02' }],
            masteredOn: null,
            intervalDays: 1,
            dueOn: null,
        };

        applyPlacementSeed(progress, { subject: 'numeracy', placedYear: 5, today: TODAY });
        expect(progress.skills['num-y2-steps']).toEqual(earned);
        const topped = progress.skills['num-y1-take-away'];
        expect(topped.credits.some((credit) => credit.session === 'real-once')).toBe(true);
        expect(isMastered(topped)).toBe(true);
        expect(topped.dueOn).toBe(addDays(TODAY, 1));

        const before = topped.credits.length;
        applyPlacementSeed(progress, { subject: 'numeracy', placedYear: 5, today: TODAY });
        expect(progress.skills['num-y1-take-away'].credits).toHaveLength(before);
        expect(progress.skills['num-y2-steps']).toEqual(earned);

        applyPlacementSeed(progress, { subject: 'numeracy', placedYear: 3, today: TODAY });
        expect(progress.placementYears.numeracy).toBe(3);
        expect(progress.skills['num-y2-steps']).toEqual(earned);
        expect(isMastered(progress.skills['num-y4-share'])).toBe(true);

        const raised = emptyProgress();
        applyPlacementSeed(raised, { subject: 'numeracy', placedYear: 3, today: TODAY });
        expect(raised.skills['num-y4-share']).toBeUndefined();
        applyPlacementSeed(raised, { subject: 'numeracy', placedYear: 6, today: TODAY });
        expect(isMastered(raised.skills['num-y4-share'])).toBe(true);
        expect(raised.placementYears.numeracy).toBe(6);
        expect(raised.skills['num-y2-steps'].credits.length).toBeGreaterThan(0);
    });

    it('talks about a starting point, not a pass or a fail', () => {
        const copy = resultCopy({ placedYear: 4, source: 'warmup', nextYear: 4 });
        expect(copy).toMatch(/adventure starts/i);
        expect(copy).toMatch(/gentle check/i);
        expect(copy).not.toMatch(/pass|fail|score/i);
        expect(resultCopy({ placedYear: 3, source: 'adult', nextYear: 3 })).toMatch(/grown-up/i);
    });
});

describe('placement storage', () => {
    it('keeps an older progress file and stores the warm-up beside it', () => {
        const storage = memoryStorage();
        expect(loadPlacement(storage)).toEqual(emptyPlacement());
        storage.setItem(PLACEMENT_KEY, '{');
        expect(loadPlacement(storage).version).toBe(1);
        storage.setItem(PLACEMENT_KEY, JSON.stringify({ version: 2, subjects: { numeracy: { placedYear: 3 } } }));
        expect(loadPlacement(storage).subjects).toEqual({});

        storage.setItem('futureminds.progress.v1', JSON.stringify({
            version: 1,
            bagMigrated: true,
            skills: {
                'num-y1-take-away': {
                    credits: [{ session: 'kept', day: '2026-04-01' }],
                    intervalDays: 14,
                    dueOn: null,
                },
            },
        }));
        const old = loadProgress(storage);
        expect(old.version).toBe(1);
        expect(old.bagMigrated).toBe(true);
        expect(old.placementYears).toEqual({});
        expect(old.skills['num-y1-take-away'].credits).toEqual([{ session: 'kept', day: '2026-04-01' }]);
        expect(old.skills['num-y1-take-away'].intervalDays).toBe(14);

        applyPlacementSeed(old, { subject: 'numeracy', placedYear: 4, today: TODAY });
        saveProgress(storage, old);
        rememberPlacement(storage, {
            subject: 'numeracy',
            placedYear: 4,
            source: 'warmup',
            startYear: MIDDLE_YEAR,
            today: TODAY,
        });

        const loaded = loadProgress(storage);
        expect(loaded.version).toBe(1);
        expect(loaded.bagMigrated).toBe(true);
        expect(loaded.placementYears.numeracy).toBe(4);
        expect(loaded.skills['num-y1-take-away'].credits.some((credit) => credit.session === 'kept')).toBe(true);
        expect(isMastered(loaded.skills['num-y1-take-away'])).toBe(true);

        const placement = loadPlacement(storage);
        expect(placement.version).toBe(1);
        expect(placement.introSeen).toBe(true);
        expect(placement.subjects.numeracy).toMatchObject({ placedYear: 4, source: 'warmup', startYear: 4 });
        expect(placement.subjects.literacy).toBeUndefined();
    });

    it('accepts the grown-up answer and rejects anything else', () => {
        expect(ADULT_GATE.product).toBe(96);
        expect(adultGateAccepts('96')).toBe(true);
        expect(adultGateAccepts(' 96 ')).toBe(true);
        expect(adultGateAccepts('096')).toBe(true);
        expect(adultGateAccepts('95')).toBe(false);
        expect(adultGateAccepts('')).toBe(false);
        expect(adultGateAccepts('12x8')).toBe(false);
    });
});

