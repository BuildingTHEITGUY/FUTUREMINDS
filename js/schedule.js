// A session is mostly the current frontier, with every 4th question a
// spaced review when any mastered skill is due. Within the frontier, and
// within the due skills, a shuffle bag serves each skill once before
// repeating one. Question order inside a skill stays in the question bag.

import { skillStatus } from "./mastery.js";

function shuffleWith(items, random) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random() * (index + 1));
        const held = copy[index];
        copy[index] = copy[swap];
        copy[swap] = held;
    }
    return copy;
}

function sameSet(order, ids) {
    if (!Array.isArray(order) || order.length !== ids.length) return false;
    const seen = new Set(order);
    if (seen.size !== ids.length) return false;
    return ids.every((id) => seen.has(id));
}

function orderFor(ids, avoidFirst, random) {
    const order = shuffleWith(ids, random);
    if (ids.length > 1 && avoidFirst && order[0] === avoidFirst) {
        const last = order.length - 1;
        const held = order[0];
        order[0] = order[last];
        order[last] = held;
    }
    return order;
}

function take(state, ids, random) {
    if (ids.length === 0) return { id: null, state };
    const usable = state && sameSet(state.order, ids) && Number.isInteger(state.cursor) && state.cursor >= 0 && state.cursor < state.order.length;
    let nextState = state;
    if (!usable) {
        const avoid = state && sameSet(state.order, ids) ? state.order[state.order.length - 1] : null;
        nextState = { order: orderFor(ids, avoid, random), cursor: 0 };
    }
    const id = nextState.order[nextState.cursor];
    return { id, state: { order: nextState.order, cursor: nextState.cursor + 1 } };
}

export function frontierSkills({ skills, progress, subject, focusYear, today }) {
    const learning = skills.filter((skill) => skill.subject === subject && skillStatus(skill, progress, today, skills) === "learning");
    const inYear = learning.filter((skill) => skill.year === focusYear);
    if (inYear.length) return inYear;
    const below = learning.filter((skill) => skill.year < focusYear);
    if (below.length) {
        const year = Math.max(...below.map((skill) => skill.year));
        return below.filter((skill) => skill.year === year);
    }
    const above = learning.filter((skill) => skill.year > focusYear);
    if (above.length) {
        const year = Math.min(...above.map((skill) => skill.year));
        return above.filter((skill) => skill.year === year);
    }
    return [];
}

export function dueSkills({ skills, progress, subject, today }) {
    return skills.filter((skill) => skill.subject === subject && skillStatus(skill, progress, today, skills) === "due");
}

function playable(skill, progress, today, catalog) {
    const status = skillStatus(skill, progress, today, catalog);
    return status === "learning" || status === "mastered" || status === "due";
}

// turn 4, 8, 12... is a review when something is due. That is one review
// in every four questions. The other three stay on the frontier, or on the
// skill the child chose.
export function createScheduler(random = Math.random) {
    let turn = 0;
    let frontierState = null;
    let reviewState = null;
    let practiceState = null;

    return {
        reset() {
            turn = 0;
            frontierState = null;
            reviewState = null;
            practiceState = null;
        },
        next(input) {
            turn += 1;
            const due = dueSkills(input);
            const frontier = frontierSkills(input);
            const focus = input.focusSkillId
                ? input.skills.find((skill) => skill.id === input.focusSkillId && skill.subject === input.subject)
                : null;
            const focusOk = focus && playable(focus, input.progress, input.today, input.skills);
            const reviewTurn = due.length > 0 && turn % 4 === 0;

            if (reviewTurn) {
                const others = focusOk ? due.filter((skill) => skill.id !== focus.id) : due;
                const source = others.length > 0 ? others : due;
                const picked = take(reviewState, source.map((skill) => skill.id), random);
                reviewState = picked.state;
                return { skillId: picked.id, role: "review", turn };
            }

            if (focusOk) return { skillId: focus.id, role: "focus", turn };

            if (frontier.length > 0) {
                const picked = take(frontierState, frontier.map((skill) => skill.id), random);
                frontierState = picked.state;
                return { skillId: picked.id, role: "frontier", turn };
            }

            if (due.length > 0) {
                const picked = take(reviewState, due.map((skill) => skill.id), random);
                reviewState = picked.state;
                return { skillId: picked.id, role: "review", turn };
            }

            const mastered = input.skills.filter((skill) => skill.subject === input.subject && skillStatus(skill, input.progress, input.today, input.skills) === "mastered");
            if (mastered.length > 0) {
                const picked = take(practiceState, mastered.map((skill) => skill.id), random);
                practiceState = picked.state;
                return { skillId: picked.id, role: "practice", turn };
            }

            throw new Error(`No skill to practise for ${input.subject}`);
        },
    };
}
