import { shuffle } from "./shuffle.js";

// One shuffle per subject and grade. The order is saved on the device so a
// returning player continues the bag instead of starting again. Every stem
// is served once. Only then is the bag shuffled again, and the new order
// does not open with the stem that just closed the previous bag.
export const BAG_KEY = "futureminds.questionBag.v1";

export function memoryStorage() {
    const data = new Map();
    return {
        getItem(key) {
            return data.has(key) ? data.get(key) : null;
        },
        setItem(key, value) {
            data.set(key, String(value));
        },
    };
}

function sameSet(order, stems) {
    if (!Array.isArray(order) || order.length !== stems.length) return false;
    const seen = new Set(order);
    if (seen.size !== stems.length) return false;
    return stems.every((stem) => seen.has(stem));
}

function orderFor(stems, avoidFirst) {
    const order = shuffle(stems);
    if (stems.length > 1 && avoidFirst && order[0] === avoidFirst) {
        const last = order.length - 1;
        const held = order[0];
        order[0] = order[last];
        order[last] = held;
    }
    return order;
}

export function createBag(storage) {
    let cache = null;

    function read() {
        if (cache) return cache;
        try {
            const raw = storage.getItem(BAG_KEY);
            const data = raw ? JSON.parse(raw) : {};
            cache = data && typeof data === "object" && !Array.isArray(data) ? data : {};
        } catch {
            cache = {};
        }
        return cache;
    }

    function write(data) {
        cache = data;
        try {
            storage.setItem(BAG_KEY, JSON.stringify(data));
        } catch {
            // The bag still advances for this page if the device refuses storage.
        }
    }

    function next(subject, grade, pool) {
        if (!pool || pool.length === 0) {
            throw new Error(`No questions for ${subject} grade ${grade}`);
        }
        const stems = pool.map((item) => item.text);
        const slot = `${subject}:${grade}`;
        const all = read();
        let entry = all[slot];
        const usable = entry
            && sameSet(entry.order, stems)
            && Number.isInteger(entry.cursor)
            && entry.cursor >= 0
            && entry.cursor < entry.order.length;
        if (!usable) {
            const avoid = entry && sameSet(entry.order, stems)
                ? entry.order[entry.order.length - 1]
                : null;
            entry = { order: orderFor(stems, avoid), cursor: 0 };
        }
        const text = entry.order[entry.cursor];
        entry.cursor += 1;
        all[slot] = entry;
        write(all);
        const spec = pool.find((item) => item.text === text);
        if (!spec) throw new Error(`Missing question: ${text}`);
        return spec;
    }

    return { next };
}
