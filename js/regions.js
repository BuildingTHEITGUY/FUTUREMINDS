// Adventure-map regions. Each region is one strand in one year, so the
// skill graph stays the source of truth. A region guides. It never gates:
// a child can open any place and choose any skill inside it.

import { isMastered, skillStatus } from "./mastery.js";
import { skills, strandLabel, STRANDS } from "./skills.js";

export const REGION_STATES = ["not-started", "learning", "mastered", "review-due"];

export const REGION_STATE_LABEL = {
    "not-started": "Not started",
    learning: "Learning",
    mastered: "Mastered",
    "review-due": "Review due",
};

export function regionId(subject, strand, year) {
    return `${subject}-${strand}-y${year}`;
}

export function buildRegions(catalog = skills) {
    const buckets = new Map();
    for (const skill of catalog) {
        const id = regionId(skill.subject, skill.strand, skill.year);
        if (!buckets.has(id)) {
            buckets.set(id, {
                id,
                subject: skill.subject,
                strand: skill.strand,
                year: skill.year,
                name: `Year ${skill.year} ${strandLabel(skill.subject, skill.strand)}`,
                skillIds: [],
            });
        }
        buckets.get(id).skillIds.push(skill.id);
    }
    return [...buckets.values()].sort((a, b) => {
        if (a.subject !== b.subject) return a.subject < b.subject ? -1 : 1;
        if (a.year !== b.year) return a.year - b.year;
        return a.strand < b.strand ? -1 : 1;
    });
}

export function strandsFor(subject) {
    return (STRANDS[subject] || []).map(([id, label]) => ({ id, label }));
}

// Equal cells: column 0 is the year gutter, row 0 is the strand header.
// Year 8 sits on row 1 (the peaks). Year 1 sits on the last row (the shore).
export function gridFrame(subject) {
    const strands = strandsFor(subject);
    return { cols: strands.length + 1, rows: 9, strands };
}

export function cellFor(region) {
    const frame = gridFrame(region.subject);
    const strandIndex = frame.strands.findIndex((item) => item.id === region.strand);
    return {
        col: strandIndex + 1,
        row: 9 - region.year,
    };
}

export function regionPaths(regions, catalog = skills) {
    const home = new Map();
    for (const region of regions) {
        for (const id of region.skillIds) home.set(id, region.id);
    }
    const seen = new Set();
    const paths = [];
    for (const skill of catalog) {
        const to = home.get(skill.id);
        if (!to) continue;
        for (const pre of skill.prerequisites || []) {
            const from = home.get(pre);
            if (!from || from === to) continue;
            const key = `${from}->${to}`;
            if (seen.has(key)) continue;
            seen.add(key);
            paths.push({ from, to });
        }
    }
    return paths;
}

export function pathLine(path, regions) {
    const byId = new Map(regions.map((region) => [region.id, region]));
    const start = byId.get(path.from);
    const end = byId.get(path.to);
    if (!start || !end || start.subject !== end.subject) return null;
    const a = cellFor(start);
    const b = cellFor(end);
    return {
        ...path,
        subject: start.subject,
        x1: a.col + 0.5,
        y1: a.row + 0.5,
        x2: b.col + 0.5,
        y2: b.row + 0.5,
    };
}

function practiced(record) {
    return Array.isArray(record?.credits) && record.credits.length > 0;
}

export function regionState(region, progress, today, catalog = skills) {
    const mine = region.skillIds
        .map((id) => catalog.find((skill) => skill.id === id))
        .filter(Boolean);
    if (mine.length === 0) return "not-started";
    const statuses = mine.map((skill) => skillStatus(skill, progress, today, catalog));
    if (statuses.some((status) => status === "due")) return "review-due";
    if (mine.every((skill) => isMastered(progress?.skills?.[skill.id]))) return "mastered";
    if (mine.some((skill) => practiced(progress?.skills?.[skill.id]))) return "learning";
    return "not-started";
}

export function isRecommended(region, recommendedIds = []) {
    const wanted = new Set(recommendedIds);
    return region.skillIds.some((id) => wanted.has(id));
}

// Where the child's look stands: the warm-up suggestion, otherwise the
// earliest place that still has room to grow.
export function homeRegion(regions, subject, progress, today, recommendedIds = [], catalog = skills) {
    const mine = regions.filter((region) => region.subject === subject);
    const marked = mine.find((region) => isRecommended(region, recommendedIds));
    if (marked) return marked;
    const open = mine
        .filter((region) => {
            const state = regionState(region, progress, today, catalog);
            return state === "not-started" || state === "learning";
        })
        .sort((a, b) => a.year - b.year || (a.strand < b.strand ? -1 : 1));
    if (open.length > 0) return open[0];
    return mine.find((region) => region.year === 1) || mine[0] || null;
}

export function neighborRegion(regions, currentId, key) {
    const current = regions.find((region) => region.id === currentId);
    if (!current) return null;
    const strands = strandsFor(current.subject).map((item) => item.id);
    const strandIndex = strands.indexOf(current.strand);
    const mine = regions.filter((region) => region.subject === current.subject);
    if (key === "ArrowUp" || key === "ArrowDown") {
        const step = key === "ArrowUp" ? 1 : -1;
        for (let year = current.year + step; year >= 1 && year <= 8; year += step) {
            const found = mine.find((region) => region.year === year && region.strand === current.strand);
            if (found) return found.id;
        }
        return null;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
        const step = key === "ArrowRight" ? 1 : -1;
        for (let index = strandIndex + step; index >= 0 && index < strands.length; index += step) {
            const found = mine.find((region) => region.year === current.year && region.strand === strands[index]);
            if (found) return found.id;
        }
    }
    return null;
}
