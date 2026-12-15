// Leader mission engine, character badges, and their own save slot.
// Progress for skills stays in futureminds.progress.v1. This file never
// reads or writes that key. A correct mission answer is turned into a
// mastery event by masteryEvent, and the page records it with the same
// first-try rule as a normal round.

import { cast } from "./cast.js";
import { missions } from "./mission-catalog.js";
import { applyAnswer } from "./scoring.js";
import { poolForSkill, skillById } from "./skills.js";

export { missions };

export const MISSIONS_KEY = "futureminds.missions.v1";
export const REFLECT_POINTS = 5;

export const CASEL = [
    "self-awareness",
    "self-management",
    "social-awareness",
    "relationship-skills",
    "responsible-decision-making",
];

export const VIRTUE_FAMILIES = ["intellectual", "moral", "civic", "performance"];

// One badge per virtue. The words praise a choice, a strategy, or effort.
// They do not say a child is born with a fixed talent.
export const badges = {
    curiosity: {
        id: "curiosity",
        name: "Curiosity",
        mentorId: "noor",
        earned: "You noticed details and asked one more question. That careful looking is how curiosity grows.",
        growing: "Curiosity grows when you pause and notice one new thing.",
    },
    kindness: {
        id: "kindness",
        name: "Kindness",
        mentorId: "samir",
        earned: "You thought about what someone else might need. That is how kindness grows.",
        growing: "Kindness grows when you make room for someone else.",
    },
    courage: {
        id: "courage",
        name: "Courage",
        mentorId: "amira",
        earned: "You took a brave next step, even when you were unsure. Courage grows from tries like that.",
        growing: "Courage grows when you have a go, even if you are unsure.",
    },
    perseverance: {
        id: "perseverance",
        name: "Perseverance",
        mentorId: "mateo",
        earned: "You kept going and tried another way when the work felt stuck. That is how perseverance grows.",
        growing: "Perseverance grows when you try a new way instead of stopping.",
    },
    honesty: {
        id: "honesty",
        name: "Honesty",
        mentorId: "hana",
        earned: "You told the truth about a mistake and did it kindly. Honesty grows from choices like that.",
        growing: "Honesty grows when you tell the truth, even about a small mistake.",
    },
    responsibility: {
        id: "responsibility",
        name: "Responsibility",
        mentorId: "yusuf",
        earned: "You made a plan and saw it through. Responsibility grows from finishing what you start.",
        growing: "Responsibility grows when you make a plan and finish it.",
    },
    teamwork: {
        id: "teamwork",
        name: "Teamwork",
        mentorId: "priya",
        earned: "You listened first and built on a friend's idea. Teamwork grows from that kind of care.",
        growing: "Teamwork grows when you listen, then add your idea.",
    },
};

export const VIRTUE_ORDER = Object.keys(badges);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9-]{1,64}$/;

const byId = new Map(missions.map((mission) => [mission.id, mission]));

export function missionById(id) {
    const mission = byId.get(id);
    if (!mission) throw new Error(`Unknown mission ${id}`);
    return mission;
}

export function mentorFor(mission) {
    const person = cast.find((item) => item.id === mission.mentorId);
    if (!person) throw new Error(`Unknown mentor ${mission.mentorId}`);
    return person;
}

export function questionYears(mission) {
    const years = [];
    for (const step of mission.steps) {
        if (step.type !== "question") continue;
        years.push(skillById(step.skillId).year);
    }
    return [...new Set(years)].sort((a, b) => a - b);
}

export function yearLabel(mission) {
    const years = questionYears(mission);
    if (years.length === 0) return `Year ${mission.year}`;
    if (years.length === 1) return `Year ${years[0]}`;
    return `Years ${years[0]}–${years[years.length - 1]}`;
}

export function emptyMissions() {
    return { version: 1, completed: {}, badges: {} };
}

function cleanChoices(id, value) {
    const mission = byId.get(id);
    if (!mission || !Array.isArray(value)) return [];
    const choices = [];
    const seen = new Set();
    for (const entry of value) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        const stepIndex = entry.step;
        if (!Number.isInteger(stepIndex) || seen.has(stepIndex)) continue;
        const step = mission.steps[stepIndex];
        if (!step || step.type !== "reflect") continue;
        const choiceId = entry.choiceId;
        if (typeof choiceId !== "string") continue;
        if (!(step.choices || []).some((choice) => choice.id === choiceId)) continue;
        seen.add(stepIndex);
        choices.push({ step: stepIndex, choiceId });
    }
    choices.sort((a, b) => a.step - b.step);
    return choices;
}

function cleanCompleted(value) {
    const completed = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return completed;
    for (const [id, entry] of Object.entries(value)) {
        if (!ID.test(id)) continue;
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        if (!DAY.test(entry.on)) continue;
        const choices = cleanChoices(id, entry.choices);
        completed[id] = choices.length ? { on: entry.on, choices } : { on: entry.on };
    }
    return completed;
}

function cleanBadges(value) {
    const earned = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return earned;
    for (const [id, entry] of Object.entries(value)) {
        if (!badges[id]) continue;
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        if (!DAY.test(entry.on)) continue;
        const missionId = typeof entry.missionId === "string" && ID.test(entry.missionId) ? entry.missionId : "";
        if (!missionId) continue;
        earned[id] = { on: entry.on, missionId };
    }
    return earned;
}

export function normalizeMissions(data) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1) return emptyMissions();
    return {
        version: 1,
        completed: cleanCompleted(data.completed),
        badges: cleanBadges(data.badges),
    };
}

export function loadMissions(storage) {
    try {
        const raw = storage.getItem(MISSIONS_KEY);
        if (!raw) return emptyMissions();
        return normalizeMissions(JSON.parse(raw));
    } catch {
        return emptyMissions();
    }
}

export function saveMissions(storage, record) {
    const clean = normalizeMissions(record);
    try {
        storage.setItem(MISSIONS_KEY, JSON.stringify(clean));
    } catch {
        // The badge stays in memory for this page if the device refuses storage.
    }
    return clean;
}

export function badgeViews(record = emptyMissions()) {
    const earned = record?.badges || {};
    return VIRTUE_ORDER.map((id) => {
        const badge = badges[id];
        const has = Boolean(earned[id]);
        return {
            id,
            name: badge.name,
            mentorId: badge.mentorId,
            earned: has,
            state: has ? "Earned" : "Still growing",
            note: has ? badge.earned : badge.growing,
        };
    });
}

export function beginRun(mission) {
    return {
        missionId: mission.id,
        index: 0,
        attempt: 0,
        score: 0,
        streak: 0,
        currentQuestion: null,
        finished: false,
        choices: [],
    };
}

export function currentStep(mission, run) {
    if (!mission || !run || run.finished) return null;
    return mission.steps[run.index] || null;
}

export function setQuestion(run, question) {
    run.currentQuestion = question;
    run.attempt = 0;
}

export function submitQuestion(run, selected) {
    if (!run?.currentQuestion) throw new Error("No question is on screen");
    const before = run.attempt ?? 0;
    const result = applyAnswer(run, selected);
    return { ...result, firstTry: before === 0 && result.correct === true };
}

export function submitChoice(run, step, choiceId) {
    if (!step || step.type !== "reflect") throw new Error("Not a choice step");
    const choice = (step.choices || []).find((item) => item.id === choiceId);
    if (!choice) throw new Error(`Unknown choice ${choiceId}`);
    run.score += REFLECT_POINTS;
    run.attempt = 0;
    run.currentQuestion = null;
    if (!Array.isArray(run.choices)) run.choices = [];
    run.choices = run.choices.filter((item) => item.step !== run.index);
    run.choices.push({ step: run.index, choiceId: choice.id });
    return {
        reflect: true,
        choiceId: choice.id,
        debrief: choice.debrief,
        speech: "There is no single right answer. Thank you for thinking it through.",
    };
}

export function advance(run, mission) {
    if (run.finished) return true;
    run.index += 1;
    run.attempt = 0;
    run.currentQuestion = null;
    if (run.index >= mission.steps.length) run.finished = true;
    return run.finished;
}

// Same shape recordAnswer already expects. Reflections are not answers, so
// they do not credit a skill. A retry still produces an event: firstTry is
// false, and a revealed answer sets revealed, matching a normal round.
export function masteryEvent(step, result, sessionId, today) {
    if (!step || step.type !== "question" || !result || result.reflect) return null;
    return {
        skillId: step.skillId,
        firstTry: Boolean(result.correct && result.firstTry),
        revealed: Boolean(result.reveal),
        sessionId,
        today,
    };
}

export function completeMission(record, mission, today, choices) {
    if (!DAY.test(today)) throw new Error(`Bad day ${today}`);
    const badge = badges[mission.virtue];
    if (!badge) throw new Error(`No badge for ${mission.virtue}`);
    if (!record.completed[mission.id]) record.completed[mission.id] = { on: today };
    const picked = cleanChoices(mission.id, choices);
    if (picked.length) record.completed[mission.id].choices = picked;
    let awarded = false;
    if (!record.badges[mission.virtue]) {
        record.badges[mission.virtue] = { on: today, missionId: mission.id };
        awarded = true;
    }
    return { awarded, badge };
}

export function missionCopy() {
    const lines = [];
    for (const badge of Object.values(badges)) {
        lines.push(badge.name, badge.earned, badge.growing);
    }
    for (const mission of missions) {
        lines.push(mission.title, mission.blurb);
        for (const step of mission.steps) {
            lines.push(step.lead || "");
            if (step.prompt) lines.push(step.prompt);
            for (const choice of step.choices || []) lines.push(choice.text, choice.debrief);
        }
    }
    lines.push("There is no single right answer. Thank you for thinking it through.");
    return lines.join("\n");
}

function push(problems, message) {
    problems.push(message);
}

export function catalogProblems(list = missions) {
    const problems = [];
    if (!Array.isArray(list) || list.length < 7) push(problems, "need at least 7 missions");
    const ids = new Set();
    const mentors = new Set();
    const competencies = new Set();
    const years = new Set();
    for (const mission of list || []) {
        if (!mission || typeof mission !== "object") {
            push(problems, "mission is not an object");
            continue;
        }
        if (!ID.test(mission.id || "")) push(problems, `bad id ${mission.id}`);
        else if (ids.has(mission.id)) push(problems, `duplicate id ${mission.id}`);
        ids.add(mission.id);
        const person = cast.find((item) => item.id === mission.mentorId);
        if (!person) push(problems, `${mission.id} mentor ${mission.mentorId} is missing`);
        else {
            mentors.add(person.id);
            if (mission.virtue !== person.value.toLowerCase()) {
                push(problems, `${mission.id} virtue does not match ${person.name}`);
            }
        }
        if (!badges[mission.virtue]) push(problems, `${mission.id} has no badge`);
        else if (badges[mission.virtue].mentorId !== mission.mentorId) {
            push(problems, `${mission.id} badge mentor does not match`);
        }
        if (!CASEL.includes(mission.sel)) push(problems, `${mission.id} sel ${mission.sel}`);
        else competencies.add(mission.sel);
        if (!VIRTUE_FAMILIES.includes(mission.family)) push(problems, `${mission.id} family ${mission.family}`);
        if (typeof mission.title !== "string" || mission.title.trim().length < 3) push(problems, `${mission.id} title`);
        if (typeof mission.blurb !== "string" || mission.blurb.trim().length < 20) push(problems, `${mission.id} blurb`);
        if (!Array.isArray(mission.steps) || mission.steps.length < 3 || mission.steps.length > 5) {
            push(problems, `${mission.id} needs 3 to 5 steps`);
        }
        let questions = 0;
        let reflects = 0;
        const questionYearList = [];
        for (const [index, step] of (mission.steps || []).entries()) {
            const where = `${mission.id} step ${index + 1}`;
            if (!step || (step.type !== "question" && step.type !== "reflect")) {
                push(problems, `${where} type`);
                continue;
            }
            let skill = null;
            try {
                skill = skillById(step.skillId);
            } catch (error) {
                push(problems, `${where} ${error.message}`);
            }
            if (typeof step.lead !== "string" || step.lead.trim().length < 20) push(problems, `${where} lead`);
            if (step.type === "question") {
                questions += 1;
                if (step.choices || step.prompt || Object.prototype.hasOwnProperty.call(step, "correct")) {
                    push(problems, `${where} question step should only name a skill`);
                }
                if (skill) {
                    questionYearList.push(skill.year);
                    years.add(skill.year);
                    try {
                        if (poolForSkill(skill).length === 0) push(problems, `${where} empty pool`);
                    } catch (error) {
                        push(problems, `${where} pool ${error.message}`);
                    }
                }
            } else {
                reflects += 1;
                if (typeof step.prompt !== "string" || step.prompt.trim().length < 8) push(problems, `${where} prompt`);
                const choices = step.choices || [];
                if (choices.length < 2 || choices.length > 4) push(problems, `${where} needs 2 to 4 choices`);
                const choiceIds = new Set();
                for (const choice of choices) {
                    if (!choice || !ID.test(choice.id || "")) push(problems, `${where} choice id`);
                    else if (choiceIds.has(choice.id)) push(problems, `${where} duplicate choice ${choice.id}`);
                    choiceIds.add(choice.id);
                    if (typeof choice.text !== "string" || choice.text.trim().length < 8) push(problems, `${where} choice text`);
                    if (typeof choice.debrief !== "string" || choice.debrief.trim().length < 20) push(problems, `${where} debrief`);
                    if (choice && (Object.prototype.hasOwnProperty.call(choice, "correct") || Object.prototype.hasOwnProperty.call(choice, "answer"))) {
                        push(problems, `${where} choice ${choice.id} must not have a single right answer`);
                    }
                }
            }
        }
        if (questions < 1) push(problems, `${mission.id} needs a question`);
        if (reflects < 1) push(problems, `${mission.id} needs a choice`);
        if (questionYearList.length > 0 && mission.year !== Math.min(...questionYearList)) {
            push(problems, `${mission.id} year should be ${Math.min(...questionYearList)}`);
        }
    }
    for (const person of cast) {
        if (!mentors.has(person.id)) push(problems, `no mission for ${person.name}`);
    }
    for (const name of CASEL) {
        if (!competencies.has(name)) push(problems, `no mission practises ${name}`);
    }
    for (const year of [1, 2, 3, 4, 5, 6, 7, 8]) {
        if (!years.has(year)) push(problems, `no mission question in year ${year}`);
    }
    for (const id of VIRTUE_ORDER) {
        const badge = badges[id];
        const person = cast.find((item) => item.id === badge.mentorId);
        if (!person) push(problems, `badge ${id} mentor missing`);
        else if (person.value.toLowerCase() !== id) push(problems, `badge ${id} does not match ${person.name}`);
    }
    return problems;
}
