// Adaptive placement: a short warm-up that finds a friendly starting year.
//
// The staircase is the simple up-down method used in adaptive testing.
// A correct answer steps up and a miss steps down. Steps are larger at
// the start, then smaller, and the warm-up stops once the estimate holds
// still. Twelve to fifteen items is the long path. A stable run stops
// sooner, and every run stops by fifteen, so a typical warm-up stays
// under six minutes.
//
// Items come from the skill banks already in the graph. Nothing here
// invents a new question.
//
// Seeding: skills clearly below the placed year are marked mastered with
// the shortest review gap (due the next day). That is safer than "nearly
// mastered", which would unlock the path but never schedule a review, and
// safer than a long mastered gap, which would hide a gap for weeks. The
// first session can still begin at the placed year. The check starts on
// the next visit. Skills at the placed year stay learning. Anything the
// child has already earned is kept. A later warm-up only adds credit. It
// can move the suggested start up or down, and it never wipes a record.

import { forPlacement } from "./items/registry.js";
import { poolForSkill, skills as skillCatalog, STRANDS } from "./skills.js";
import { present } from "./question.js";
import {
    REVIEW_INTERVALS,
    addDays,
    isMastered,
    skillStatus,
} from "./mastery.js";

export const PLACEMENT_KEY = "futureminds.placement.v1";
export const MIDDLE_YEAR = 4;
export const MIN_ITEMS = 8;
export const TARGET_ITEMS = 12;
export const MAX_ITEMS = 15;
export const ADULT_GATE = { left: 12, right: 8, product: 96 };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SUBJECTS = ["numeracy", "literacy"];

export function clampYear(year) {
    const number = Math.round(Number(year));
    if (!Number.isInteger(number)) return MIDDLE_YEAR;
    return Math.min(8, Math.max(1, number));
}

// Answers already recorded. The first three steps are two years, the next
// three are one year, and the rest are half a year.
export function stepSize(answered) {
    const count = Number(answered) || 0;
    if (count < 3) return 2;
    if (count < 6) return 1;
    return 0.5;
}

export function shouldStop(history) {
    const n = history.length;
    if (n >= MAX_ITEMS) return true;
    if (n < MIN_ITEMS) return false;
    const recent = history.slice(-4);
    const span = Math.max(...recent) - Math.min(...recent);
    if (span <= 0.5) return true;
    if (n >= TARGET_ITEMS && span <= 1) return true;
    return false;
}

export function placedYearFrom(history) {
    if (!history.length) return MIDDLE_YEAR;
    const recent = history.slice(-4);
    const mean = recent.reduce((sum, value) => sum + value, 0) / recent.length;
    return clampYear(Math.round(mean));
}

export function mulberry32(seed) {
    let state = Number(seed) >>> 0;
    return function random() {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = state;
        value = Math.imul(value ^ (value >>> 15), value | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

export function beginPlacement({ subject, startYear = MIDDLE_YEAR, random = Math.random, catalog = skillCatalog } = {}) {
    if (!SUBJECTS.includes(subject)) throw new Error(`Unknown subject: ${subject}`);
    const start = clampYear(startYear);
    return {
        subject,
        startYear: start,
        estimate: start,
        history: [],
        answers: [],
        strandCounts: {},
        recentSkillIds: [],
        finished: false,
        placedYear: null,
        random,
        catalog,
    };
}

export function choosePlacementSkill(session) {
    const year = clampYear(Math.round(session.estimate));
    let pool = session.catalog.filter((skill) => skill.subject === session.subject && skill.year === year);
    if (pool.length === 0) {
        const years = [...new Set(session.catalog.filter((skill) => skill.subject === session.subject).map((skill) => skill.year))];
        years.sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || a - b);
        const nearest = years[0];
        pool = session.catalog.filter((skill) => skill.subject === session.subject && skill.year === nearest);
    }
    if (pool.length === 0) throw new Error(`No skills for ${session.subject}`);

    const strands = [...new Set(pool.map((skill) => skill.strand))];
    strands.sort((a, b) => {
        const diff = (session.strandCounts[a] || 0) - (session.strandCounts[b] || 0);
        if (diff !== 0) return diff;
        return a.localeCompare(b);
    });
    let group = pool.filter((skill) => skill.strand === strands[0]);
    const fresh = group.filter((skill) => !session.recentSkillIds.includes(skill.id));
    if (fresh.length > 0) group = fresh;
    group = [...group].sort((a, b) => a.id.localeCompare(b.id));
    const index = Math.floor(session.random() * group.length);
    return group[Math.max(0, Math.min(group.length - 1, index))];
}

export function recordPlacementAnswer(session, { skill, correct = false, unsure = false } = {}) {
    if (session.finished) return session;
    const hit = unsure ? false : Boolean(correct);
    const step = stepSize(session.history.length);
    const direction = hit ? 1 : -1;
    const next = Math.min(8, Math.max(1, session.estimate + direction * step));
    session.estimate = next;
    session.history.push(next);
    session.strandCounts[skill.strand] = (session.strandCounts[skill.strand] || 0) + 1;
    session.recentSkillIds.push(skill.id);
    session.answers.push({
        skillId: skill.id,
        year: skill.year,
        strand: skill.strand,
        correct: hit,
        unsure: Boolean(unsure),
    });
    if (shouldStop(session.history)) {
        session.finished = true;
        session.placedYear = placedYearFrom(session.history);
    }
    return session;
}

// A step-function learner: correct when the item year is at or below the
// true year. Used by tests. The page uses real answers instead.
export function simulateLearner({ subject = "numeracy", trueYear, startYear = MIDDLE_YEAR, seed = 1, catalog = skillCatalog } = {}) {
    const session = beginPlacement({
        subject,
        startYear,
        random: mulberry32(seed),
        catalog,
    });
    let guard = 0;
    while (!session.finished) {
        const skill = choosePlacementSkill(session);
        recordPlacementAnswer(session, { skill, correct: skill.year <= trueYear });
        guard += 1;
        if (guard > MAX_ITEMS + 1) throw new Error("placement did not stop");
    }
    return session;
}

export function drawPlacementQuestion(skill, recentStems = [], random = Math.random) {
    // The warm-up stays on multiple choice. Hands-on models are for practice.
    const pool = forPlacement(poolForSkill(skill));
    if (pool.length === 0) throw new Error(`No questions for ${skill.id}`);
    const blocked = new Set(recentStems);
    const fresh = pool.filter((item) => !blocked.has(item.text));
    const source = fresh.length > 0 ? fresh : pool;
    const index = Math.min(source.length - 1, Math.floor(random() * source.length));
    return present(source[index]);
}

function copyCredits(existing) {
    if (!existing || !Array.isArray(existing.credits)) return [];
    return existing.credits.map((credit) => ({ session: credit.session, day: credit.day }));
}

function toppedRecord(existing, today) {
    const credits = copyCredits(existing);
    const sessions = new Set(credits.map((credit) => credit.session));
    const yesterday = addDays(today, -1);
    let serial = 1;
    const daysOf = () => new Set(credits.map((credit) => credit.day));
    function add(day) {
        let session = `placement-seed-${today}-${serial}`;
        while (sessions.has(session)) {
            serial += 1;
            session = `placement-seed-${today}-${serial}`;
        }
        credits.push({ session, day });
        sessions.add(session);
        serial += 1;
    }
    if (!daysOf().has(yesterday) && (credits.length < 3 || daysOf().size < 2)) add(yesterday);
    if (!daysOf().has(today) && daysOf().size < 2) add(today);
    while (credits.length < 3) add(daysOf().size < 2 ? yesterday : today);
    if (daysOf().size < 2) add(yesterday);
    return {
        credits,
        masteredOn: existing?.masteredOn && DAY.test(existing.masteredOn) ? existing.masteredOn : today,
        intervalDays: REVIEW_INTERVALS[0],
        dueOn: addDays(today, 1),
    };
}

export function applyPlacementSeed(progress, { subject, placedYear, today, catalog = skillCatalog }) {
    const year = clampYear(placedYear);
    if (!progress.placementYears || typeof progress.placementYears !== "object" || Array.isArray(progress.placementYears)) {
        progress.placementYears = {};
    }
    progress.placementYears[subject] = year;
    const seeded = [];
    const kept = [];
    for (const skill of catalog) {
        if (skill.subject !== subject || skill.year >= year) continue;
        const existing = progress.skills[skill.id];
        if (existing && isMastered(existing)) {
            if (!existing.dueOn) {
                const interval = REVIEW_INTERVALS.includes(existing.intervalDays) ? existing.intervalDays : REVIEW_INTERVALS[0];
                existing.intervalDays = interval;
                existing.dueOn = addDays(today, interval);
                if (!existing.masteredOn) existing.masteredOn = today;
            }
            kept.push(skill.id);
            continue;
        }
        progress.skills[skill.id] = toppedRecord(existing, today);
        seeded.push(skill.id);
    }
    return { seeded, kept, placedYear: year };
}

export function recommendedSkills(subject, placedYear, progress, today, catalog = skillCatalog) {
    const year = clampYear(placedYear);
    const learning = catalog.filter((skill) => skill.subject === subject && skillStatus(skill, progress, today, catalog) === "learning");
    const strandOrder = (STRANDS[subject] || []).map(([id]) => id);
    const byStrand = (a, b) => {
        const diff = strandOrder.indexOf(a.strand) - strandOrder.indexOf(b.strand);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name);
    };
    const atYear = learning.filter((skill) => skill.year === year).sort(byStrand);
    if (atYear.length > 0) return atYear;
    const years = [...new Set(learning.map((skill) => skill.year))].sort((a, b) => a - b);
    const nextYear = years.find((item) => item >= year) ?? years[years.length - 1];
    if (nextYear == null) return [];
    return learning.filter((skill) => skill.year === nextYear).sort(byStrand);
}

export function resultCopy({ placedYear, source, nextYear }) {
    const opening = source === "adult"
        ? `Year ${placedYear} is where your adventure starts. A grown-up helped choose it.`
        : `Year ${placedYear} is where your adventure starts. Your tries helped us find a friendly next step.`;
    const check = " Earlier skills come back soon for a gentle check, so they stay fresh.";
    const mindset = " This is a starting point, not a finish line.";
    if (nextYear && nextYear !== placedYear) {
        return `${opening} You already know the skills around that year, so the next open ones are in Year ${nextYear}.${check}`;
    }
    return `${opening}${check}${mindset}`;
}

export function emptyPlacement() {
    return { version: 1, introSeen: false, subjects: {} };
}

function cleanSubject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const placedYear = value.placedYear;
    if (!Number.isInteger(placedYear) || placedYear < 1 || placedYear > 8) return null;
    const start = value.startYear;
    return {
        placedYear,
        source: value.source === "adult" ? "adult" : "warmup",
        startYear: Number.isInteger(start) && start >= 1 && start <= 8 ? start : null,
        takenOn: typeof value.takenOn === "string" && DAY.test(value.takenOn) ? value.takenOn : null,
    };
}

export function normalizePlacement(data) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1) return emptyPlacement();
    const subjects = {};
    const source = data.subjects && typeof data.subjects === "object" ? data.subjects : {};
    for (const subject of SUBJECTS) {
        const clean = cleanSubject(source[subject]);
        if (clean) subjects[subject] = clean;
    }
    return {
        version: 1,
        introSeen: data.introSeen === true,
        subjects,
    };
}

export function loadPlacement(storage) {
    try {
        const raw = storage.getItem(PLACEMENT_KEY);
        if (!raw) return emptyPlacement();
        return normalizePlacement(JSON.parse(raw));
    } catch {
        return emptyPlacement();
    }
}

export function savePlacement(storage, placement) {
    try {
        storage.setItem(PLACEMENT_KEY, JSON.stringify(normalizePlacement(placement)));
    } catch {
        // The warm-up result stays in memory if the device refuses storage.
    }
}

export function markIntroSeen(storage) {
    const current = loadPlacement(storage);
    current.introSeen = true;
    savePlacement(storage, current);
    return current;
}

export function rememberPlacement(storage, { subject, placedYear, source, startYear, today }) {
    const current = loadPlacement(storage);
    current.introSeen = true;
    current.subjects[subject] = {
        placedYear: clampYear(placedYear),
        source: source === "adult" ? "adult" : "warmup",
        startYear: Number.isInteger(startYear) ? clampYear(startYear) : null,
        takenOn: typeof today === "string" && DAY.test(today) ? today : null,
    };
    savePlacement(storage, current);
    return current;
}

export function adultGateAccepts(value) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) return false;
    return Number(text) === ADULT_GATE.product;
}
