// White-hat rewards. Unlocks come from mastery, finished reviews, worked
// examples, hint-ladder persistence ("kept trying"), and Leader Mission
// badges. They celebrate effort. There is no random draw, no timer, no
// streak to lose, no leaderboard, and nothing to buy.
//
// Existing progress, hints, and badges are the source for a backfill, so a
// child who already practised finds their unlocks waiting. An unlock is
// never taken away.

import { isMastered, REVIEW_INTERVALS } from "./mastery.js";
import { badges, VIRTUE_ORDER } from "./missions.js";

export const REWARDS_KEY = "futureminds.rewards.v1";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function masteryItem(id, kind, need, name, unit, earnedLine) {
    return { id, kind, source: "mastery", need, name, unit, earnedLine };
}

function trackItem(id, kind, source, need, name, unit, earnedLine) {
    return { id, kind, source, need, name, unit, earnedLine };
}

const PRACTICE = [
    masteryItem("map-sprouts", "map", 1, "Sprouts", "skills mastered", "Sprouts grew on the map because a skill became yours."),
    masteryItem("pin-star", "pin", 1, "Star pin", "skills mastered", "A star pin grew from a skill you mastered. Careful practice did that."),
    masteryItem("map-stones", "map", 3, "Path stones", "skills mastered", "Path stones grew because you kept building skills."),
    masteryItem("pin-ribbon", "pin", 5, "Ribbon", "skills mastered", "A ribbon grew from skills you mastered on different days."),
    masteryItem("map-bridge", "map", 8, "Bridge", "skills mastered", "A bridge grew on the map. You carried your learning across it."),
    masteryItem("backpack", "backpack", 8, "Backpack", "skills mastered", "A backpack grew from the skills you have carried so far."),
    masteryItem("map-camp", "map", 15, "Camp", "skills mastered", "A camp grew on the high ground because so many skills are yours."),
    masteryItem("cape", "cape", 15, "Cape", "skills mastered", "A cape grew from the progress you built, one skill at a time."),
    trackItem("map-birds", "map", "review", 1, "Birds", "reviews finished", "Birds came to the map because you came back for a review."),
    trackItem("pin-flower", "pin", "review", 3, "Flower pin", "reviews finished", "A flower pin grew because reviews helped the learning stay."),
    trackItem("map-boat", "map", "example", 1, "Boat", "worked examples finished", "A boat grew because you walked through a worked example."),
    trackItem("pin-compass", "pin", "example", 2, "Compass pin", "worked examples finished", "A compass pin grew because you followed the steps of more than one example."),
    trackItem("map-lanterns", "map", "kept-trying", 1, "Lanterns", "times you kept trying", "Lanterns grew because you kept trying instead of stopping."),
    trackItem("pin-lantern", "pin", "kept-trying", 4, "Lantern pin", "times you kept trying", "A lantern pin grew because you asked for a hint and stayed with the problem."),
];

const VIRTUE_ITEMS = VIRTUE_ORDER.flatMap((virtue) => {
    const badge = badges[virtue];
    const name = badge.name.toLowerCase();
    return [
        {
            id: `pin-${virtue}`,
            kind: "pin",
            source: "badge",
            need: virtue,
            name: `${badge.name} pin`,
            earnedLine: `The ${name} pin grew from the ${name} badge you earned.`,
        },
        {
            id: `banner-${virtue}`,
            kind: "map",
            source: "badge",
            need: virtue,
            name: `${badge.name} banner`,
            earnedLine: `A ${name} banner grew on the map from the badge you earned.`,
        },
    ];
});

export const REWARDS = [...PRACTICE, ...VIRTUE_ITEMS];

const BY_ID = new Map(REWARDS.map((item) => [item.id, item]));

export function rewardById(id) {
    return BY_ID.get(id) || null;
}

export function emptyRewards() {
    return {
        version: 1,
        activity: { reviews: 0, examples: 0, keptTrying: 0 },
        unlocked: {},
        pending: [],
        decorOn: {},
        welcomed: false,
    };
}

function cleanCount(value) {
    const count = Number(value);
    if (!Number.isInteger(count) || count < 0) return 0;
    return count;
}

export function normalizeRewards(data) {
    const blank = emptyRewards();
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1) return blank;
    const activity = data.activity && typeof data.activity === "object" ? data.activity : {};
    const unlocked = {};
    if (data.unlocked && typeof data.unlocked === "object" && !Array.isArray(data.unlocked)) {
        for (const [id, entry] of Object.entries(data.unlocked)) {
            const item = rewardById(id);
            if (!item || !entry || typeof entry !== "object") continue;
            if (!DAY.test(entry.on || "")) continue;
            unlocked[id] = { on: entry.on, source: item.source };
        }
    }
    const pending = [];
    if (Array.isArray(data.pending)) {
        for (const id of data.pending) {
            if (typeof id === "string" && unlocked[id] && !pending.includes(id)) pending.push(id);
        }
    }
    const decorOn = {};
    if (data.decorOn && typeof data.decorOn === "object" && !Array.isArray(data.decorOn)) {
        for (const [id, on] of Object.entries(data.decorOn)) {
            const item = rewardById(id);
            if (!item || item.kind !== "map" || !unlocked[id]) continue;
            decorOn[id] = on === true;
        }
    }
    return {
        version: 1,
        activity: {
            reviews: cleanCount(activity.reviews),
            examples: cleanCount(activity.examples),
            keptTrying: cleanCount(activity.keptTrying),
        },
        unlocked,
        pending,
        decorOn,
        welcomed: data.welcomed === true,
    };
}

export function masteredCount(progress) {
    let total = 0;
    for (const record of Object.values(progress?.skills || {})) {
        if (isMastered(record)) total += 1;
    }
    return total;
}

// A first-try review widens the gap. The step along that ladder is how
// many expanding reviews we can see on an older save.
export function derivedReviews(progress) {
    let total = 0;
    for (const record of Object.values(progress?.skills || {})) {
        if (!isMastered(record)) continue;
        const index = REVIEW_INTERVALS.indexOf(record.intervalDays);
        if (index > 0) total += index;
    }
    return total;
}

export function derivedExamples(hints) {
    let total = 0;
    for (const record of Object.values(hints?.skills || {})) {
        if (record && typeof record.exampleOn === "string" && record.exampleOn) total += 1;
    }
    return total;
}

export function derivedKeptTrying(hints) {
    let total = 0;
    for (const record of Object.values(hints?.skills || {})) {
        const count = Number(record?.hintCount);
        if (Number.isInteger(count) && count > 0) total += count;
    }
    return total;
}

export function derivedBadges(missions) {
    const earned = [];
    for (const id of VIRTUE_ORDER) {
        if (missions?.badges?.[id]) earned.push(id);
    }
    return earned;
}

export function deriveEvidence(sources = {}) {
    return {
        mastered: masteredCount(sources.progress),
        reviews: derivedReviews(sources.progress),
        examples: derivedExamples(sources.hints),
        keptTrying: derivedKeptTrying(sources.hints),
        badges: derivedBadges(sources.missions),
    };
}

function haveFor(item, evidence) {
    if (item.source === "mastery") return evidence.mastered;
    if (item.source === "review") return evidence.reviews;
    if (item.source === "example") return evidence.examples;
    if (item.source === "kept-trying") return evidence.keptTrying;
    return evidence.badges.includes(item.need) ? 1 : 0;
}

export function isEarned(item, evidence) {
    if (item.source === "badge") return evidence.badges.includes(item.need);
    return haveFor(item, evidence) >= item.need;
}

export function growingLine(item, evidence) {
    if (item.source === "badge") {
        return `${item.name} is still growing. It arrives with the ${item.need} badge.`;
    }
    return `Still growing: ${item.name}. ${haveFor(item, evidence)} of ${item.need} ${item.unit}.`;
}

export function addActivity(record, kind) {
    const clean = normalizeRewards(record);
    const activity = { ...clean.activity };
    if (kind === "review") activity.reviews += 1;
    else if (kind === "example") activity.examples += 1;
    else if (kind === "kept-trying") activity.keptTrying += 1;
    return { ...clean, activity };
}

// Merge stored counters with what progress, hints, and badges already show.
// The larger number wins, so a second-try review or a repeated example is
// kept, and an older save is filled in. Unlocks are only added.
export function syncRewards(record, sources, today) {
    const clean = normalizeRewards(record);
    const derived = deriveEvidence(sources);
    const activity = {
        reviews: Math.max(clean.activity.reviews, derived.reviews),
        examples: Math.max(clean.activity.examples, derived.examples),
        keptTrying: Math.max(clean.activity.keptTrying, derived.keptTrying),
    };
    const evidence = {
        mastered: derived.mastered,
        reviews: activity.reviews,
        examples: activity.examples,
        keptTrying: activity.keptTrying,
        badges: derived.badges,
    };
    const unlocked = { ...clean.unlocked };
    const pending = new Set(clean.pending.filter((id) => unlocked[id]));
    const decorOn = { ...clean.decorOn };
    const day = DAY.test(today || "") ? today : null;
    for (const item of REWARDS) {
        if (!isEarned(item, evidence) || !day) continue;
        if (!unlocked[item.id]) {
            unlocked[item.id] = { on: day, source: item.source };
            if (clean.welcomed) pending.add(item.id);
        }
        if (item.kind === "map" && decorOn[item.id] === undefined) decorOn[item.id] = true;
    }
    for (const id of Object.keys(decorOn)) {
        if (!unlocked[id]) delete decorOn[id];
    }
    return {
        version: 1,
        activity,
        unlocked,
        pending: [...pending],
        decorOn,
        welcomed: true,
    };
}

export function setDecor(record, id, on) {
    const clean = normalizeRewards(record);
    const item = rewardById(id);
    if (!item || item.kind !== "map" || !clean.unlocked[id]) return clean;
    return { ...clean, decorOn: { ...clean.decorOn, [id]: on === true } };
}

export function clearPending(record) {
    const clean = normalizeRewards(record);
    return { ...clean, pending: [] };
}

export function unlockedIds(record) {
    return new Set(Object.keys(normalizeRewards(record).unlocked));
}

export function loadRewards(storage) {
    try {
        const raw = storage.getItem(REWARDS_KEY);
        if (!raw) return emptyRewards();
        return normalizeRewards(JSON.parse(raw));
    } catch {
        return emptyRewards();
    }
}

export function saveRewards(storage, record) {
    const clean = normalizeRewards(record);
    try {
        storage.setItem(REWARDS_KEY, JSON.stringify(clean));
    } catch {
        // Unlocks stay in memory for this page if the device refuses storage.
    }
    return clean;
}

export function activeDecorations(record) {
    const clean = normalizeRewards(record);
    return Object.entries(clean.decorOn)
        .filter(([, on]) => on === true)
        .map(([id]) => id);
}
