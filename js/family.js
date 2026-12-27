// On-device notes for a parent or teacher. Nothing here is sent anywhere.
// The multiplication question that opens the page is not a security lock.
// Wording praises effort and strategy. It does not grade a child and it
// does not compare them with anyone else.
//
// Import combines two devices. Credits are united and a lighter hint
// weight never replaces a fuller one, so mastery does not go backwards.

import { AVATAR_KEY, normalizeAvatar } from "./avatar.js";
import { BAG_KEY } from "./bag.js";
import { cast } from "./cast.js";
import {
    HINTS_KEY,
    loadHints,
    normalizeHints,
} from "./scaffold.js";
import {
    MASTERY_DAYS,
    PROGRESS_KEY,
    REVIEW_INTERVALS,
    addDays,
    creditTotal,
    creditWeight,
    isMastered,
    loadProgress,
    normalizeProgress,
    skillStatus,
    todayIso,
} from "./mastery.js";
import { MISSIONS_KEY, badges, loadMissions, missions, normalizeMissions } from "./missions.js";
import {
    PLACEMENT_KEY,
    loadPlacement,
    normalizePlacement,
} from "./placement.js";
import {
    REWARDS_KEY,
    loadRewards,
    normalizeRewards,
    unlockedIds,
} from "./rewards.js";
import { STRANDS, skills as skillCatalog, strandLabel } from "./skills.js";
import { AUDIO_KEY, normalizeAudioPrefs } from "./read-aloud.js";
import { VISITS_KEY, loadVisits, normalizeVisits } from "./visits.js";

export const PRACTICE_LIMIT = 3;
export const HEAVY_HINT_COUNT = 3;
export const HEAVY_HINT_LEVEL = 2;
export const IMPORT_BYTE_LIMIT = 2_000_000;

export const STORE_KEYS = [
    PROGRESS_KEY,
    PLACEMENT_KEY,
    HINTS_KEY,
    MISSIONS_KEY,
    REWARDS_KEY,
    AVATAR_KEY,
    BAG_KEY,
    VISITS_KEY,
    AUDIO_KEY,
];

const STORE_LABELS = {
    [PROGRESS_KEY]: "practice",
    [PLACEMENT_KEY]: "starting year",
    [HINTS_KEY]: "hints",
    [MISSIONS_KEY]: "missions",
    [REWARDS_KEY]: "rewards",
    [AVATAR_KEY]: "look",
    [BAG_KEY]: "question order",
    [VISITS_KEY]: "session counts",
    [AUDIO_KEY]: "sound",
};

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const FAMILY_KEY = /^futureminds\.[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/;

const SEL_PLAIN = {
    "self-awareness": "noticing your own thinking",
    "self-management": "staying with a plan",
    "social-awareness": "noticing what someone else might need",
    "relationship-skills": "listening and working with others",
    "responsible-decision-making": "choosing a next step and owning it",
};

const FAMILY_PLAIN = {
    intellectual: "an intellectual virtue",
    moral: "a moral virtue",
    civic: "a civic virtue",
    performance: "a performance virtue",
};

const ASKS = {
    curiosity: "Ask what they noticed before they answered, and what they might look at next time. Noticing is a strategy they can practise.",
    kindness: "Ask who else was in the story, and what that person might have needed. More than one kind choice can be a good one.",
    courage: "Ask what felt unsure, and what helped them take the next step anyway. Courage grows from tries.",
    perseverance: "Ask where the work felt stuck, and what they tried next. Staying with it is the skill.",
    honesty: "Ask about a moment in the story where telling the truth could also be kind. Honesty can be gentle and still be clear.",
    responsibility: "Ask what plan they made and how they saw it through. Finishing a plan is how responsibility grows.",
    teamwork: "Ask whose idea they listened to, and what they added after that. Teamwork grows when people listen first.",
};

const FALLBACK_VIRTUES = ["curiosity", "kindness", "responsibility"];

export const STARTER_INTRO = "These come from the Leader Missions. The values follow the Jubilee Centre virtues and CASEL's social and emotional skills. There is no single right answer, and this is not a comparison with anyone else.";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function pathLabel(subject) {
    if (subject === "literacy") return "English grammar";
    if (subject === "numeracy") return "Numeracy";
    return subject;
}

export function formatDay(iso) {
    if (!DAY.test(iso || "")) return iso || "";
    const [year, month, day] = iso.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return `${WEEKDAYS[date.getDay()]} ${day} ${MONTHS[month - 1]} ${year}`;
}

export function shortDay(iso) {
    if (!DAY.test(iso || "")) return iso || "";
    const [year, month, day] = iso.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return `${WEEKDAYS[date.getDay()].slice(0, 3)} ${day}`;
}

export function lastDays(today, count = 7) {
    const days = [];
    for (let offset = count - 1; offset >= 0; offset -= 1) {
        days.push(addDays(today, -offset));
    }
    return days;
}

function listNames(names) {
    const clean = names.filter(Boolean);
    if (clean.length === 0) return "";
    const cap = 4;
    if (clean.length > cap) {
        const extra = clean.length - cap;
        return `${clean.slice(0, cap).join(", ")}, and ${extra} more`;
    }
    if (clean.length === 1) return clean[0];
    if (clean.length === 2) return `${clean[0]} and ${clean[1]}`;
    return `${clean.slice(0, -1).join(", ")}, and ${clean[clean.length - 1]}`;
}

function daysBetween(earlier, later) {
    if (!DAY.test(earlier || "") || !DAY.test(later || "")) return 0;
    const [y1, m1, d1] = earlier.split("-").map(Number);
    const [y2, m2, d2] = later.split("-").map(Number);
    const start = Date.UTC(y1, m1 - 1, d1);
    const end = Date.UTC(y2, m2 - 1, d2);
    return Math.round((end - start) / 86400000);
}

function rungName(level) {
    if (level >= 3) return "a near-complete step";
    if (level === 2) return "a strategy";
    if (level === 1) return "a nudge";
    return "a hint";
}

function isHeavy(hint) {
    const count = Number(hint?.hintCount) || 0;
    const level = Number(hint?.maxLevel) || 0;
    return count >= HEAVY_HINT_COUNT || level >= HEAVY_HINT_LEVEL;
}

function blankCounts() {
    return { mastered: 0, learning: 0, due: 0, waiting: 0 };
}

function countKey(status) {
    if (status === "mastered") return "mastered";
    if (status === "due") return "due";
    if (status === "learning") return "learning";
    return "waiting";
}

export function practiceNext(progress, hints, today, catalog = skillCatalog) {
    const stored = hints?.skills || {};
    const candidates = [];
    for (const skill of catalog) {
        const status = skillStatus(skill, progress, today, catalog);
        if (status !== "due" && status !== "learning") continue;
        const hint = stored[skill.id];
        const hintCount = Number(hint?.hintCount) || 0;
        const maxLevel = Number(hint?.maxLevel) || 0;
        const heavy = isHeavy(hint);
        const record = progress?.skills?.[skill.id];
        let rank = 0;
        let reason = "learning";
        if (status === "due") {
            reason = "due";
            const overdue = Math.max(0, daysBetween(record?.dueOn, today));
            rank = 300 + overdue * 2 + (heavy ? 40 : 0) + maxLevel * 5 + hintCount;
        } else if (heavy) {
            reason = "hints";
            rank = 200 + maxLevel * 10 + hintCount;
        } else {
            rank = 100 - skill.year + Math.min(creditTotal(record), 2);
        }
        candidates.push({
            skillId: skill.id,
            name: skill.name,
            subject: skill.subject,
            path: pathLabel(skill.subject),
            strand: strandLabel(skill.subject, skill.strand),
            year: skill.year,
            reason,
            heavy,
            dueOn: record?.dueOn || null,
            hintCount,
            maxLevel,
            rung: rungName(maxLevel),
            rank,
        });
    }
    candidates.sort((a, b) => b.rank - a.rank || a.year - b.year || a.name.localeCompare(b.name) || a.skillId.localeCompare(b.skillId));
    return candidates.slice(0, PRACTICE_LIMIT).map((item) => ({
        ...item,
        line: practiceLine(item),
    }));
}

function practiceLine(item) {
    const where = `${item.name} (${item.path}, Year ${item.year})`;
    if (item.reason === "due" && item.heavy) {
        return `${where} is ready for a review, and tries have leaned on ${item.rung}. A worked example first, then one careful try, is a useful way back in.`;
    }
    if (item.reason === "due") {
        return `${where} is ready for a short review. A careful first try moves the next review further out.`;
    }
    if (item.reason === "hints") {
        return `${where} is still growing, and tries have leaned on ${item.rung}. That is a useful signal to slow down and use one smaller hint.`;
    }
    return `${where} is open. A careful first try is enough to grow it.`;
}

export function goingWell({ progress, missions, rewards, visits, today, catalog = skillCatalog }) {
    const lines = [];
    let stuck = 0;
    let fresh = 0;
    const recent = [];
    const week = new Set(lastDays(today, 7));
    for (const skill of catalog) {
        const record = progress?.skills?.[skill.id];
        const status = skillStatus(skill, progress, today, catalog);
        if (isMastered(record)) stuck += 1;
        if (status === "mastered") fresh += 1;
        if (record?.masteredOn && week.has(record.masteredOn)) recent.push(skill.name);
    }
    if (stuck > 0) {
        const noun = stuck === 1 ? "skill has" : "skills have";
        lines.push(`${stuck} ${noun} stuck through careful practice on at least ${MASTERY_DAYS} different days.`);
    }
    if (fresh > 0) {
        const noun = fresh === 1 ? "skill is" : "skills are";
        lines.push(`${fresh} ${noun} still fresh, with a review scheduled further out.`);
    }
    if (recent.length > 0) {
        lines.push(`This week, careful practice helped ${listNames(recent)} stick.`);
    }
    const days = lastDays(today, 7);
    const sessions = days.reduce((sum, day) => sum + (visits?.days?.[day] || 0), 0);
    const active = days.filter((day) => (visits?.days?.[day] || 0) > 0).length;
    if (sessions > 0) {
        const sessionWord = sessions === 1 ? "session" : "sessions";
        const dayWord = active === 1 ? "day" : "days";
        lines.push(`${sessions} ${sessionWord} on ${active} ${dayWord} this week. Showing up is the strategy that makes practice stick.`);
    }
    const badgeCount = Object.keys(missions?.badges || {}).length;
    if (badgeCount > 0) {
        const noun = badgeCount === 1 ? "character badge marks" : "character badges mark";
        lines.push(`${badgeCount} ${noun} a mission they finished. The words praise effort, a strategy, or a kind choice.`);
    }
    const grown = Object.keys(rewards?.unlocked || {}).length;
    if (grown > 0) {
        const noun = grown === 1 ? "reward has" : "rewards have";
        lines.push(`${grown} ${noun} grown from practice. They mark effort, and nothing was left to chance.`);
    }
    if (lines.length === 0) {
        lines.push("Nothing is stored on this device yet. The first careful try is a strong start.");
    }
    return lines;
}

function virtueMeta(virtue) {
    const badge = badges[virtue];
    const mission = missions.find((item) => item.virtue === virtue) || null;
    const person = badge ? cast.find((item) => item.id === badge.mentorId) : null;
    return { badge, mission, person };
}

function choiceSentence(mission, entry) {
    const picks = [];
    for (const pick of entry?.choices || []) {
        const step = mission.steps[pick.step];
        const choice = step?.choices?.find((item) => item.id === pick.choiceId);
        if (choice) picks.push(choice.text);
    }
    if (picks.length === 0) {
        return `They finished “${mission.title}”. There is no single right answer.`;
    }
    const chosen = picks.map((text) => `“${text}”`).join(", ");
    return `In “${mission.title}” they chose ${chosen}. There is no single right answer.`;
}

function starterFromMission(mission, entry) {
    const person = cast.find((item) => item.id === mission.mentorId);
    const meta = virtueMeta(mission.virtue);
    return {
        virtue: mission.virtue,
        name: meta.badge?.name || mission.virtue,
        mentor: person?.name || "",
        family: FAMILY_PLAIN[mission.family] || mission.family,
        sel: SEL_PLAIN[mission.sel] || mission.sel,
        finished: true,
        line: `${meta.badge?.name || mission.virtue} with ${person?.name || "a mentor"} (${FAMILY_PLAIN[mission.family] || mission.family}, ${SEL_PLAIN[mission.sel] || mission.sel}). ${choiceSentence(mission, entry)} ${ASKS[mission.virtue] || ""}`.trim(),
    };
}

function invitation(virtue) {
    const meta = virtueMeta(virtue);
    const mission = meta.mission;
    const family = mission ? FAMILY_PLAIN[mission.family] : "a character virtue";
    const sel = mission ? SEL_PLAIN[mission.sel] : "a social and emotional skill";
    return {
        virtue,
        name: meta.badge?.name || virtue,
        mentor: meta.person?.name || "",
        family,
        sel,
        finished: false,
        line: `${meta.badge?.name || virtue} with ${meta.person?.name || "a mentor"} (${family}, ${sel}). When that story comes up, you could sit with it together. ${ASKS[virtue] || ""}`.trim(),
    };
}

export function conversationStarters(missionsRecord, limit = PRACTICE_LIMIT) {
    const record = normalizeMissions(missionsRecord);
    const done = Object.entries(record.completed)
        .map(([id, entry]) => ({ id, entry, mission: missions.find((item) => item.id === id) }))
        .filter((item) => item.mission)
        .sort((a, b) => (a.entry.on < b.entry.on ? 1 : a.entry.on > b.entry.on ? -1 : a.id.localeCompare(b.id)));
    const picked = [];
    const seen = new Set();
    for (const item of done) {
        if (seen.has(item.mission.virtue)) continue;
        seen.add(item.mission.virtue);
        picked.push(starterFromMission(item.mission, item.entry));
        if (picked.length === limit) return picked;
    }
    const target = picked.length === 0 ? Math.min(3, limit) : Math.max(2, picked.length);
    for (const virtue of FALLBACK_VIRTUES) {
        if (picked.length >= target || picked.length >= limit) break;
        if (seen.has(virtue)) continue;
        seen.add(virtue);
        picked.push(invitation(virtue));
    }
    return picked.slice(0, limit);
}

export function weeklySummary({ progress, missions: missionRecord, visits, today, catalog = skillCatalog }) {
    const days = lastDays(today, 7);
    const daySet = new Set(days);
    const sessions = days.map((day) => ({
        day,
        label: formatDay(day),
        short: shortDay(day),
        count: visits?.days?.[day] || 0,
    }));
    const sessionTotal = sessions.reduce((sum, item) => sum + item.count, 0);
    const activeDays = sessions.filter((item) => item.count > 0).length;
    const practised = [];
    const newlyMastered = [];
    const reviewed = [];
    for (const skill of catalog) {
        const record = progress?.skills?.[skill.id];
        if (!record) continue;
        const inWeek = (record.credits || []).filter((credit) => daySet.has(credit.day));
        const stuckNow = isMastered(record);
        const stuckThisWeek = Boolean(record.masteredOn && daySet.has(record.masteredOn));
        if (stuckThisWeek) newlyMastered.push(skill.name);
        if (inWeek.length === 0) continue;
        practised.push(skill.name);
        if (stuckNow && record.masteredOn && record.masteredOn < days[0]) reviewed.push(skill.name);
    }
    const missionDone = Object.entries(normalizeMissions(missionRecord).completed)
        .filter(([, entry]) => daySet.has(entry.on))
        .map(([id, entry]) => {
            const found = missionsFind(id);
            return found ? { id, title: found.title, virtue: found.virtue, on: entry.on } : null;
        })
        .filter(Boolean);
    const summary = {
        from: days[0],
        to: days[days.length - 1],
        fromLabel: formatDay(days[0]),
        toLabel: formatDay(days[days.length - 1]),
        sessions,
        sessionTotal,
        activeDays,
        practised,
        newlyMastered,
        reviewed,
        missions: missionDone,
    };
    summary.paragraph = weeklyParagraph(summary);
    return summary;
}

function missionsFind(id) {
    return missions.find((item) => item.id === id) || null;
}

function weeklyParagraph(summary) {
    if (summary.sessionTotal === 0 && summary.practised.length === 0 && summary.newlyMastered.length === 0 && summary.missions.length === 0) {
        return "No sessions were counted in the last 7 days, and no new practice was saved. A short session when you are both ready is enough. This is not a grade, and it is not a comparison with anyone else.";
    }
    const bits = [];
    if (summary.sessionTotal > 0) {
        const sessionWord = summary.sessionTotal === 1 ? "session" : "sessions";
        const dayWord = summary.activeDays === 1 ? "day" : "days";
        bits.push(`${summary.sessionTotal} ${sessionWord} on ${summary.activeDays} ${dayWord}. Showing up is what makes practice stick.`);
    } else if (summary.practised.length > 0) {
        bits.push("Practice was saved this week. A session count was not stored for those days.");
    }
    if (summary.newlyMastered.length > 0) {
        bits.push(`${listNames(summary.newlyMastered)} stuck through careful practice.`);
    }
    if (summary.reviewed.length > 0) {
        bits.push(`${listNames(summary.reviewed)} came back for a review.`);
    }
    const growing = summary.practised.filter((name) => !summary.newlyMastered.includes(name) && !summary.reviewed.includes(name));
    if (growing.length > 0) {
        bits.push(`${listNames(growing)} gained a careful try and ${growing.length === 1 ? "is" : "are"} still growing.`);
    }
    if (summary.missions.length > 0) {
        const titles = summary.missions.map((item) => item.title);
        const verb = summary.missions.length === 1 ? "was" : "were";
        bits.push(`${listNames(titles)} ${verb} finished. There is no single right answer on the choice.`);
    }
    return bits.join(" ");
}

export function strandSnapshot(progress, today, catalog = skillCatalog) {
    const subjects = [
        { id: "numeracy", label: "Numeracy" },
        { id: "literacy", label: "English grammar" },
    ];
    return subjects.map((subject) => {
        const strands = (STRANDS[subject.id] || []).map(([id, label]) => ({
            id,
            label,
            rows: [],
            totals: blankCounts(),
        }));
        const byStrand = new Map(strands.map((strand) => [strand.id, strand]));
        for (const skill of catalog) {
            if (skill.subject !== subject.id) continue;
            const strand = byStrand.get(skill.strand);
            if (!strand) continue;
            let row = strand.rows.find((item) => item.year === skill.year);
            if (!row) {
                row = { year: skill.year, ...blankCounts() };
                strand.rows.push(row);
            }
            const key = countKey(skillStatus(skill, progress, today, catalog));
            row[key] += 1;
            strand.totals[key] += 1;
        }
        for (const strand of strands) strand.rows.sort((a, b) => a.year - b.year);
        return {
            ...subject,
            strands: strands.filter((strand) => Object.values(strand.totals).some((count) => count > 0)),
        };
    }).filter((subject) => subject.strands.length > 0);
}

export function reviewSchedule(progress, today, catalog = skillCatalog) {
    const due = [];
    const later = [];
    for (const skill of catalog) {
        const record = progress?.skills?.[skill.id];
        if (!isMastered(record)) continue;
        const item = {
            skillId: skill.id,
            name: skill.name,
            path: pathLabel(skill.subject),
            year: skill.year,
            dueOn: record.dueOn,
            dueLabel: record.dueOn ? formatDay(record.dueOn) : "Ready now",
            intervalDays: record.intervalDays,
        };
        if (!record.dueOn || record.dueOn <= today) due.push(item);
        else later.push(item);
    }
    due.sort((a, b) => (a.dueOn || "").localeCompare(b.dueOn || "") || a.name.localeCompare(b.name));
    later.sort((a, b) => (a.dueOn || "").localeCompare(b.dueOn || "") || a.name.localeCompare(b.name));
    const shown = later.slice(0, 8);
    return {
        due,
        later: shown,
        laterHidden: Math.max(0, later.length - shown.length),
        note: `Reviews come back after ${REVIEW_INTERVALS.join(", ")} days. A careful first try moves the gap further out. A second try keeps the same gap.`,
    };
}

export function hintNotes(hints, catalog = skillCatalog) {
    const heavy = [];
    let nudges = 0;
    for (const skill of catalog) {
        const record = hints?.skills?.[skill.id];
        const count = Number(record?.hintCount) || 0;
        if (count <= 0) continue;
        if (isHeavy(record)) {
            heavy.push({
                skillId: skill.id,
                name: skill.name,
                path: pathLabel(skill.subject),
                year: skill.year,
                hintCount: count,
                maxLevel: Number(record.maxLevel) || 0,
                rung: rungName(record.maxLevel),
            });
        } else {
            nudges += 1;
        }
    }
    heavy.sort((a, b) => b.maxLevel - a.maxLevel || b.hintCount - a.hintCount || a.name.localeCompare(b.name));
    return {
        heavy,
        nudges,
        note: "A hint still counts. It shows they asked for a strategy instead of stopping. Hint use is a total on this device, not a timer and not a daily log.",
    };
}

export function missionNotes(missionsRecord) {
    const record = normalizeMissions(missionsRecord);
    const done = Object.entries(record.completed)
        .map(([id, entry]) => {
            const mission = missions.find((item) => item.id === id);
            if (!mission) return null;
            const person = cast.find((item) => item.id === mission.mentorId);
            const choices = [];
            for (const pick of entry.choices || []) {
                const step = mission.steps[pick.step];
                const choice = step?.choices?.find((item) => item.id === pick.choiceId);
                if (choice) choices.push(choice.text);
            }
            return {
                id,
                title: mission.title,
                mentor: person?.name || "",
                virtue: badges[mission.virtue]?.name || mission.virtue,
                on: entry.on,
                onLabel: formatDay(entry.on),
                choices,
            };
        })
        .filter(Boolean)
        .sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : a.title.localeCompare(b.title)));
    return {
        done,
        empty: "No Leader Mission has been finished on this device yet. When one is, the choice will show here. There is no single right answer.",
        note: "Missions still ahead are not listed as missing work. A choice is shown as they made it, not as a mark.",
    };
}

export function placementNotes(placement) {
    const clean = normalizePlacement(placement);
    const lines = [];
    for (const subject of ["numeracy", "literacy"]) {
        const entry = clean.subjects[subject];
        if (!entry) continue;
        const path = pathLabel(subject);
        const when = entry.takenOn ? ` on ${formatDay(entry.takenOn)}` : "";
        if (entry.source === "adult") {
            lines.push({
                subject,
                line: `A grown-up chose Year ${entry.placedYear} as the start for ${path}${when}. This does not erase practice the child has already done. It is a starting point, not a finish line.`,
            });
        } else {
            lines.push({
                subject,
                line: `${path} starts around Year ${entry.placedYear}. A warm-up suggested it${when}. This is a starting point, not a finish line.`,
            });
        }
    }
    return {
        lines,
        empty: "No starting year has been saved. The paths and the skill map still work, and a warm-up can suggest a place to begin.",
    };
}

export function rewardNotes(rewards) {
    const clean = normalizeRewards(rewards);
    const unlocked = Object.keys(clean.unlocked).length;
    return {
        unlocked,
        reviews: clean.activity.reviews,
        examples: clean.activity.examples,
        keptTrying: clean.activity.keptTrying,
        line: unlocked === 0
            ? "Nothing has grown from practice yet. Rewards arrive from skills, reviews, worked examples, keeping trying, and mission badges. Nothing is left to chance."
            : `${unlocked} ${unlocked === 1 ? "reward has" : "rewards have"} grown from practice: ${clean.activity.reviews} ${clean.activity.reviews === 1 ? "review" : "reviews"} finished, ${clean.activity.examples} worked ${clean.activity.examples === 1 ? "example" : "examples"}, and ${clean.activity.keptTrying} ${clean.activity.keptTrying === 1 ? "time" : "times"} they kept trying with a hint. Nothing was left to chance.`,
    };
}

export function curriculumNotes(catalog = skillCatalog) {
    return catalog.map((skill) => ({
        id: skill.id,
        name: skill.name,
        year: skill.year,
        path: pathLabel(skill.subject),
        note: skill.note,
    }));
}

export function dashboardModel(device, today = todayIso(), catalog = skillCatalog) {
    const progress = device.progress || normalizeProgress(null);
    const hints = device.hints || normalizeHints(null);
    const missionRecord = device.missions || normalizeMissions(null);
    const rewards = device.rewards || normalizeRewards(null);
    const visits = device.visits || normalizeVisits(null);
    const placement = device.placement || normalizePlacement(null);
    return {
        goingWell: goingWell({ progress, missions: missionRecord, rewards, visits, today, catalog }),
        practice: practiceNext(progress, hints, today, catalog),
        starters: conversationStarters(missionRecord),
        starterIntro: STARTER_INTRO,
        week: weeklySummary({ progress, missions: missionRecord, visits, today, catalog }),
        strands: strandSnapshot(progress, today, catalog),
        reviews: reviewSchedule(progress, today, catalog),
        hints: hintNotes(hints, catalog),
        missions: missionNotes(missionRecord),
        placement: placementNotes(placement),
        rewards: rewardNotes(rewards),
        lookSaved: device.lookSaved === true,
        curriculum: curriculumNotes(catalog),
    };
}

export function readDevice(storage) {
    return {
        progress: loadProgress(storage),
        placement: loadPlacement(storage),
        hints: loadHints(storage),
        missions: loadMissions(storage),
        rewards: loadRewards(storage),
        visits: loadVisits(storage),
        lookSaved: storage.getItem(AVATAR_KEY) != null,
    };
}

function parseJson(raw) {
    try {
        return JSON.parse(raw);
    } catch {
        return undefined;
    }
}

export function collectStores(storage) {
    const stores = {};
    const seen = new Set();
    const keys = keysOnDevice(storage);
    const ordered = [...STORE_KEYS, ...keys.filter((key) => !STORE_KEYS.includes(key))];
    for (const key of ordered) {
        if (seen.has(key) || BLOCKED_KEYS.has(key)) continue;
        seen.add(key);
        const raw = storage.getItem(key);
        if (raw == null) continue;
        const parsed = parseJson(raw);
        stores[key] = parsed === undefined ? { raw: String(raw).slice(0, 20000) } : parsed;
    }
    return stores;
}

export function exportFilename(today) {
    return `futureminds-${today}.json`;
}

export function exportDocument(storage, today = todayIso()) {
    return {
        app: "futureminds",
        version: 1,
        exportedOn: DAY.test(today || "") ? today : todayIso(),
        about: "A copy of Future Minds practice from one device. The app does not upload this file.",
        stores: collectStores(storage),
    };
}

function isVersioned(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value) && value.version === 1);
}

function isBagEntry(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
    if (!Array.isArray(entry.order) || !entry.order.every((item) => typeof item === "string")) return false;
    return Number.isInteger(entry.cursor) && entry.cursor >= 0 && entry.cursor <= entry.order.length;
}

function cleanBag(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const next = {};
    for (const [slot, entry] of Object.entries(value)) {
        if (BLOCKED_KEYS.has(slot) || typeof slot !== "string" || !slot) return null;
        if (!isBagEntry(entry)) return null;
        next[slot] = { order: [...entry.order], cursor: entry.cursor };
    }
    return next;
}

function isPlainData(value) {
    if (!value || typeof value !== "object") return false;
    try {
        const encoded = JSON.stringify(value);
        if (!encoded || encoded.length > 500000) return false;
        const parsed = JSON.parse(encoded);
        return parsed !== null && typeof parsed === "object";
    } catch {
        return false;
    }
}

function unwrapStores(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    if (payload.stores && typeof payload.stores === "object" && !Array.isArray(payload.stores)) return payload.stores;
    if (Object.keys(payload).some((key) => key.startsWith("futureminds."))) return payload;
    return null;
}

function cleanKnown(key, value) {
    if (key === BAG_KEY) return cleanBag(value);
    if (!isVersioned(value)) return null;
    if (key === PROGRESS_KEY) return normalizeProgress(value);
    if (key === PLACEMENT_KEY) return normalizePlacement(value);
    if (key === HINTS_KEY) return normalizeHints(value);
    if (key === MISSIONS_KEY) return normalizeMissions(value);
    if (key === REWARDS_KEY) return normalizeRewards(value);
    if (key === AVATAR_KEY) return { ...value };
    if (key === VISITS_KEY) return normalizeVisits(value);
    if (key === AUDIO_KEY) return normalizeAudioPrefs(value);
    return null;
}

export function validateImport(payload) {
    const source = unwrapStores(payload);
    if (!source) {
        return { ok: false, message: "That file is not a Future Minds save. Nothing was changed." };
    }
    const stores = {};
    const extra = {};
    let known = 0;
    for (const [key, value] of Object.entries(source)) {
        if (BLOCKED_KEYS.has(key) || !FAMILY_KEY.test(key)) continue;
        if (!STORE_KEYS.includes(key)) {
            if (isPlainData(value)) extra[key] = JSON.parse(JSON.stringify(value));
            continue;
        }
        known += 1;
        const clean = cleanKnown(key, value);
        if (!clean) {
            const label = STORE_LABELS[key] || "record";
            return {
                ok: false,
                message: `The ${label} record in that file could not be read. Nothing was changed.`,
            };
        }
        stores[key] = clean;
    }
    if (known === 0 && Object.keys(extra).length === 0) {
        return { ok: false, message: "That file has no Future Minds practice in it. Nothing was changed." };
    }
    return { ok: true, stores, extra };
}

function mergeSkill(local, incoming) {
    if (!local) return incoming;
    if (!incoming) return local;
    const bySession = new Map();
    for (const credit of [...local.credits, ...incoming.credits]) {
        const previous = bySession.get(credit.session);
        if (!previous || creditWeight(credit) > creditWeight(previous)) {
            const next = { session: credit.session, day: credit.day };
            if (creditWeight(credit) < 1) next.weight = creditWeight(credit) <= 0.625 ? 0.5 : 0.75;
            bySession.set(credit.session, next);
        }
    }
    const credits = [...bySession.values()].sort((a, b) => a.day.localeCompare(b.day) || a.session.localeCompare(b.session));
    const record = {
        credits,
        masteredOn: null,
        intervalDays: REVIEW_INTERVALS[0],
        dueOn: null,
    };
    if (!isMastered(record)) return record;
    const dates = [local.masteredOn, incoming.masteredOn].filter((day) => DAY.test(day || "")).sort();
    record.masteredOn = dates[0] || credits[credits.length - 1].day;
    const intervals = [local.intervalDays, incoming.intervalDays].filter((gap) => REVIEW_INTERVALS.includes(gap));
    record.intervalDays = intervals.length ? Math.max(...intervals) : REVIEW_INTERVALS[0];
    const dues = [local.dueOn, incoming.dueOn].filter((day) => DAY.test(day || "")).sort();
    record.dueOn = dues[dues.length - 1] || addDays(record.masteredOn, record.intervalDays);
    return record;
}

export function mergeProgress(local, incoming) {
    const base = normalizeProgress(local);
    const extra = normalizeProgress(incoming);
    const skills = {};
    for (const id of new Set([...Object.keys(base.skills), ...Object.keys(extra.skills)])) {
        skills[id] = mergeSkill(base.skills[id], extra.skills[id]);
    }
    return {
        version: 1,
        bagMigrated: base.bagMigrated || extra.bagMigrated,
        placementYears: { ...extra.placementYears, ...base.placementYears },
        skills,
    };
}

export function mergeHints(local, incoming) {
    const base = normalizeHints(local);
    const extra = normalizeHints(incoming);
    const skills = {};
    for (const id of new Set([...Object.keys(base.skills), ...Object.keys(extra.skills)])) {
        const left = base.skills[id];
        const right = extra.skills[id];
        if (!left) {
            skills[id] = right;
            continue;
        }
        if (!right) {
            skills[id] = left;
            continue;
        }
        const examples = [left.exampleOn, right.exampleOn].filter((day) => DAY.test(day || "")).sort();
        skills[id] = {
            hintCount: Math.max(left.hintCount, right.hintCount),
            maxLevel: Math.max(left.maxLevel, right.maxLevel),
            exampleOn: examples[examples.length - 1] || null,
            phase: left.phase,
            hidden: left.hidden,
        };
    }
    return { version: 1, skills };
}

export function mergeMissions(local, incoming) {
    const base = normalizeMissions(local);
    const extra = normalizeMissions(incoming);
    const completed = { ...extra.completed };
    for (const [id, entry] of Object.entries(base.completed)) {
        const other = completed[id];
        if (!other) {
            completed[id] = entry;
            continue;
        }
        const on = entry.on <= other.on ? entry.on : other.on;
        const choices = entry.choices?.length ? entry.choices : other.choices;
        completed[id] = choices?.length ? { on, choices } : { on };
    }
    const badges = { ...extra.badges };
    for (const [id, entry] of Object.entries(base.badges)) {
        const other = badges[id];
        if (!other || entry.on <= other.on) badges[id] = entry;
    }
    return { version: 1, completed, badges };
}

export function mergeRewards(local, incoming) {
    const base = normalizeRewards(local);
    const extra = normalizeRewards(incoming);
    const unlocked = { ...extra.unlocked };
    for (const [id, entry] of Object.entries(base.unlocked)) {
        const other = unlocked[id];
        if (!other || entry.on < other.on) unlocked[id] = entry;
    }
    const pending = [...new Set([...base.pending, ...extra.pending])].filter((id) => unlocked[id]);
    const decorOn = { ...extra.decorOn, ...base.decorOn };
    for (const id of Object.keys(decorOn)) {
        if (!unlocked[id]) delete decorOn[id];
    }
    return {
        version: 1,
        activity: {
            reviews: Math.max(base.activity.reviews, extra.activity.reviews),
            examples: Math.max(base.activity.examples, extra.activity.examples),
            keptTrying: Math.max(base.activity.keptTrying, extra.activity.keptTrying),
        },
        unlocked,
        pending,
        decorOn,
        welcomed: base.welcomed || extra.welcomed,
    };
}

export function mergePlacement(local, incoming) {
    const base = normalizePlacement(local);
    const extra = normalizePlacement(incoming);
    const subjects = { ...extra.subjects };
    for (const [subject, entry] of Object.entries(base.subjects)) {
        const other = subjects[subject];
        if (!other || (entry.takenOn || "") >= (other.takenOn || "")) subjects[subject] = entry;
    }
    return {
        version: 1,
        introSeen: base.introSeen || extra.introSeen,
        subjects,
    };
}

export function mergeVisits(local, incoming) {
    const base = normalizeVisits(local);
    const extra = normalizeVisits(incoming);
    const days = { ...extra.days };
    for (const [day, count] of Object.entries(base.days)) {
        days[day] = Math.min(99, Math.max(count, days[day] || 0));
    }
    return { version: 1, days };
}

function mergeBag(local, incoming) {
    const base = cleanBag(local) || {};
    const extra = cleanBag(incoming) || {};
    return { ...extra, ...base };
}

function readBag(storage) {
    const raw = storage.getItem(BAG_KEY);
    if (!raw) return null;
    const parsed = parseJson(raw);
    return cleanBag(parsed);
}

export function applyImport(storage, payload) {
    const check = validateImport(payload);
    if (!check.ok) return check;
    const incoming = check.stores;
    try {
        if (incoming[PROGRESS_KEY]) {
            storage.setItem(PROGRESS_KEY, JSON.stringify(mergeProgress(loadProgress(storage), incoming[PROGRESS_KEY])));
        }
        if (incoming[PLACEMENT_KEY]) {
            storage.setItem(PLACEMENT_KEY, JSON.stringify(mergePlacement(loadPlacement(storage), incoming[PLACEMENT_KEY])));
        }
        if (incoming[HINTS_KEY]) {
            storage.setItem(HINTS_KEY, JSON.stringify(mergeHints(loadHints(storage), incoming[HINTS_KEY])));
        }
        if (incoming[MISSIONS_KEY]) {
            storage.setItem(MISSIONS_KEY, JSON.stringify(mergeMissions(loadMissions(storage), incoming[MISSIONS_KEY])));
        }
        if (incoming[VISITS_KEY]) {
            storage.setItem(VISITS_KEY, JSON.stringify(mergeVisits(loadVisits(storage), incoming[VISITS_KEY])));
        }
        if (incoming[BAG_KEY]) {
            storage.setItem(BAG_KEY, JSON.stringify(mergeBag(readBag(storage), incoming[BAG_KEY])));
        }
        if (incoming[REWARDS_KEY]) {
            storage.setItem(REWARDS_KEY, JSON.stringify(mergeRewards(loadRewards(storage), incoming[REWARDS_KEY])));
        }
        if (incoming[AUDIO_KEY] && storage.getItem(AUDIO_KEY) == null) {
            storage.setItem(AUDIO_KEY, JSON.stringify(normalizeAudioPrefs(incoming[AUDIO_KEY])));
        }
        if (incoming[AVATAR_KEY]) {
            const rewards = loadRewards(storage);
            const unlocked = unlockedIds(rewards);
            let source = incoming[AVATAR_KEY];
            if (storage.getItem(AVATAR_KEY) != null) {
                const parsed = parseJson(storage.getItem(AVATAR_KEY));
                if (parsed && typeof parsed === "object") source = parsed;
            }
            storage.setItem(AVATAR_KEY, JSON.stringify(normalizeAvatar(source, unlocked)));
        }
        for (const [key, value] of Object.entries(check.extra || {})) {
            if (storage.getItem(key) == null) storage.setItem(key, JSON.stringify(value));
        }
    } catch {
        return { ok: false, message: "This browser did not save the file. Nothing else was changed." };
    }
    return {
        ok: true,
        message: "The file was combined with this device. Mastery already here was kept.",
    };
}

export function keysOnDevice(storage) {
    if (typeof storage.length === "number" && typeof storage.key === "function") {
        const keys = [];
        for (let index = 0; index < storage.length; index += 1) {
            const key = storage.key(index);
            if (key && key.startsWith("futureminds.") && !BLOCKED_KEYS.has(key)) keys.push(key);
        }
        return keys;
    }
    return STORE_KEYS.filter((key) => storage.getItem(key) != null);
}

export function resetDevice(storage) {
    const keys = keysOnDevice(storage);
    for (const key of keys) {
        if (typeof storage.removeItem === "function") storage.removeItem(key);
        else storage.setItem(key, "");
    }
    return keys;
}
