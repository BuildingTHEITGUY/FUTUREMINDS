// The child's own look. Identity options are always available: skin, hair,
// a head covering, glasses, a mobility aid, and clothes. Pins, a cape, and
// a backpack are extras that grow from practice. Nothing here is random
// and nothing is for sale.

export const AVATAR_KEY = "futureminds.avatar.v1";

export const SKINS = [
    { id: "sand", label: "Light sand", hex: "#f3d2b5" },
    { id: "amber", label: "Warm amber", hex: "#e0ac7a" },
    { id: "honey", label: "Honey", hex: "#c68642" },
    { id: "bronze", label: "Bronze", hex: "#8d5524" },
    { id: "oak", label: "Oak", hex: "#5c3317" },
    { id: "deep", label: "Deep brown", hex: "#3b2213" },
];

export const HAIR = [
    { id: "short", label: "Short" },
    { id: "long", label: "Long" },
    { id: "curly", label: "Curly" },
    { id: "coils", label: "Coils" },
    { id: "braids", label: "Braids" },
    { id: "bun", label: "Bun" },
    { id: "bob", label: "Bob" },
    { id: "shaved", label: "Shaved" },
];

export const HAIR_COLORS = [
    { id: "ink", label: "Black", hex: "#24180f" },
    { id: "brown", label: "Brown", hex: "#6b3a22" },
    { id: "auburn", label: "Auburn", hex: "#8c3418" },
    { id: "blonde", label: "Blonde", hex: "#e6c36a" },
    { id: "teal", label: "Teal", hex: "#0f7c86" },
    { id: "silver", label: "Silver", hex: "#d5d8e0" },
];

export const COVERS = [
    { id: "none", label: "No head covering" },
    { id: "hijab", label: "Hijab" },
    { id: "scarf", label: "Headscarf" },
    { id: "cap", label: "Cap" },
    { id: "kufi", label: "Kufi" },
];

export const GLASSES = [
    { id: "none", label: "No glasses" },
    { id: "round", label: "Round glasses" },
    { id: "square", label: "Square glasses" },
];

export const MOBILITY = [
    { id: "none", label: "Standing" },
    { id: "wheelchair", label: "Wheelchair" },
    { id: "cane", label: "Cane" },
    { id: "crutches", label: "Crutches" },
    { id: "walker", label: "Walker" },
];

export const TOPS = [
    { id: "tee", label: "T-shirt" },
    { id: "shirt", label: "Shirt" },
    { id: "tunic", label: "Tunic" },
    { id: "hoodie", label: "Hoodie" },
];

export const BOTTOMS = [
    { id: "trousers", label: "Trousers" },
    { id: "skirt", label: "Skirt" },
    { id: "shorts", label: "Shorts" },
];

export const CLOTH_COLORS = [
    { id: "teal", label: "Teal", hex: "#1aa6a6" },
    { id: "gold", label: "Gold", hex: "#e6b325" },
    { id: "coral", label: "Coral", hex: "#e25b45" },
    { id: "indigo", label: "Indigo", hex: "#3d4db8" },
    { id: "leaf", label: "Leaf", hex: "#2f9e44" },
    { id: "rose", label: "Rose", hex: "#d6336c" },
];

export const BOTTOM_COLORS = [
    { id: "navy", label: "Navy", hex: "#1d3557" },
    { id: "ink", label: "Ink", hex: "#24180f" },
    { id: "sand", label: "Sand", hex: "#c4a574" },
    { id: "plum", label: "Plum", hex: "#6d3b6d" },
];

const GROUPS = {
    skin: SKINS,
    hair: HAIR,
    hairColor: HAIR_COLORS,
    cover: COVERS,
    glasses: GLASSES,
    mobility: MOBILITY,
    top: TOPS,
    topColor: CLOTH_COLORS,
    bottom: BOTTOMS,
    bottomColor: BOTTOM_COLORS,
};

function pick(list, id, fallback) {
    return list.some((item) => item.id === id) ? id : fallback;
}

function hexOf(list, id) {
    const found = list.find((item) => item.id === id);
    return found ? found.hex : list[0].hex;
}

export function defaultAvatar() {
    return {
        version: 1,
        skin: "amber",
        hair: "short",
        hairColor: "ink",
        cover: "none",
        glasses: "none",
        mobility: "none",
        top: "tee",
        topColor: "teal",
        bottom: "trousers",
        bottomColor: "navy",
        pin: "none",
        cape: false,
        backpack: false,
    };
}

export function labelOf(group, id) {
    const found = (GROUPS[group] || []).find((item) => item.id === id);
    return found ? found.label : id;
}

// unlocked is a Set of reward ids. A pin, cape, or backpack that has not
// grown yet is taken off, so a saved look cannot wear a locked extra.
export function normalizeAvatar(data, unlocked = new Set()) {
    const base = defaultAvatar();
    const source = data && typeof data === "object" && !Array.isArray(data) ? data : {};
    const next = { ...base };
    for (const [key, list] of Object.entries(GROUPS)) {
        next[key] = pick(list, source[key], base[key]);
    }
    const pin = typeof source.pin === "string" ? source.pin : "none";
    next.pin = pin.startsWith("pin-") && unlocked.has(pin) ? pin : "none";
    next.cape = source.cape === true && unlocked.has("cape");
    next.backpack = source.backpack === true && unlocked.has("backpack");
    return next;
}

export function loadAvatar(storage, unlocked = new Set()) {
    try {
        const raw = storage.getItem(AVATAR_KEY);
        if (!raw) return defaultAvatar();
        return normalizeAvatar(JSON.parse(raw), unlocked);
    } catch {
        return defaultAvatar();
    }
}

export function saveAvatar(storage, avatar, unlocked = new Set()) {
    const clean = normalizeAvatar(avatar, unlocked);
    try {
        storage.setItem(AVATAR_KEY, JSON.stringify(clean));
    } catch {
        // The look stays on this page if the device refuses storage.
    }
    return clean;
}

function drawUnlocked(avatar) {
    const ids = new Set();
    if (avatar?.cape === true) ids.add("cape");
    if (avatar?.backpack === true) ids.add("backpack");
    if (typeof avatar?.pin === "string" && avatar.pin.startsWith("pin-")) ids.add(avatar.pin);
    return ids;
}

export function describeAvatar(avatar) {
    const look = normalizeAvatar(avatar, drawUnlocked(avatar));
    const parts = [
        `${labelOf("skin", look.skin)} skin`,
        look.cover === "none" ? `${labelOf("hair", look.hair)} ${labelOf("hairColor", look.hairColor).toLowerCase()} hair` : labelOf("cover", look.cover).toLowerCase(),
        labelOf("glasses", look.glasses).toLowerCase(),
        labelOf("mobility", look.mobility).toLowerCase(),
        `${labelOf("topColor", look.topColor).toLowerCase()} ${labelOf("top", look.top).toLowerCase()}`,
        `${labelOf("bottomColor", look.bottomColor).toLowerCase()} ${labelOf("bottom", look.bottom).toLowerCase()}`,
    ];
    if (look.pin !== "none") parts.push(`${look.pin.replace("pin-", "")} pin`);
    if (look.cape) parts.push("cape");
    if (look.backpack) parts.push("backpack");
    return `Your look: ${parts.join(", ")}.`;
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

function curls(color, spots) {
    return spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`).join("");
}

function hairBack(look, color) {
    if (look.cover === "hijab" || look.cover === "scarf" || look.hair === "shaved") return "";
    if (look.hair === "long" || look.hair === "braids") {
        return `<path d="M40 58c0-6 4-10 8-14c8 2 28 2 36 0c6 6 10 12 10 20c2 18 6 40 8 62H34c2-16 6-40 6-68z" fill="${color}"/>`;
    }
    if (look.hair === "bob") {
        return `<path d="M38 70c0-28 12-46 32-46s32 18 32 46c0 22-6 36-14 36H52c-8 0-14-14-14-36z" fill="${color}"/>`;
    }
    if (look.hair === "curly") return curls(color, [[46, 36, 10], [70, 28, 11], [94, 36, 10], [40, 50, 9], [100, 50, 9]]);
    if (look.hair === "coils") return curls(color, [[48, 38, 8], [70, 30, 9], [92, 38, 8], [42, 50, 7], [98, 50, 7], [56, 26, 6]]);
    if (look.hair === "bun") return `<circle cx="70" cy="24" r="12" fill="${color}"/><path d="M46 52c2-16 10-26 24-26s22 10 24 26c-6-8-14-12-24-12s-18 4-24 12z" fill="${color}"/>`;
    return `<path d="M46 54c0-20 10-32 24-32s24 12 24 32c-4-12-12-16-24-16s-20 4-24 16z" fill="${color}"/>`;
}

function bangs(look, color) {
    if (look.cover === "hijab" || look.cover === "scarf" || look.hair === "shaved" || look.hair === "curly" || look.hair === "coils") return "";
    return `<path d="M50 58c2-14 10-20 20-20s18 6 20 20c-6-8-12-10-20-10s-14 2-20 10z" fill="${color}"/>`;
}

function braids(look, color) {
    if (look.hair !== "braids" || look.cover === "hijab" || look.cover === "scarf") return "";
    return `<g fill="${color}">
        <circle cx="108" cy="78" r="5"/><circle cx="110" cy="88" r="4.5"/><circle cx="112" cy="97" r="4"/>
        <circle cx="32" cy="78" r="5"/><circle cx="30" cy="88" r="4.5"/><circle cx="28" cy="97" r="4"/>
    </g>`;
}

function coverOf(look, cloth) {
    if (look.cover === "hijab") {
        return `<path data-cover="hijab" d="M70 16c-34 4-46 32-48 62c-1 18 4 36 14 48h68c10-12 15-30 14-48c-2-30-14-58-48-62z" fill="${cloth}"/>
            <path d="M46 70c4-24 14-36 24-36s20 12 24 36c-8-10-16-14-24-14s-16 4-24 14z" fill="${cloth}"/>`;
    }
    if (look.cover === "scarf") {
        return `<path data-cover="scarf" d="M42 46c2-24 14-34 28-34s26 10 28 34c8 8 16 20 18 34H96c-2-10-6-16-12-20c-4 16-10 24-14 24s-10-8-14-24c-6 4-10 10-12 20H24c2-14 10-26 18-34z" fill="${cloth}"/>`;
    }
    if (look.cover === "cap") {
        return `<path data-cover="cap" d="M44 52c2-22 12-32 26-32s24 10 26 32c-8-10-16-14-26-14s-18 4-26 14z" fill="${cloth}"/>
            <ellipse cx="92" cy="54" rx="22" ry="7" fill="${cloth}"/>`;
    }
    if (look.cover === "kufi") {
        return `<path data-cover="kufi" d="M48 50c2-22 12-30 22-30s20 8 22 30c-6-8-14-12-22-12s-16 4-22 12z" fill="${cloth}"/>`;
    }
    return "";
}

function glassesOf(look) {
    if (look.glasses === "none") return "";
    const shape = look.glasses === "square"
        ? `<rect data-glasses="square" x="50" y="62" width="16" height="12" rx="2" fill="none" stroke="#24180f" stroke-width="2"/>
           <rect x="74" y="62" width="16" height="12" rx="2" fill="none" stroke="#24180f" stroke-width="2"/>`
        : `<circle data-glasses="round" cx="58" cy="68" r="8" fill="none" stroke="#24180f" stroke-width="2"/>
           <circle cx="82" cy="68" r="8" fill="none" stroke="#24180f" stroke-width="2"/>`;
    return `<g>${shape}<path d="M66 68h8" fill="none" stroke="#24180f" stroke-width="2"/></g>`;
}

function pinOf(pin) {
    if (!pin || pin === "none") return "";
    const kind = pin.replace("pin-", "");
    if (kind === "star" || kind === "curiosity") {
        return `<polygon data-pin="${kind}" points="70,96 73,104 82,104 75,109 78,118 70,113 62,118 65,109 58,104 67,104" fill="#ffe14a"/>`;
    }
    if (kind === "ribbon" || kind === "responsibility") {
        return `<path data-pin="${kind}" d="M70 96l8 6v16l-8-5-8 5v-16z" fill="#ffe14a"/>`;
    }
    if (kind === "flower" || kind === "kindness") {
        return `<g data-pin="${kind}" fill="#ff8fab"><circle cx="70" cy="104" r="3"/><circle cx="64" cy="108" r="3.2"/><circle cx="76" cy="108" r="3.2"/><circle cx="66" cy="114" r="3.2"/><circle cx="74" cy="114" r="3.2"/></g>`;
    }
    if (kind === "compass" || kind === "honesty") {
        return `<g data-pin="${kind}"><circle cx="70" cy="108" r="8" fill="none" stroke="#ffe14a" stroke-width="2"/><path d="M70 100v16M62 108h16" stroke="#ffe14a" stroke-width="2"/></g>`;
    }
    if (kind === "lantern" || kind === "perseverance") {
        return `<g data-pin="${kind}"><rect x="64" y="100" width="12" height="16" rx="2" fill="#ffe14a"/><path d="M70 96v4" stroke="#e6b325" stroke-width="2"/></g>`;
    }
    if (kind === "courage") return `<path data-pin="courage" d="M70 96l10 4v8c0 8-6 12-10 14c-4-2-10-6-10-14v-8z" fill="#ffe14a"/>`;
    if (kind === "teamwork") return `<g data-pin="teamwork"><circle cx="64" cy="108" r="6" fill="#9af7ff"/><circle cx="76" cy="108" r="6" fill="#ffe14a"/></g>`;
    return `<circle data-pin="${kind}" cx="70" cy="108" r="6" fill="#ffe14a"/>`;
}

function legs(look, bottom, seated) {
    if (look.bottom === "skirt") {
        const top = seated ? 118 : 124;
        const hem = seated ? 142 : 168;
        return `<path d="M48 ${top}h44l8 ${hem - top}H40z" fill="${bottom}" stroke="#f4f1ff" stroke-width="2"/>`;
    }
    const hem = look.bottom === "shorts" ? (seated ? 132 : 146) : (seated ? 140 : 168);
    const top = seated ? 120 : 124;
    return `<rect x="52" y="${top}" width="14" height="${hem - top}" rx="4" fill="${bottom}" stroke="#f4f1ff" stroke-width="2"/>
        <rect x="74" y="${top}" width="14" height="${hem - top}" rx="4" fill="${bottom}" stroke="#f4f1ff" stroke-width="2"/>`;
}

function aid(look) {
    if (look.mobility === "wheelchair") {
        return `<g data-aid="wheelchair" fill="none" stroke="#f4f1ff" stroke-width="4" stroke-linecap="round">
            <circle cx="46" cy="148" r="22"/>
            <circle cx="46" cy="148" r="3" fill="#f4f1ff" stroke="none"/>
            <circle cx="112" cy="158" r="10"/>
            <path d="M46 148h40v-28h-16"/>
            <path d="M86 136h24v22"/>
        </g>`;
    }
    if (look.mobility === "cane") {
        return `<path data-aid="cane" d="M112 96c10 0 12 8 12 12v52" fill="none" stroke="#e6c36a" stroke-width="4" stroke-linecap="round"/>`;
    }
    if (look.mobility === "crutches") {
        return `<g data-aid="crutches" fill="none" stroke="#f4f1ff" stroke-width="3" stroke-linecap="round">
            <path d="M28 88v78M112 88v78"/><path d="M22 100h12M106 100h12"/>
        </g>`;
    }
    if (look.mobility === "walker") {
        return `<g data-aid="walker" fill="none" stroke="#f4f1ff" stroke-width="4" stroke-linecap="round">
            <path d="M96 108v58M124 108v58M96 108h28M96 150h10M114 150h10"/>
        </g>`;
    }
    return "";
}

export function avatarSvg(avatar, titleId = "your-look-title") {
    const look = normalizeAvatar(avatar, drawUnlocked(avatar));
    const skin = hexOf(SKINS, look.skin);
    const hair = hexOf(HAIR_COLORS, look.hairColor);
    const cloth = hexOf(CLOTH_COLORS, look.topColor);
    const bottom = hexOf(BOTTOM_COLORS, look.bottomColor);
    const seated = look.mobility === "wheelchair";
    const title = /^[A-Za-z][A-Za-z0-9-]*$/.test(titleId) ? titleId : "your-look-title";
    const ears = look.cover === "hijab" ? "" : `<circle cx="42" cy="72" r="6" fill="${skin}"/><circle cx="98" cy="72" r="6" fill="${skin}"/>`;
    const torsoTop = seated ? 86 : 90;
    const torsoHeight = look.top === "tunic" ? (seated ? 40 : 52) : 40;
    const hood = look.top === "hoodie" && look.cover === "none"
        ? `<path d="M46 78c2-28 14-40 24-40s22 12 24 40c-6-8-14-12-24-12s-18 4-24 12z" fill="${cloth}"/>`
        : "";
    const collar = look.top === "shirt" ? `<path d="M60 90l10 10 10-10" fill="none" stroke="#f4f1ff" stroke-width="2"/>` : "";
    const cape = look.cape ? `<path data-wear="cape" d="M48 88c-16 10-22 36-18 70h10c-4-28 0-48 12-58c8 10 12 28 10 58h10c6-34-2-60-24-70z" fill="#3d4db8"/>` : "";
    const pack = look.backpack ? `<rect data-wear="backpack" x="96" y="92" width="22" height="30" rx="6" fill="#e6b325" stroke="#1a1440" stroke-width="2"/>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 180" role="img" aria-labelledby="${title}" focusable="false" data-mobility="${look.mobility}" data-cover="${look.cover}">
        <title id="${title}">${escapeXml(describeAvatar(look))}</title>
        ${aid(look)}
        ${cape}
        ${pack}
        ${hairBack(look, hair)}
        ${hood}
        <rect x="34" y="${torsoTop + 8}" width="14" height="36" rx="6" fill="${skin}"/>
        <rect x="92" y="${torsoTop + 8}" width="14" height="36" rx="6" fill="${skin}"/>
        <rect x="46" y="${torsoTop}" width="48" height="${torsoHeight}" rx="12" fill="${cloth}" stroke="#f4f1ff" stroke-width="2"/>
        ${collar}
        ${legs(look, bottom, seated)}
        ${look.cover === "hijab" || look.cover === "scarf" ? coverOf(look, cloth) : ""}
        ${ears}
        <circle cx="70" cy="70" r="24" fill="${skin}"/>
        ${bangs(look, hair)}
        ${braids(look, hair)}
        ${look.cover === "cap" || look.cover === "kufi" ? coverOf(look, cloth) : ""}
        <circle cx="60" cy="68" r="3" fill="#24180f"/>
        <circle cx="80" cy="68" r="3" fill="#24180f"/>
        <circle cx="61" cy="67" r="1" fill="#ffffff"/>
        <circle cx="81" cy="67" r="1" fill="#ffffff"/>
        <path d="M62 82c3 4 13 4 16 0" fill="none" stroke="#24180f" stroke-width="2" stroke-linecap="round"/>
        ${glassesOf(look)}
        ${pinOf(look.pin)}
    </svg>`;
}
