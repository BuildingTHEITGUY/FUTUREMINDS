// A session is one page load. This file keeps a count per calendar day
// and nothing else: no clock time, no question log, and no identifier.
// The count stays in localStorage under futureminds.visits.v1.

export const VISITS_KEY = "futureminds.visits.v1";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CAP = 99;

export function emptyVisits() {
    return { version: 1, days: {} };
}

function cleanCount(value) {
    const count = Number(value);
    if (!Number.isInteger(count) || count <= 0) return 0;
    return Math.min(count, CAP);
}

export function normalizeVisits(data) {
    const blank = emptyVisits();
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1) return blank;
    const source = data.days && typeof data.days === "object" && !Array.isArray(data.days) ? data.days : {};
    const days = {};
    for (const [day, count] of Object.entries(source)) {
        if (!DAY.test(day)) continue;
        const clean = cleanCount(count);
        if (clean > 0) days[day] = clean;
    }
    return { version: 1, days };
}

export function loadVisits(storage) {
    try {
        const raw = storage.getItem(VISITS_KEY);
        if (!raw) return emptyVisits();
        return normalizeVisits(JSON.parse(raw));
    } catch {
        return emptyVisits();
    }
}

export function saveVisits(storage, data) {
    const clean = normalizeVisits(data);
    try {
        storage.setItem(VISITS_KEY, JSON.stringify(clean));
    } catch {
        // The count stays in memory for this page if the device refuses storage.
    }
    return clean;
}

// One page load adds one to today. A second call in the same load is a
// second session, which this app does not do.
export function noteVisit(storage, today) {
    const current = loadVisits(storage);
    if (!DAY.test(today || "")) return current;
    current.days[today] = Math.min(CAP, (current.days[today] || 0) + 1);
    return saveVisits(storage, current);
}
