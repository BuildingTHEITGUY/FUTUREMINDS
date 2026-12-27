// Inline SVG diagrams for maths questions. Zero dependencies, no image URLs.
// A question may declare a `visual` spec. The practice screen mounts the
// drawing beside the prompt. Read-aloud still speaks only the prompt text.

const PALETTE = {
    ink: "#1a1440",
    paper: "#fff8e8",
    panel: "#2a2160",
    cyan: "#9af7ff",
    gold: "#ffe14a",
    pink: "#ff8fab",
    mint: "#5dff4a",
    white: "#ffffff",
    coin: "#d9dde8",
    coinEdge: "#1a1440",
    note5: "#c9844a",
    note10: "#3d9b6e",
    note20: "#6b7fd7",
    bar: "#ffe14a",
    barAlt: "#9af7ff",
    grid: "#7aa0d8",
    axis: "#ffffff",
    handHour: "#1a1440",
    handMinute: "#c40058",
};

export const VISUAL_TYPES = ["clock", "coins", "shape", "angle", "measure", "perimeter", "area", "grid", "chart"];

function escapeXml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function num(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function polar(cx, cy, radius, degrees) {
    const rad = ((degrees - 90) * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
}

function svgWrap(viewBox, ariaLabel, body) {
    const label = String(ariaLabel || "").trim() || "Maths diagram";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${escapeXml(label)}" focusable="false" class="question-visual-svg">${body}</svg>`;
}

function textEl(x, y, content, opts = {}) {
    const size = opts.size ?? 14;
    const fill = opts.fill ?? PALETTE.ink;
    const anchor = opts.anchor ?? "middle";
    const weight = opts.weight ?? 700;
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}" font-family="Outfit, Segoe UI, sans-serif">${escapeXml(content)}</text>`;
}

function defaultClockLabel(hour, minute) {
    const hour12 = ((Math.round(hour) % 12) + 12) % 12 || 12;
    const minuteMarks = ["12", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];
    const minuteIndex = Math.round(minute / 5) % 12;
    const hourHint = minute < 8 ? String(hour12) : `near ${hour12}`;
    return `Analogue clock with 12 numerals. The short hour hand points toward ${hourHint}. The long minute hand points toward ${minuteMarks[minuteIndex]}.`;
}

function renderClock(spec) {
    const hour = clamp(num(spec.hour, 3), 0, 23);
    const minute = clamp(num(spec.minute, 0), 0, 59);
    const cx = 120;
    const cy = 120;
    const r = 100;
    let ticks = "";
    for (let i = 0; i < 60; i += 1) {
        const outer = polar(cx, cy, 92, i * 6);
        const inner = polar(cx, cy, i % 5 === 0 ? 80 : 86, i * 6);
        const width = i % 5 === 0 ? 3 : 1.5;
        ticks += `<line x1="${inner[0].toFixed(1)}" y1="${inner[1].toFixed(1)}" x2="${outer[0].toFixed(1)}" y2="${outer[1].toFixed(1)}" stroke="${PALETTE.ink}" stroke-width="${width}" stroke-linecap="round"/>`;
    }
    let numerals = "";
    for (let n = 1; n <= 12; n += 1) {
        const [x, y] = polar(cx, cy, 66, n * 30);
        numerals += textEl(x.toFixed(1), (y + 5).toFixed(1), String(n), { size: 16, fill: PALETTE.ink });
    }
    const hourAngle = ((hour % 12) + minute / 60) * 30;
    const minuteAngle = minute * 6;
    const [hx, hy] = polar(cx, cy, 48, hourAngle);
    const [mx, my] = polar(cx, cy, 74, minuteAngle);
    const body = `
      <rect x="8" y="8" width="224" height="224" rx="28" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${PALETTE.paper}" stroke="${PALETTE.ink}" stroke-width="5"/>
      ${ticks}
      ${numerals}
      <line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="${PALETTE.handHour}" stroke-width="8" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="${PALETTE.handMinute}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="7" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="3"/>
    `;
    return svgWrap("0 0 240 240", spec.ariaLabel || defaultClockLabel(hour, minute), body);
}

function moneyKind(item) {
    const value = num(item.value ?? item, 1);
    if (item.kind === "note" || item.kind === "coin") return item.kind;
    return value >= 5 ? "note" : "coin";
}

function flattenMoney(spec) {
    const raw = Array.isArray(spec.items) ? spec.items : Array.isArray(spec.coins) ? spec.coins : [];
    const items = [];
    for (const entry of raw) {
        if (typeof entry === "number") {
            items.push({ value: entry, kind: moneyKind({ value: entry }) });
            continue;
        }
        const count = Math.max(1, Math.round(num(entry.count, 1)));
        const value = num(entry.value, 1);
        const kind = moneyKind(entry);
        for (let i = 0; i < count; i += 1) items.push({ value, kind });
    }
    return items.slice(0, 12);
}

function defaultCoinsLabel(items) {
    if (items.length === 0) return "UAE dirham money.";
    const parts = items.map((item) => `${item.value} dirham ${item.kind}`);
    return `UAE dirham money shown: ${parts.join(", ")}.`;
}

function renderCoins(spec) {
    const items = flattenMoney(spec);
    const cols = Math.min(4, Math.max(1, items.length));
    const rows = Math.max(1, Math.ceil(items.length / cols));
    const cellW = 88;
    const cellH = 78;
    const width = Math.max(240, cols * cellW + 24);
    const height = rows * cellH + 28;
    let drawings = "";
    items.forEach((item, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = 16 + col * cellW;
        const y = 16 + row * cellH;
        if (item.kind === "note") {
            const fill = item.value >= 20 ? PALETTE.note20 : item.value >= 10 ? PALETTE.note10 : PALETTE.note5;
            drawings += `<rect x="${x}" y="${y + 10}" width="76" height="46" rx="6" fill="${fill}" stroke="${PALETTE.ink}" stroke-width="3"/>`;
            drawings += textEl(x + 38, y + 32, `${item.value}`, { size: 18, fill: PALETTE.white });
            drawings += textEl(x + 38, y + 48, "AED", { size: 11, fill: PALETTE.white });
        } else {
            drawings += `<circle cx="${x + 38}" cy="${y + 34}" r="28" fill="${PALETTE.coin}" stroke="${PALETTE.coinEdge}" stroke-width="3"/>`;
            drawings += `<circle cx="${x + 38}" cy="${y + 34}" r="21" fill="none" stroke="${PALETTE.ink}" stroke-width="1.5"/>`;
            drawings += textEl(x + 38, y + 32, `${item.value}`, { size: 16, fill: PALETTE.ink });
            drawings += textEl(x + 38, y + 48, "AED", { size: 10, fill: PALETTE.ink });
        }
    });
    const body = `<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>${drawings}`;
    return svgWrap(`0 0 ${width} ${height}`, spec.ariaLabel || defaultCoinsLabel(items), body);
}

function polygonPoints(cx, cy, radius, sides, rotation = -90) {
    const points = [];
    for (let i = 0; i < sides; i += 1) {
        const angle = rotation + (360 / sides) * i;
        const rad = (angle * Math.PI) / 180;
        points.push([cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)]);
    }
    return points;
}

function pointsAttr(points) {
    return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function draw2dShape(kind) {
    const cx = 130;
    const cy = 118;
    if (kind === "circle") {
        return `<circle cx="${cx}" cy="${cy}" r="70" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>`;
    }
    if (kind === "rectangle") {
        return `<rect x="40" y="58" width="180" height="110" rx="4" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>`;
    }
    if (kind === "square") {
        return `<rect x="60" y="48" width="140" height="140" rx="4" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>`;
    }
    if (kind === "triangle" || kind === "isosceles triangle" || kind === "equilateral triangle") {
        const pts = kind === "triangle" ? [[130, 36], [46, 196], [214, 196]] : [[130, 36], [50, 196], [210, 196]];
        return `<polygon points="${pointsAttr(pts)}" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4" stroke-linejoin="round"/>`;
    }
    if (kind === "right triangle") {
        return `<polygon points="50,196 50,48 214,196" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4" stroke-linejoin="round"/>`;
    }
    const sides = kind === "pentagon" || kind === "regular pentagon" ? 5
        : kind === "hexagon" || kind === "regular hexagon" ? 6
            : kind === "octagon" ? 8
                : kind === "rhombus" || kind === "kite" ? 4
                    : 0;
    if (kind === "rhombus") {
        return `<polygon points="130,36 214,118 130,200 46,118" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>`;
    }
    if (kind === "kite") {
        return `<polygon points="130,28 200,100 130,210 60,100" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>`;
    }
    if (sides) {
        return `<polygon points="${pointsAttr(polygonPoints(cx, cy, 78, sides))}" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4" stroke-linejoin="round"/>`;
    }
    return `<rect x="60" y="48" width="140" height="140" rx="4" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>`;
}

function draw3dShape(kind) {
    if (kind === "sphere") {
        return `
          <circle cx="130" cy="120" r="72" fill="${PALETTE.cyan}" stroke="${PALETTE.ink}" stroke-width="4"/>
          <ellipse cx="130" cy="120" rx="72" ry="22" fill="none" stroke="${PALETTE.ink}" stroke-width="2"/>
          <ellipse cx="108" cy="96" rx="18" ry="10" fill="${PALETTE.white}" opacity="0.7"/>
        `;
    }
    if (kind === "cube") {
        return `
          <polygon points="70,90 130,58 190,90 130,122" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <polygon points="70,90 130,122 130,190 70,158" fill="${PALETTE.note5}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <polygon points="190,90 130,122 130,190 190,158" fill="${PALETTE.note10}" stroke="${PALETTE.ink}" stroke-width="3"/>
        `;
    }
    if (kind === "cuboid") {
        return `
          <polygon points="48,96 150,62 220,96 118,130" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <polygon points="48,96 118,130 118,188 48,154" fill="${PALETTE.note5}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <polygon points="220,96 118,130 118,188 220,154" fill="${PALETTE.note10}" stroke="${PALETTE.ink}" stroke-width="3"/>
        `;
    }
    if (kind === "cylinder") {
        return `
          <ellipse cx="130" cy="62" rx="62" ry="22" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <path d="M68 62 v96 a62 22 0 0 0 124 0 v-96" fill="${PALETTE.cyan}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <ellipse cx="130" cy="158" rx="62" ry="22" fill="${PALETTE.barAlt}" stroke="${PALETTE.ink}" stroke-width="3"/>
        `;
    }
    if (kind === "cone") {
        return `
          <polygon points="130,36 58,168 202,168" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <ellipse cx="130" cy="168" rx="72" ry="22" fill="${PALETTE.cyan}" stroke="${PALETTE.ink}" stroke-width="3"/>
        `;
    }
    if (kind === "pyramid") {
        return `
          <polygon points="130,36 48,168 150,196" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <polygon points="130,36 150,196 214,156" fill="${PALETTE.note10}" stroke="${PALETTE.ink}" stroke-width="3"/>
          <polygon points="48,168 150,196 214,156" fill="${PALETTE.note5}" stroke="${PALETTE.ink}" stroke-width="3"/>
        `;
    }
    return draw3dShape("cube");
}

function symmetryLines(kind) {
    if (kind === "square") {
        return `
          <line x1="130" y1="48" x2="130" y2="188" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
          <line x1="60" y1="118" x2="200" y2="118" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
          <line x1="60" y1="48" x2="200" y2="188" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
          <line x1="200" y1="48" x2="60" y2="188" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
        `;
    }
    if (kind === "rectangle") {
        return `
          <line x1="130" y1="58" x2="130" y2="168" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
          <line x1="40" y1="113" x2="220" y2="113" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
        `;
    }
    if (kind === "circle") {
        return `<line x1="130" y1="48" x2="130" y2="188" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>
          <line x1="60" y1="118" x2="200" y2="118" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>`;
    }
    if (kind === "isosceles triangle" || kind === "triangle") {
        return `<line x1="130" y1="36" x2="130" y2="196" stroke="${PALETTE.pink}" stroke-width="3" stroke-dasharray="7 5"/>`;
    }
    return "";
}

function vertexLabels(kind) {
    if (kind === "triangle" || kind === "isosceles triangle" || kind === "equilateral triangle") {
        return `${textEl(130, 28, "A")}${textEl(36, 214, "B")}${textEl(224, 214, "C")}`;
    }
    if (kind === "square" || kind === "rectangle") {
        return `${textEl(48, 50, "A")}${textEl(214, 50, "B")}${textEl(214, 214, "C")}${textEl(48, 214, "D")}`;
    }
    return "";
}

function renderShape(spec) {
    const kind = String(spec.kind || spec.shape || "square").toLowerCase();
    const solid = ["cube", "cuboid", "sphere", "cone", "cylinder", "pyramid"].includes(kind);
    const drawing = solid ? draw3dShape(kind) : draw2dShape(kind);
    const labels = spec.labels === true || spec.vertices === true ? vertexLabels(kind) : "";
    const folds = spec.symmetry ? symmetryLines(kind) : "";
    const caption = spec.caption ? textEl(130, 228, spec.caption, { size: 14, fill: PALETTE.white }) : "";
    const body = `<rect x="6" y="6" width="248" height="228" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>${drawing}${folds}${labels}${caption}`;
    const fallback = solid
        ? `A drawing of a ${kind}.`
        : `A flat ${kind}${spec.symmetry ? " with dashed fold lines" : ""}${spec.labels || spec.vertices ? " and labeled corners" : ""}.`;
    return svgWrap("0 0 260 240", spec.ariaLabel || fallback, body);
}

function angleRay(cx, cy, length, degrees) {
    const rad = (degrees * Math.PI) / 180;
    return [cx + length * Math.cos(rad), cy - length * Math.sin(rad)];
}

function drawOneAngle(cx, cy, degrees, label, size = 78) {
    const deg = clamp(num(degrees, 45), 1, 359);
    const [x2, y2] = angleRay(cx, cy, size, deg);
    const [ax, ay] = angleRay(cx, cy, 28, 0);
    const [bx, by] = angleRay(cx, cy, 28, deg);
    const large = deg > 180 ? 1 : 0;
    const sweep = 0;
    let mark = `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} A 28 28 0 ${large} ${sweep} ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${PALETTE.gold}" stroke-width="3"/>`;
    if (Math.abs(deg - 90) < 0.5) {
        mark = `<path d="M ${cx + 18} ${cy} L ${cx + 18} ${cy - 18} L ${cx} ${cy - 18}" fill="none" stroke="${PALETTE.gold}" stroke-width="3"/>`;
    }
    const labelText = label ? textEl(cx, cy + 28, label, { size: 13, fill: PALETTE.white }) : "";
    return `
      <line x1="${cx}" y1="${cy}" x2="${cx + size}" y2="${cy}" stroke="${PALETTE.white}" stroke-width="4" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${PALETTE.white}" stroke-width="4" stroke-linecap="round"/>
      ${mark}
      <circle cx="${cx}" cy="${cy}" r="4" fill="${PALETTE.gold}"/>
      ${labelText}
    `;
}

function renderAngle(spec) {
    const group = Array.isArray(spec.angles) ? spec.angles : null;
    if (group && group.length > 0) {
        const items = group.slice(0, 4);
        const width = Math.max(280, items.length * 120 + 20);
        const height = 180;
        let drawings = "";
        items.forEach((item, index) => {
            const cx = 50 + index * 120;
            drawings += drawOneAngle(cx, 120, item.degrees, item.label || `${item.degrees}°`, 70);
        });
        const labels = items.map((item) => item.label || `${item.degrees} degrees`).join(", ");
        const body = `<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>${drawings}`;
        return svgWrap(`0 0 ${width} ${height}`, spec.ariaLabel || `Drawn angles labeled ${labels}.`, body);
    }
    const degrees = clamp(num(spec.degrees, 45), 1, 359);
    const label = spec.label ? String(spec.label) : "";
    const body = `<rect x="6" y="6" width="248" height="188" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>${drawOneAngle(48, 140, degrees, label, 120)}`;
    const fallback = `An angle drawn with two rays and a curved mark${label ? `, labeled ${label}` : ""}.`;
    return svgWrap("0 0 260 200", spec.ariaLabel || fallback, body);
}

function renderMeasure(spec) {
    const type = spec.type;
    const shape = String(spec.shape || spec.kind || "rectangle").toLowerCase();
    const unit = spec.unit || "cm";
    const width = num(spec.width ?? spec.length, 5);
    const height = num(spec.height ?? spec.breadth, shape === "square" ? width : 3);
    const sides = Array.isArray(spec.sides) ? spec.sides.map((side) => num(side, 0)) : null;
    const showGrid = type === "area" || spec.grid === true;
    const showRuler = spec.ruler === true || spec.kind === "ruler";

    if (showRuler) {
        const length = clamp(num(spec.length ?? spec.value, 8), 1, 20);
        const max = Math.max(10, Math.ceil(length));
        const left = 24;
        const top = 70;
        const scale = 280 / max;
        let ticks = "";
        for (let i = 0; i <= max; i += 1) {
            const x = left + i * scale;
            ticks += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + (i % 5 === 0 ? 22 : 12)}" stroke="${PALETTE.ink}" stroke-width="2"/>`;
            if (i % 1 === 0) ticks += textEl(x, top + 40, String(i), { size: 11 });
        }
        const barW = length * scale;
        const body = `
          <rect x="6" y="6" width="328" height="148" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
          <rect x="${left}" y="${top}" width="${max * scale}" height="28" fill="${PALETTE.paper}" stroke="${PALETTE.ink}" stroke-width="3"/>
          ${ticks}
          <rect x="${left}" y="36" width="${barW}" height="18" rx="4" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="2"/>
          ${textEl(170, 150, spec.caption || `Scale in ${unit}`, { size: 13, fill: PALETTE.white })}
        `;
        return svgWrap("0 0 340 160", spec.ariaLabel || `A ruler marked from 0 to ${max} ${unit}, with a bar drawn along the scale.`, body);
    }

    if (showGrid && (shape === "rectangle" || shape === "square")) {
        const cols = clamp(Math.round(width), 1, 10);
        const rows = clamp(Math.round(height), 1, 8);
        const cell = 28;
        const left = 50;
        const top = 36;
        let cells = "";
        for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1) {
                cells += `<rect x="${left + c * cell}" y="${top + r * cell}" width="${cell}" height="${cell}" fill="${(r + c) % 2 ? PALETTE.barAlt : PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="2"/>`;
            }
        }
        const svgW = left + cols * cell + 50;
        const svgH = top + rows * cell + 50;
        const body = `
          <rect x="6" y="6" width="${svgW - 12}" height="${svgH - 12}" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
          ${cells}
          ${textEl(left + (cols * cell) / 2, top + rows * cell + 24, `${width} ${unit}`, { size: 14, fill: PALETTE.white })}
          ${textEl(28, top + (rows * cell) / 2, `${height}`, { size: 14, fill: PALETTE.white })}
        `;
        return svgWrap(`0 0 ${svgW} ${svgH}`, spec.ariaLabel || `A ${shape} drawn on a grid of unit squares, ${width} ${unit} by ${height} ${unit}.`, body);
    }

    if (shape === "triangle") {
        const a = sides?.[0] ?? 3;
        const b = sides?.[1] ?? 4;
        const c = sides?.[2] ?? 5;
        const body = `
          <rect x="6" y="6" width="268" height="208" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
          <polygon points="140,36 40,180 240,180" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>
          ${textEl(78, 100, `${a} ${unit}`, { size: 13, fill: PALETTE.white })}
          ${textEl(210, 100, `${b} ${unit}`, { size: 13, fill: PALETTE.white })}
          ${textEl(140, 204, `${c} ${unit}`, { size: 13, fill: PALETTE.white })}
        `;
        return svgWrap("0 0 280 220", spec.ariaLabel || `A triangle with sides labeled ${a} ${unit}, ${b} ${unit} and ${c} ${unit}.`, body);
    }

    const wPx = shape === "square" ? 140 : 180;
    const hPx = shape === "square" ? 140 : 100;
    const left = (280 - wPx) / 2;
    const top = 40;
    const body = `
      <rect x="6" y="6" width="268" height="208" rx="18" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
      <rect x="${left}" y="${top}" width="${wPx}" height="${hPx}" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="4"/>
      ${textEl(140, top + hPx + 24, `${width} ${unit}`, { size: 14, fill: PALETTE.white })}
      ${textEl(left - 22, top + hPx / 2, `${height}`, { size: 14, fill: PALETTE.white })}
    `;
    const kindName = type === "perimeter" ? "perimeter" : type === "area" ? "area" : "measurement";
    return svgWrap("0 0 280 220", spec.ariaLabel || `A ${shape} for a ${kindName} question, labeled ${width} ${unit} by ${height} ${unit}.`, body);
}

function renderGrid(spec) {
    const points = Array.isArray(spec.points) ? spec.points : [];
    const quadrants = spec.quadrants === 4 || spec.min < 0 ? 4 : 1;
    const max = clamp(Math.round(num(spec.max, 6)), 4, 10);
    const min = quadrants === 4 ? -max : 0;
    const size = 240;
    const pad = 28;
    const span = max - min;
    const scale = (size - pad * 2) / span;
    const originX = pad + (0 - min) * scale;
    const originY = size - pad - (0 - min) * scale;
    const toX = (x) => pad + (x - min) * scale;
    const toY = (y) => size - pad - (y - min) * scale;
    let lines = "";
    for (let v = min; v <= max; v += 1) {
        const x = toX(v);
        const y = toY(v);
        lines += `<line x1="${x}" y1="${pad}" x2="${x}" y2="${size - pad}" stroke="${PALETTE.grid}" stroke-width="${v === 0 ? 0 : 1}"/>`;
        lines += `<line x1="${pad}" y1="${y}" x2="${size - pad}" y2="${y}" stroke="${PALETTE.grid}" stroke-width="${v === 0 ? 0 : 1}"/>`;
        if (v !== 0) {
            lines += textEl(x, originY + 14, String(v), { size: 10, fill: PALETTE.white });
            lines += textEl(originX - 12, y + 4, String(v), { size: 10, fill: PALETTE.white });
        }
    }
    let plotted = "";
    const described = [];
    for (const point of points) {
        const x = num(point.x, 0);
        const y = num(point.y, 0);
        const px = toX(x);
        const py = toY(y);
        const label = point.label != null ? String(point.label) : "";
        plotted += `<circle cx="${px}" cy="${py}" r="6" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="2"/>`;
        if (label) plotted += textEl(px + 12, py - 8, label, { size: 13, fill: PALETTE.gold, anchor: "start" });
        described.push(label ? `${label} at ${x} across and ${y} up` : `a point ${x} across and ${y} up`);
    }
    const body = `
      <rect x="4" y="4" width="${size - 8}" height="${size - 8}" rx="16" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
      ${lines}
      <line x1="${pad}" y1="${originY}" x2="${size - pad}" y2="${originY}" stroke="${PALETTE.axis}" stroke-width="3"/>
      <line x1="${originX}" y1="${pad}" x2="${originX}" y2="${size - pad}" stroke="${PALETTE.axis}" stroke-width="3"/>
      ${textEl(size - 16, originY - 8, "x", { size: 12, fill: PALETTE.cyan })}
      ${textEl(originX + 12, pad + 4, "y", { size: 12, fill: PALETTE.cyan })}
      ${plotted}
    `;
    const fallback = described.length
        ? `Coordinate grid with ${described.join("; ")}.`
        : "Coordinate grid with numbered axes.";
    return svgWrap(`0 0 ${size} ${size}`, spec.ariaLabel || fallback, body);
}

function chartRows(spec) {
    if (Array.isArray(spec.categories)) {
        return spec.categories.map((row) => ({
            label: String(row.label ?? row.name ?? ""),
            value: num(row.value, 0),
        }));
    }
    const labels = Array.isArray(spec.labels) ? spec.labels : [];
    const values = Array.isArray(spec.values) ? spec.values : [];
    return labels.map((label, index) => ({ label: String(label), value: num(values[index], 0) }));
}

function renderBarChart(spec, rows) {
    const width = 340;
    const height = 220;
    const left = 42;
    const bottom = 176;
    const top = 28;
    const maxValue = Math.max(1, num(spec.yMax, 0), ...rows.map((row) => row.value));
    const step = num(spec.scale, 0) || (maxValue <= 10 ? 1 : maxValue <= 20 ? 2 : 5);
    const yMax = Math.ceil(maxValue / step) * step;
    const plotH = bottom - top;
    const gap = 16;
    const barW = Math.min(48, (width - left - 24 - gap * rows.length) / Math.max(1, rows.length));
    let ticks = "";
    for (let v = 0; v <= yMax; v += step) {
        const y = bottom - (v / yMax) * plotH;
        ticks += `<line x1="${left}" y1="${y}" x2="${width - 16}" y2="${y}" stroke="${PALETTE.grid}" stroke-width="1"/>`;
        ticks += textEl(left - 8, y + 4, String(v), { size: 11, fill: PALETTE.white, anchor: "end" });
    }
    let bars = "";
    rows.forEach((row, index) => {
        const x = left + gap + index * (barW + gap);
        const h = (row.value / yMax) * plotH;
        const y = bottom - h;
        const fill = index % 2 ? PALETTE.barAlt : PALETTE.bar;
        bars += `<rect x="${x}" y="${y}" width="${barW}" height="${h}" fill="${fill}" stroke="${PALETTE.ink}" stroke-width="2"/>`;
        bars += textEl(x + barW / 2, bottom + 18, row.label, { size: 12, fill: PALETTE.white });
    });
    const body = `
      <rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="16" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
      ${ticks}
      <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="${PALETTE.white}" stroke-width="3"/>
      <line x1="${left}" y1="${bottom}" x2="${width - 16}" y2="${bottom}" stroke="${PALETTE.white}" stroke-width="3"/>
      ${bars}
    `;
    const described = rows.map((row) => `${row.label} ${row.value}`).join(", ");
    return svgWrap(`0 0 ${width} ${height}`, spec.ariaLabel || `Bar chart with bars for ${described}.`, body);
}

function renderPictograph(spec, rows) {
    const key = Math.max(1, num(spec.key, 1));
    const width = 340;
    const rowH = 36;
    const height = 40 + rows.length * rowH;
    let drawings = "";
    rows.forEach((row, index) => {
        const y = 28 + index * rowH;
        drawings += textEl(16, y + 16, row.label, { size: 13, fill: PALETTE.white, anchor: "start" });
        const icons = Math.round(row.value / key);
        for (let i = 0; i < icons; i += 1) {
            const x = 110 + i * 28;
            drawings += `<circle cx="${x}" cy="${y + 12}" r="10" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="2"/>`;
        }
    });
    drawings += textEl(16, height - 10, `Each picture stands for ${key}`, { size: 12, fill: PALETTE.cyan, anchor: "start" });
    const body = `<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="16" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>${drawings}`;
    const described = rows.map((row) => `${row.label} ${Math.round(row.value / key)} pictures`).join(", ");
    return svgWrap(`0 0 ${width} ${height}`, spec.ariaLabel || `Pictograph. ${described}. Each picture stands for ${key}.`, body);
}

function tallyMarks(count) {
    const n = Math.max(0, Math.round(count));
    let marks = "";
    let x = 0;
    let drawn = 0;
    while (drawn < n) {
        const bundle = Math.min(5, n - drawn);
        for (let i = 0; i < Math.min(4, bundle); i += 1) {
            marks += `<line x1="${x + i * 8}" y1="0" x2="${x + i * 8}" y2="28" stroke="${PALETTE.gold}" stroke-width="3" stroke-linecap="round"/>`;
        }
        if (bundle === 5) {
            marks += `<line x1="${x - 2}" y1="24" x2="${x + 28}" y2="4" stroke="${PALETTE.pink}" stroke-width="3" stroke-linecap="round"/>`;
        }
        x += 40;
        drawn += bundle;
    }
    return { marks, width: Math.max(40, x) };
}

function renderTally(spec, rows) {
    const width = 340;
    const rowH = 44;
    const height = 28 + rows.length * rowH;
    let drawings = "";
    rows.forEach((row, index) => {
        const y = 20 + index * rowH;
        const tally = tallyMarks(row.value);
        drawings += textEl(16, y + 22, row.label, { size: 13, fill: PALETTE.white, anchor: "start" });
        drawings += `<g transform="translate(110 ${y})">${tally.marks}</g>`;
    });
    const body = `<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="16" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>${drawings}`;
    const described = rows.map((row) => `${row.label} tally marks`).join(", ");
    return svgWrap(`0 0 ${width} ${height}`, spec.ariaLabel || `Tally chart showing ${described}.`, body);
}

function renderLineChart(spec, rows) {
    const width = 340;
    const height = 220;
    const left = 42;
    const bottom = 176;
    const top = 28;
    const maxValue = Math.max(1, num(spec.yMax, 0), ...rows.map((row) => row.value));
    const yMax = Math.ceil(maxValue / 2) * 2;
    const plotH = bottom - top;
    const plotW = width - left - 24;
    let ticks = "";
    for (let v = 0; v <= yMax; v += 2) {
        const y = bottom - (v / yMax) * plotH;
        ticks += `<line x1="${left}" y1="${y}" x2="${width - 16}" y2="${y}" stroke="${PALETTE.grid}" stroke-width="1"/>`;
        ticks += textEl(left - 8, y + 4, String(v), { size: 11, fill: PALETTE.white, anchor: "end" });
    }
    const pts = rows.map((row, index) => {
        const x = left + (rows.length === 1 ? plotW / 2 : (index / (rows.length - 1)) * plotW);
        const y = bottom - (row.value / yMax) * plotH;
        return { x, y, row };
    });
    const path = pts.map((pt, index) => `${index === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
    let dots = "";
    pts.forEach((pt) => {
        dots += `<circle cx="${pt.x}" cy="${pt.y}" r="5" fill="${PALETTE.gold}" stroke="${PALETTE.ink}" stroke-width="2"/>`;
        dots += textEl(pt.x, bottom + 18, pt.row.label, { size: 12, fill: PALETTE.white });
    });
    const body = `
      <rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="16" fill="${PALETTE.panel}" stroke="${PALETTE.cyan}" stroke-width="4"/>
      ${ticks}
      <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="${PALETTE.white}" stroke-width="3"/>
      <line x1="${left}" y1="${bottom}" x2="${width - 16}" y2="${bottom}" stroke="${PALETTE.white}" stroke-width="3"/>
      <path d="${path}" fill="none" stroke="${PALETTE.cyan}" stroke-width="3"/>
      ${dots}
    `;
    const described = rows.map((row) => `${row.label} ${row.value}`).join(", ");
    return svgWrap(`0 0 ${width} ${height}`, spec.ariaLabel || `Line graph with points for ${described}.`, body);
}

function renderChart(spec) {
    const rows = chartRows(spec);
    const kind = String(spec.kind || spec.chart || "bar").toLowerCase();
    if (kind === "pictograph" || kind === "pictogram") return renderPictograph(spec, rows);
    if (kind === "tally") return renderTally(spec, rows);
    if (kind === "line") return renderLineChart(spec, rows);
    return renderBarChart(spec, rows);
}

export function visualProblem(spec) {
    if (spec == null) return null;
    if (typeof spec !== "object") return "visual spec must be an object";
    const type = spec.type;
    if (!VISUAL_TYPES.includes(type)) return `unknown visual type ${type}`;
    return null;
}

export function renderQuestionVisual(spec) {
    const problem = visualProblem(spec);
    if (problem) throw new Error(problem);
    if (!spec) return "";
    switch (spec.type) {
        case "clock":
            return renderClock(spec);
        case "coins":
            return renderCoins(spec);
        case "shape":
            return renderShape(spec);
        case "angle":
            return renderAngle(spec);
        case "measure":
        case "perimeter":
        case "area":
            return renderMeasure(spec);
        case "grid":
            return renderGrid(spec);
        case "chart":
            return renderChart(spec);
        default:
            throw new Error(`unknown visual type ${spec.type}`);
    }
}

export function mountQuestionVisual(doc, container, visual) {
    if (!container) return;
    if (!visual) {
        container.hidden = true;
        container.replaceChildren();
        return;
    }
    container.hidden = false;
    container.innerHTML = renderQuestionVisual(visual);
}
