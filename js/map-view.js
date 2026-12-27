import { cast, portrait, valueLine } from "./cast.js";
import { isNearly, skillStatus, statusLabel } from "./mastery.js";
import { paintStrandIcon } from "./listen-ui.js";
import { skillById, skills, strandLabel, STRANDS } from "./skills.js";

const GUIDE = "Hi! Pick a place to grow.";

function childFriendlyLine(status) {
    if (status === "locked") return "Finish the skills before this one to open it.";
    if (status === "due") return "It is time to practise this again.";
    if (status === "mastered") return "This skill has stuck. You can practise it again.";
    return "This skill is open. Try it when you are ready.";
}

export function childSkillDetail(skill, progress, today) {
    const status = skillStatus(skill, progress, today, skills);
    return `${skill.name}. Year ${skill.year}. ${childFriendlyLine(status)}`;
}

function detailFor(skill, progress, today) {
    return childSkillDetail(skill, progress, today);
}

function needsLine(skill, progress) {
    const waiting = skill.prerequisites.filter((id) => !isNearly(progress.skills?.[id]));
    if (waiting.length === 0) return "";
    const names = waiting.map((id) => skillById(id).name);
    return `Needs: ${names.join(" and ")}`;
}

export function renderSkillMap(doc, { subject, progress, today, onChoose, recommendedIds = [] }) {
    const board = doc.getElementById("map-board");
    const detail = doc.getElementById("map-detail");
    board.replaceChildren();

    const recommended = new Set(recommendedIds);
    const mine = skills.filter((skill) => skill.subject === subject);
    const years = [...new Set(mine.map((skill) => skill.year))].sort((a, b) => a - b);

    const nav = doc.createElement("nav");
    nav.className = "year-jump";
    nav.setAttribute("aria-label", "Jump to a year");
    for (const year of years) {
        const link = doc.createElement("a");
        link.href = `#map-year-${subject}-${year}`;
        link.textContent = `Year ${year}`;
        nav.append(link);
    }
    board.append(nav);

    for (const year of years) {
        const section = doc.createElement("section");
        section.className = "map-year";
        const headingId = `map-year-${subject}-${year}`;
        section.setAttribute("aria-labelledby", headingId);
        const heading = doc.createElement("h2");
        heading.id = headingId;
        heading.tabIndex = -1;
        heading.textContent = `Year ${year}`;
        section.append(heading);

        const yearSkills = mine.filter((skill) => skill.year === year);
        for (const [strandId] of STRANDS[subject]) {
            const inStrand = yearSkills.filter((skill) => skill.strand === strandId);
            if (inStrand.length === 0) continue;
            const strandHeading = doc.createElement("h3");
            strandHeading.textContent = strandLabel(subject, strandId);
            paintStrandIcon(doc, strandHeading, strandId);
            section.append(strandHeading);
            const list = doc.createElement("ul");
            list.className = "skill-list";
            for (const skill of inStrand) {
                const status = skillStatus(skill, progress, today, skills);
                const item = doc.createElement("li");
                const button = doc.createElement("button");
                button.type = "button";
                button.className = "skill-button";
                button.dataset.skill = skill.id;
                button.dataset.status = status;
                if (recommended.has(skill.id)) {
                    button.classList.add("is-recommended");
                    button.dataset.recommended = "true";
                }
                if (status === "locked") button.setAttribute("aria-disabled", "true");

                const name = doc.createElement("span");
                name.className = "skill-name";
                name.textContent = skill.name;
                const state = doc.createElement("span");
                state.className = "skill-status";
                state.textContent = statusLabel(status);
                button.append(name, state);
                if (recommended.has(skill.id)) {
                    const next = doc.createElement("span");
                    next.className = "skill-next";
                    next.textContent = "A good next step";
                    button.append(next);
                }
                const needs = needsLine(skill, progress);
                if (needs) {
                    const need = doc.createElement("span");
                    need.className = "skill-need";
                    need.textContent = needs;
                    button.append(need);
                }
                const blurb = detailFor(skill, progress, today) + (recommended.has(skill.id) ? " A good next step from your warm-up." : "");
                button.addEventListener("focus", () => {
                    detail.textContent = blurb;
                });
                button.addEventListener("click", () => {
                    detail.textContent = blurb;
                    if (button.getAttribute("aria-disabled") === "true") return;
                    onChoose(skill);
                });
                item.append(button);
                list.append(item);
            }
            section.append(list);
        }
        board.append(section);
    }
}

export function showMapGuide(doc) {
    const person = cast[0];
    const avatar = doc.getElementById("map-mentor-avatar");
    avatar.innerHTML = portrait(person, "map-guide-portrait");
    doc.getElementById("map-mentor-name").textContent = person.name;
    doc.getElementById("map-mentor-value").textContent = valueLine(person);
    doc.getElementById("map-mentor-speech").textContent = GUIDE;

    const row = doc.getElementById("map-cast");
    row.replaceChildren();
    for (const mentor of cast) {
        const item = doc.createElement("li");
        const face = doc.createElement("span");
        face.className = "mini-avatar";
        face.setAttribute("aria-hidden", "true");
        face.innerHTML = portrait(mentor, `map-chip-${mentor.id}`);
        const name = doc.createElement("span");
        name.className = "mentor-chip-name";
        name.textContent = mentor.name;
        const value = doc.createElement("span");
        value.className = "mentor-chip-value";
        value.textContent = mentor.value;
        item.append(face, name, value);
        row.append(item);
    }
}
