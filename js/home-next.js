// What the home screen offers next. A due review comes first, then the
// warm-up's "good next step", then a skill the child has already opened.
// A brand-new device has none of those, so the home button starts the warm-up.

import { isMastered, skillStatus } from "./mastery.js";
import { recommendedSkills } from "./placement.js";
import { skills as skillCatalog } from "./skills.js";

export function playerHasHistory(progress, placement, missions) {
    const years = progress?.placementYears;
    if (years && (Number.isInteger(years.numeracy) || Number.isInteger(years.literacy))) return true;
    const subjects = placement?.subjects;
    if (subjects && (subjects.numeracy || subjects.literacy)) return true;
    const played = progress?.skills;
    if (played && typeof played === "object" && !Array.isArray(played) && Object.keys(played).length > 0) return true;
    const completed = missions?.completed;
    if (completed && typeof completed === "object" && !Array.isArray(completed) && Object.keys(completed).length > 0) return true;
    return false;
}

function byName(a, b) {
    return a.name.localeCompare(b.name);
}

function takenOn(placement, subject) {
    const value = placement?.subjects?.[subject]?.takenOn;
    return typeof value === "string" ? value : "";
}

// Due reviews first (oldest due date), then one good next step from the
// warm-up, then a skill this device has already saved.
export function nextPracticeSkill({ skills = skillCatalog, progress, today, placement } = {}) {
    const catalog = skills;
    const due = catalog.filter((skill) => skillStatus(skill, progress, today, catalog) === "due");
    due.sort((a, b) => {
        const ad = progress?.skills?.[a.id]?.dueOn || "";
        const bd = progress?.skills?.[b.id]?.dueOn || "";
        if (ad !== bd) return ad < bd ? -1 : 1;
        return byName(a, b);
    });
    if (due.length > 0) return { skill: due[0], reason: "review" };

    const recommended = [];
    for (const subject of ["numeracy", "literacy"]) {
        const year = progress?.placementYears?.[subject];
        if (!Number.isInteger(year)) continue;
        const list = recommendedSkills(subject, year, progress, today, catalog);
        if (list[0]) recommended.push(list[0]);
    }
    if (recommended.length === 1) return { skill: recommended[0], reason: "next" };
    if (recommended.length > 1) {
        recommended.sort((a, b) => {
            const at = takenOn(placement, a.subject);
            const bt = takenOn(placement, b.subject);
            if (at !== bt) return at < bt ? 1 : -1;
            return byName(a, b);
        });
        return { skill: recommended[0], reason: "next" };
    }

    const touched = catalog.filter((skill) => progress?.skills?.[skill.id]);
    const learning = touched.filter((skill) => skillStatus(skill, progress, today, catalog) === "learning");
    const pool = learning.length > 0 ? learning : touched;
    if (pool.length === 0) return null;
    pool.sort((a, b) => a.year - b.year || byName(a, b));
    return { skill: pool[0], reason: "practice" };
}

export function landSnapshot(subject, progress, today, catalog = skillCatalog) {
    const mine = catalog.filter((skill) => skill.subject === subject);
    const mastered = mine.filter((skill) => isMastered(progress?.skills?.[skill.id])).length;
    const reviewReady = mine.some((skill) => skillStatus(skill, progress, today, catalog) === "due");
    const total = mine.length;
    const percent = total === 0 ? 0 : Math.round((mastered / total) * 100);
    return { mastered, total, percent, reviewReady };
}
