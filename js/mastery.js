// Mastery evidence on this device.
//
// A session is one page load. A first-try correct answer adds at most one
// credit for that skill in that session. A second try, or a revealed
// answer, does not add a credit and does not wipe earlier credits.
//
// A hint on that first try still earns credit. A nudge keeps three quarters
// of it. A strategy or a near-complete step keeps half. The credit is never
// blocked, and a miss does not wipe it.
//
// A skill is mastered after credits that add up to 3, from sessions on at
// least 2 different days. An unhinted first try counts as 1. Two full
// credits (nearly mastered) are enough to unlock the next skill, so a child
// is not stuck waiting for the third day.
//
// Reviews use expanding gaps: 1, 3, 7, 14, 30, then 60 days. A first-try
// review moves to the next gap. A second-try review keeps the same gap. A
// revealed answer sets the next review for tomorrow. Mastery is kept.
//
// placementYears is the latest suggested start from the warm-up. It is
// optional. Missing it on an older save means there is no ceiling.

import { BAG_KEY } from "./bag.js";

export const PROGRESS_KEY = "futureminds.progress.v1";
export const MASTERY_SESSIONS = 3;
export const MASTERY_DAYS = 2;
export const NEARLY_SESSIONS = 2;
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function emptyProgress() {
    return { version: 1, bagMigrated: false, placementYears: {}, skills: {} };
}

export function todayIso(now = new Date()) {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function addDays(iso, days) {
    const [year, month, day] = iso.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    date.setDate(date.getDate() + days);
    return todayIso(date);
}

let sessionSerial = 0;

export function createSessionId(now = Date.now()) {
    sessionSerial += 1;
    const salt = Math.floor(Math.random() * 1e9);
    return `s-${now}-${sessionSerial}-${salt}`;
}

export function expandInterval(current) {
    const index = REVIEW_INTERVALS.indexOf(current);
    if (index === -1) return REVIEW_INTERVALS[0];
    return REVIEW_INTERVALS[Math.min(index + 1, REVIEW_INTERVALS.length - 1)];
}

function blankRecord() {
    return {
        credits: [],
        masteredOn: null,
        intervalDays: REVIEW_INTERVALS[0],
        dueOn: null,
    };
}

function cleanRecord(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return blankRecord();
    const credits = [];
    const seen = new Set();
    if (Array.isArray(value.credits)) {
        for (const credit of value.credits) {
            if (!credit || typeof credit.session !== "string" || !DAY.test(credit.day)) continue;
            if (seen.has(credit.session)) continue;
            seen.add(credit.session);
            const entry = { session: credit.session, day: credit.day };
            if (typeof credit.weight === "number" && credit.weight > 0 && credit.weight < 1) {
                entry.weight = credit.weight <= 0.625 ? 0.5 : 0.75;
            }
            credits.push(entry);
        }
    }
    const intervalDays = REVIEW_INTERVALS.includes(value.intervalDays) ? value.intervalDays : REVIEW_INTERVALS[0];
    return {
        credits,
        masteredOn: typeof value.masteredOn === "string" && DAY.test(value.masteredOn) ? value.masteredOn : null,
        intervalDays,
        dueOn: typeof value.dueOn === "string" && DAY.test(value.dueOn) ? value.dueOn : null,
    };
}

export function sessionCount(record) {
    return record?.credits?.length ?? 0;
}

// A hint trims the credit and never removes it. Weights stay on eighths so
// the totals do not drift.
export function hintCreditWeight(level) {
    const step = Number(level) || 0;
    if (step >= 2) return 0.5;
    if (step === 1) return 0.75;
    return 1;
}

export function creditWeight(credit) {
    const weight = credit?.weight;
    if (typeof weight === "number" && weight > 0 && weight <= 1) return weight;
    return 1;
}

export function creditTotal(record) {
    return (record?.credits ?? []).reduce((sum, credit) => sum + creditWeight(credit), 0);
}

export function dayCount(record) {
    return new Set((record?.credits ?? []).map((credit) => credit.day)).size;
}

export function isMastered(record) {
    return creditTotal(record) >= MASTERY_SESSIONS && dayCount(record) >= MASTERY_DAYS;
}

export function isNearly(record) {
    return creditTotal(record) >= NEARLY_SESSIONS || isMastered(record);
}

export function isUnlocked(skill, progress) {
    return skill.prerequisites.every((id) => isNearly(progress.skills?.[id]));
}

// A placement ceiling keeps later years locked until the child has a real
// first try at the placed year. Seed credits use a placement-seed session
// id, so they do not lift the ceiling. Mastered skills stay mastered.
function heldAbovePlacement(skill, progress, catalog) {
    const ceiling = progress?.placementYears?.[skill.subject];
    if (!Number.isInteger(ceiling) || skill.year <= ceiling) return false;
    if (!Array.isArray(catalog)) return true;
    const lifted = catalog.some((item) => {
        if (!item || item.subject !== skill.subject || item.year !== ceiling) return false;
        const credits = progress.skills?.[item.id]?.credits;
        if (!Array.isArray(credits)) return false;
        return credits.some((credit) => credit && typeof credit.session === "string" && !credit.session.startsWith("placement-seed-"));
    });
    return !lifted;
}

export function skillStatus(skill, progress, today, catalog) {
    if (!isUnlocked(skill, progress)) return "locked";
    const record = progress.skills?.[skill.id];
    if (isMastered(record)) {
        if (!record.dueOn || record.dueOn <= today) return "due";
        return "mastered";
    }
    if (heldAbovePlacement(skill, progress, catalog)) return "locked";
    return "learning";
}

export function statusLabel(status) {
    if (status === "locked") return "Locked";
    if (status === "learning") return "Learning";
    if (status === "mastered") return "Mastered";
    if (status === "due") return "Due for review";
    return status;
}

export function progressPhrase(record) {
    const sessions = sessionCount(record);
    const days = dayCount(record);
    if (isMastered(record)) return "Mastered by careful first tries on different days.";
    if (sessions === 0) return "No first-try credit yet. A careful first answer starts it.";
    const tries = sessions === 1 ? "1 first try" : `${sessions} first tries`;
    const dayWord = days === 1 ? "1 day" : `${days} days`;
    const base = `${tries} on ${dayWord}. Mastery needs 3 first tries on at least 2 days.`;
    const hinted = (record?.credits ?? []).some((credit) => creditWeight(credit) < 1);
    if (!hinted) return base;
    return `${base} A hint still counts. A try without a hint counts a little more.`;
}

export function masteryCheer(skill) {
    return `${skill.name} grew with careful practice.`;
}

function ensure(progress, skillId) {
    if (!progress.skills[skillId]) progress.skills[skillId] = blankRecord();
    return progress.skills[skillId];
}

// Returns whether this answer newly mastered the skill. Review scheduling
// runs only when the skill was already mastered before this answer.
export function recordAnswer(progress, event) {
    const record = ensure(progress, event.skillId);
    const wasMastered = isMastered(record);
    if (event.firstTry && !record.credits.some((credit) => credit.session === event.sessionId)) {
        const entry = { session: event.sessionId, day: event.today };
        const weight = hintCreditWeight(event.hintLevel);
        if (weight < 1) entry.weight = weight;
        record.credits.push(entry);
    }
    if (!wasMastered && isMastered(record)) {
        record.masteredOn = event.today;
        record.intervalDays = REVIEW_INTERVALS[0];
        record.dueOn = addDays(event.today, record.intervalDays);
        return { newlyMastered: true };
    }
    if (wasMastered) {
        if (event.firstTry) record.intervalDays = expandInterval(record.intervalDays);
        else if (event.revealed) record.intervalDays = REVIEW_INTERVALS[0];
        record.dueOn = addDays(event.today, record.intervalDays);
    }
    return { newlyMastered: false };
}

export function normalizeProgress(data) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1) return emptyProgress();
    const skills = {};
    if (data.skills && typeof data.skills === "object" && !Array.isArray(data.skills)) {
        for (const [id, record] of Object.entries(data.skills)) {
            if (typeof id === "string" && id) skills[id] = cleanRecord(record);
        }
    }
    return {
        version: 1,
        bagMigrated: data.bagMigrated === true,
        placementYears: cleanPlacementYears(data.placementYears),
        skills,
    };
}

function cleanPlacementYears(value) {
    const years = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return years;
    for (const subject of ["numeracy", "literacy"]) {
        const year = value[subject];
        if (Number.isInteger(year) && year >= 1 && year <= 8) years[subject] = year;
    }
    return years;
}

export function loadProgress(storage) {
    try {
        const raw = storage.getItem(PROGRESS_KEY);
        if (!raw) return emptyProgress();
        return normalizeProgress(JSON.parse(raw));
    } catch {
        return emptyProgress();
    }
}

export function saveProgress(storage, progress) {
    try {
        storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
        // Evidence stays in memory for this page if the device refuses storage.
    }
}

// Split a saved subject:grade bag into per-skill bags. Questions already
// seen in that grade stay at the end of each skill's bag, so the unseen
// ones still come first. Existing skill slots are left as they are.
export function migrateQuestionBags(storage, groupsForSlot) {
    let bag = {};
    try {
        const raw = storage.getItem(BAG_KEY);
        bag = raw ? JSON.parse(raw) : {};
        if (!bag || typeof bag !== "object" || Array.isArray(bag)) bag = {};
    } catch {
        return;
    }
    let changed = false;
    for (const [slot, entry] of Object.entries(bag)) {
        if (slot.startsWith("skill:")) continue;
        if (!entry || !Array.isArray(entry.order) || !Number.isInteger(entry.cursor)) continue;
        const groups = groupsForSlot(slot);
        if (!groups) continue;
        const seen = new Set(entry.order.slice(0, Math.max(0, entry.cursor)));
        for (const group of groups) {
            const key = `skill:${group.id}`;
            if (bag[key]) continue;
            const stemSet = new Set(group.stems);
            const known = entry.order.filter((stem) => stemSet.has(stem));
            const missing = group.stems.filter((stem) => !known.includes(stem));
            const unseen = known.filter((stem) => !seen.has(stem));
            const already = known.filter((stem) => seen.has(stem));
            const order = [...missing, ...unseen, ...already];
            if (new Set(order).size !== group.stems.length) continue;
            const finished = missing.length + unseen.length === 0;
            bag[key] = { order, cursor: finished ? order.length : 0 };
            changed = true;
        }
    }
    if (!changed) return;
    try {
        storage.setItem(BAG_KEY, JSON.stringify(bag));
    } catch {
        // The old bag remains readable if the write fails.
    }
}
