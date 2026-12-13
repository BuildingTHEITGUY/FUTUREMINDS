// FutureMinds mentors, grade titles, and celebration lines.
// Add a mentor by appending one object to `cast`. Grade 1 sticker problems
// use these names, and the portraits are drawn from the same records.
// Hair, skin, and cloth colours are original flat shapes, not a borrowed character.

export const cast = [
    {
        id: "noor",
        name: "Noor",
        pronouns: { subject: "She", object: "her", possessive: "her" },
        value: "Curiosity",
        personality: "Noor notices tiny details and likes to ask one more question.",
        speech: "Ooh, a puzzle! What do you notice first?",
        skin: "#e0ac7a",
        hair: "#3a2418",
        cloth: "#5b4dff",
        hairStyle: "long",
        mark: "star",
        accent: "#ffe14a",
    },
    {
        id: "samir",
        name: "Samir",
        pronouns: { subject: "He", object: "him", possessive: "his" },
        value: "Kindness",
        personality: "Samir makes room for everyone and shares what he has.",
        speech: "We can do this together. One step at a time!",
        skin: "#c68642",
        hair: "#2c1810",
        cloth: "#ff8fab",
        hairStyle: "short",
        mark: "heart",
        accent: "#7a1048",
    },
    {
        id: "amira",
        name: "Amira",
        pronouns: { subject: "She", object: "her", possessive: "her" },
        value: "Courage",
        personality: "Amira takes the brave next step, even when she is unsure.",
        speech: "A brave try is how we learn. Let's have a go!",
        skin: "#8d5524",
        hair: "#0f7c86",
        cloth: "#ffd36a",
        hairStyle: "hijab",
        mark: "none",
        accent: "#0f7c86",
    },
    {
        id: "mateo",
        name: "Mateo",
        pronouns: { subject: "He", object: "him", possessive: "his" },
        value: "Perseverance",
        personality: "Mateo keeps going and tries a new way when he gets stuck.",
        speech: "Stuck is part of learning. Try a different way!",
        skin: "#d09a62",
        hair: "#3b2414",
        cloth: "#2fbf71",
        hairStyle: "curly",
        mark: "none",
        accent: "#146b3a",
    },
    {
        id: "hana",
        name: "Hana",
        pronouns: { subject: "She", object: "her", possessive: "her" },
        value: "Honesty",
        personality: "Hana tells the truth kindly, even when it would be easier not to.",
        speech: "What is the problem really saying? Let's look honestly.",
        skin: "#f3d2b5",
        hair: "#24180f",
        cloth: "#5eb0ff",
        hairStyle: "bob",
        mark: "none",
        accent: "#1d4e89",
    },
    {
        id: "yusuf",
        name: "Yusuf",
        pronouns: { subject: "He", object: "him", possessive: "his" },
        value: "Responsibility",
        personality: "Yusuf makes a plan and finishes what he starts.",
        speech: "Make a plan, then finish it carefully. You've got this!",
        skin: "#5c3317",
        hair: "#2a160e",
        cloth: "#f2c14e",
        hairStyle: "coils",
        mark: "glasses",
        accent: "#24180f",
    },
    {
        id: "priya",
        name: "Priya",
        pronouns: { subject: "She", object: "her", possessive: "her" },
        value: "Teamwork",
        personality: "Priya listens first, then builds on a friend's idea.",
        speech: "Imagine a friend is thinking with you. What would you try?",
        skin: "#a86b3c",
        hair: "#2a160e",
        cloth: "#e86bd6",
        hairStyle: "braid",
        mark: "none",
        accent: "#7a1d62",
    },
];

// Grade titles grow with the player: a spark of effort becomes a light for others.
export const ranks = [
    { grade: 1, title: "Spark", blurb: "A first bright try." },
    { grade: 2, title: "Helper", blurb: "You use what you know to help." },
    { grade: 3, title: "Builder", blurb: "You put the steps together." },
    { grade: 4, title: "Guide", blurb: "You can show someone else a way." },
    { grade: 5, title: "Beacon", blurb: "Your effort lights the path for others." },
];

// Praise the strategy and the effort, not a win over somebody else.
export const cheers = [
    "Smart strategy! 🌟",
    "You kept trying! 🌱",
    "Great effort! 💪",
    "You found a way! 🧭",
    "Curious thinking! 🔍",
    "Brave and careful! 💫",
    "You made a plan! 🗺️",
];

export const defaultCheer = cheers[2];

export function gradeLabel(grade) {
    const rank = ranks.find((item) => item.grade === grade);
    if (!rank) throw new Error(`No grade title for ${grade}`);
    return `Grade ${rank.grade} (${rank.title})`;
}

export function valueLine(person) {
    return `Leads with ${person.value.toLowerCase()}`;
}

export function castIntro() {
    const values = cast.map((person) => person.value.toLowerCase());
    const head = values.slice(0, -1).join(", ");
    return `Mentors stand for ${head}, and ${values[values.length - 1]}.`;
}

export function portraitLabel(person) {
    return `Illustrated portrait of ${person.name}, who leads with ${person.value.toLowerCase()}`;
}

function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
    }[char]));
}

function paint(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`Portrait color must be a hex code, got ${color}`);
    return color;
}

function star(cx, cy, fill) {
    const points = [];
    for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const radius = index % 2 === 0 ? 5 : 2.1;
        points.push(`${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`);
    }
    return `<polygon points="${points.join(" ")}" fill="${paint(fill)}"/>`;
}

function heart(cx, cy, fill) {
    return `<path d="M${cx} ${cy + 2.4} c-2.6-1.8-4.2-3.6-4.2-5.2 a2.2 2.2 0 0 1 4.2-0.6 a2.2 2.2 0 0 1 4.2 0.6 c0 1.6-1.6 3.4-4.2 5.2 z" fill="${paint(fill)}"/>`;
}

function braid(person) {
    if (person.hairStyle !== "braid") return "";
    const hair = paint(person.hair);
    return `<g>
        <circle cx="56" cy="50" r="4" fill="${hair}"/>
        <circle cx="57" cy="57" r="3.8" fill="${hair}"/>
        <circle cx="58" cy="64" r="3.4" fill="${hair}"/>
        <rect x="54.5" y="66.2" width="7" height="2.6" rx="1.3" fill="#ffe14a"/>
    </g>`;
}

function curls(color, spots, radius) {
    return spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`).join("");
}

function hairBack(person) {
    const hair = paint(person.hair);
    switch (person.hairStyle) {
        case "long":
            return `<path d="M16 50c0-26 10-38 24-38s24 12 24 38c1 12 3 24 3 32H13c0-8 2-20 3-32z" fill="${hair}"/>`;
        case "short":
            return `<path d="M20 48c0-20 8-32 20-32s20 12 20 32c-1-12-8-16-20-16s-19 4-20 16z" fill="${hair}"/>`;
        case "curly":
            return curls(hair, [[26, 22], [40, 16], [54, 22], [18, 32], [62, 32], [16, 44], [64, 44]], 8);
        case "bob":
            return `<path d="M15 52c0-24 11-38 25-38s25 14 25 38c0 16-5 24-10 24H25c-5 0-10-8-10-24z" fill="${hair}"/>`;
        case "coils":
            return curls(hair, [[28, 24], [40, 18], [52, 24], [22, 32], [58, 32], [24, 40], [56, 40]], 7);
        case "braid":
            return `<path d="M18 48c0-24 10-36 22-36s22 12 22 36c1 14 4 28 6 36H14c1-10 4-22 4-36z" fill="${hair}"/>`;
        case "hijab":
            return `<path d="M8 78c2-32 12-54 32-58c20 4 30 26 32 58c-8-18-18-24-32-24s-24 6-32 24z" fill="${hair}"/>
                <path d="M14 46c2-24 12-34 26-34s24 10 26 34c6 10 10 20 10 34H4c0-14 4-24 10-34z" fill="${hair}"/>`;
        default:
            throw new Error(`Unknown hair style ${person.hairStyle}`);
    }
}

function bangs(person) {
    const hair = paint(person.hair);
    if (person.hairStyle === "long" || person.hairStyle === "bob" || person.hairStyle === "braid") {
        return `<path d="M24 40c1-12 8-18 16-18s15 6 16 18c-3-7-8-10-16-10s-13 3-16 10z" fill="${hair}"/>`;
    }
    if (person.hairStyle === "short" || person.hairStyle === "coils") {
        return `<path d="M25 38c2-8 7-12 15-12s13 4 15 12c-4-5-8-7-15-7s-11 2-15 7z" fill="${hair}"/>`;
    }
    return "";
}

function glassesFor(eyeY) {
    return `<g fill="none" stroke="#24180f" stroke-width="1.8">
        <circle cx="32" cy="${eyeY}" r="6.6"/>
        <circle cx="48" cy="${eyeY}" r="6.6"/>
        <path d="M38.6 ${eyeY}h2.8"/>
    </g>`;
}

function face(person, cy, radius, ears) {
    const skin = paint(person.skin);
    const eyeY = cy - 1;
    const ear = ears
        ? `<circle cx="23" cy="${cy + 1}" r="4" fill="${skin}"/><circle cx="57" cy="${cy + 1}" r="4" fill="${skin}"/>`
        : "";
    const glasses = person.mark === "glasses" ? glassesFor(eyeY) : "";
    return `${ear}
        <circle cx="40" cy="${cy}" r="${radius}" fill="${skin}"/>
        <circle cx="30" cy="${eyeY + 7}" r="2.8" fill="#e8897a" opacity="0.45"/>
        <circle cx="50" cy="${eyeY + 7}" r="2.8" fill="#e8897a" opacity="0.45"/>
        <path d="M27 ${eyeY - 6}c2.2-2 5.2-2 7.2 0" fill="none" stroke="#24180f" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M46 ${eyeY - 6}c2.2-2 5.2-2 7.2 0" fill="none" stroke="#24180f" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="32" cy="${eyeY}" r="2.5" fill="#24180f"/>
        <circle cx="48" cy="${eyeY}" r="2.5" fill="#24180f"/>
        <circle cx="32.8" cy="${eyeY - 0.8}" r="0.9" fill="#ffffff"/>
        <circle cx="48.8" cy="${eyeY - 0.8}" r="0.9" fill="#ffffff"/>
        <path d="M34 ${cy + 8}c2.4 3.2 9.2 3.2 12 0" fill="none" stroke="#24180f" stroke-width="2.2" stroke-linecap="round"/>
        ${glasses}`;
}

function markSvg(person) {
    if (person.mark === "star") return star(60, 26, person.accent);
    if (person.mark === "heart") return heart(40, 68, person.accent);
    return "";
}

export function portrait(person, titleId = "mentor-portrait-title") {
    const hijab = person.hairStyle === "hijab";
    const cy = hijab ? 48 : 45;
    const radius = hijab ? 15 : 16;
    const title = /^[A-Za-z][A-Za-z0-9-]*$/.test(titleId) ? titleId : "mentor-portrait-title";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" role="img" aria-labelledby="${title}" focusable="false">
        <title id="${title}">${escapeXml(portraitLabel(person))}</title>
        <circle cx="40" cy="40" r="40" fill="${paint(person.cloth)}"/>
        ${hairBack(person)}
        ${face(person, cy, radius, !hijab)}
        ${bangs(person)}
        ${braid(person)}
        ${markSvg(person)}
    </svg>`;
}
