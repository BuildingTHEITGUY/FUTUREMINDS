// Illustrated adventure map. Places are original SVG and CSS, grouped from
// the skill graph. Arrow keys move between places. The skill list is the
// written alternative. Choosing a skill here is never blocked.

import { avatarSvg } from "./avatar.js";
import { skillStatus, statusLabel } from "./mastery.js";
import {
    REGION_STATE_LABEL,
    buildRegions,
    gridFrame,
    homeRegion,
    isRecommended,
    neighborRegion,
    pathLine,
    regionPaths,
    regionState,
    strandsFor,
} from "./regions.js";
import { paintStrandIcon } from "./listen-ui.js";
import { skillById } from "./skills.js";

const SHORT_STRAND = {
    number: "Number",
    calculate: "Calculate",
    fractions: "Fractions",
    ratio: "Ratio",
    algebra: "Algebra",
    geometry: "Geometry",
    measure: "Measure",
    money: "Money",
    data: "Data",
    word: "Word",
    sentence: "Sentence",
    punctuation: "Punctuation",
    text: "Text",
};

const REGIONS = buildRegions();
const PATHS = regionPaths(REGIONS);

function el(doc, tag, className) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    return node;
}

function svgEl(doc, tag) {
    return doc.createElementNS("http://www.w3.org/2000/svg", tag);
}

function bandFor(year) {
    if (year <= 2) return "shore";
    if (year <= 5) return "woods";
    return "peaks";
}

function drawSky(doc, svg, frame) {
    const defs = svgEl(doc, "defs");
    const sky = svgEl(doc, "linearGradient");
    sky.id = "world-sky";
    sky.setAttribute("x1", "0");
    sky.setAttribute("y1", "0");
    sky.setAttribute("x2", "0");
    sky.setAttribute("y2", "1");
    for (const [offset, color] of [["0%", "#3a2d86"], ["55%", "#245c78"], ["100%", "#1a6b8a"]]) {
        const stop = svgEl(doc, "stop");
        stop.setAttribute("offset", offset);
        stop.setAttribute("stop-color", color);
        sky.append(stop);
    }
    defs.append(sky);
    svg.append(defs);
    const backdrop = svgEl(doc, "rect");
    backdrop.setAttribute("width", String(frame.cols));
    backdrop.setAttribute("height", String(frame.rows));
    backdrop.setAttribute("fill", "url(#world-sky)");
    svg.append(backdrop);
    const sun = svgEl(doc, "circle");
    sun.setAttribute("cx", String(frame.cols - 0.55));
    sun.setAttribute("cy", "0.55");
    sun.setAttribute("r", "0.28");
    sun.setAttribute("fill", "#ffe14a");
    svg.append(sun);
    const sea = svgEl(doc, "rect");
    sea.setAttribute("x", "0");
    sea.setAttribute("y", String(frame.rows - 1.15));
    sea.setAttribute("width", String(frame.cols));
    sea.setAttribute("height", "1.15");
    sea.setAttribute("fill", "#1a6b8a");
    sea.setAttribute("opacity", "0.85");
    svg.append(sea);
}

function drawPaths(doc, svg, subject) {
    for (const path of PATHS) {
        const line = pathLine(path, REGIONS);
        if (!line || line.subject !== subject) continue;
        const road = svgEl(doc, "line");
        road.setAttribute("x1", line.x1.toFixed(2));
        road.setAttribute("y1", line.y1.toFixed(2));
        road.setAttribute("x2", line.x2.toFixed(2));
        road.setAttribute("y2", line.y2.toFixed(2));
        road.setAttribute("stroke", "#ffe14a");
        road.setAttribute("stroke-width", "0.08");
        road.setAttribute("stroke-linecap", "round");
        road.dataset.from = line.from;
        road.dataset.to = line.to;
        svg.append(road);
    }
}

function drawDecor(doc, svg, frame, decorations) {
    const on = new Set(decorations);
    if (on.has("map-sprouts")) {
        for (const x of [1.3, 2.4, 3.6]) {
            const sprout = svgEl(doc, "path");
            sprout.setAttribute("d", `M${x} ${frame.rows - 0.35} c0.12-0.25 0.05-0.45 0-0.55 c-0.08 0.12-0.16 0.28 0 0.55z`);
            sprout.setAttribute("fill", "#5dff4a");
            sprout.dataset.decor = "map-sprouts";
            svg.append(sprout);
        }
    }
    if (on.has("map-stones")) {
        for (const x of [1.6, 2.2, 2.8]) {
            const stone = svgEl(doc, "ellipse");
            stone.setAttribute("cx", String(x));
            stone.setAttribute("cy", String(frame.rows / 2));
            stone.setAttribute("rx", "0.08");
            stone.setAttribute("ry", "0.05");
            stone.setAttribute("fill", "#f4f1ff");
            stone.dataset.decor = "map-stones";
            svg.append(stone);
        }
    }
    if (on.has("map-bridge")) {
        const bridge = svgEl(doc, "path");
        const y = frame.rows - 2.2;
        bridge.setAttribute("d", `M1.2 ${y} q1.2-0.45 2.4 0`);
        bridge.setAttribute("fill", "none");
        bridge.setAttribute("stroke", "#e6b325");
        bridge.setAttribute("stroke-width", "0.1");
        bridge.dataset.decor = "map-bridge";
        svg.append(bridge);
    }
    if (on.has("map-camp")) {
        const tent = svgEl(doc, "path");
        tent.setAttribute("d", "M2.2 1.15 l0.35 0.55 h-0.7 z");
        tent.setAttribute("fill", "#ffe14a");
        tent.dataset.decor = "map-camp";
        svg.append(tent);
    }
    if (on.has("map-birds")) {
        const birds = svgEl(doc, "path");
        birds.setAttribute("d", "M0.8 1.4 q0.15-0.15 0.3 0 q0.15-0.15 0.3 0 M1.5 1.15 q0.12-0.12 0.24 0 q0.12-0.12 0.24 0");
        birds.setAttribute("fill", "none");
        birds.setAttribute("stroke", "#f4f1ff");
        birds.setAttribute("stroke-width", "0.04");
        birds.dataset.decor = "map-birds";
        svg.append(birds);
    }
    if (on.has("map-boat")) {
        const boat = svgEl(doc, "path");
        const y = frame.rows - 0.45;
        boat.setAttribute("d", `M${frame.cols - 1.8} ${y} h0.7 l-0.12 0.18 h-0.46 z`);
        boat.setAttribute("fill", "#ffe14a");
        boat.dataset.decor = "map-boat";
        svg.append(boat);
    }
    if (on.has("map-lanterns")) {
        for (const x of [1.15, frame.cols - 1.2]) {
            const lantern = svgEl(doc, "circle");
            lantern.setAttribute("cx", String(x));
            lantern.setAttribute("cy", "2.2");
            lantern.setAttribute("r", "0.08");
            lantern.setAttribute("fill", "#ffe14a");
            lantern.dataset.decor = "map-lanterns";
            svg.append(lantern);
        }
    }
    let flag = 0;
    for (const id of on) {
        if (!id.startsWith("banner-")) continue;
        const banner = svgEl(doc, "path");
        const y = 1.6 + flag * 0.28;
        banner.setAttribute("d", `M0.25 ${y} v0.22 h0.28 v-0.14 z`);
        banner.setAttribute("fill", flag % 2 === 0 ? "#ff8fab" : "#9af7ff");
        banner.dataset.decor = id;
        svg.append(banner);
        flag += 1;
    }
}

function paintMap(doc, ctx) {
    const host = doc.getElementById("world-map");
    if (!host) return;
    host.replaceChildren();
    const frame = gridFrame(ctx.subject);
    const stage = el(doc, "div", "world-stage");
    stage.style.setProperty("--span", String(frame.cols));
    const sky = svgEl(doc, "svg");
    sky.setAttribute("class", "world-sky");
    sky.setAttribute("viewBox", `0 0 ${frame.cols} ${frame.rows}`);
    sky.setAttribute("preserveAspectRatio", "none");
    sky.setAttribute("aria-hidden", "true");
    sky.setAttribute("focusable", "false");
    drawSky(doc, sky, frame);
    drawPaths(doc, sky, ctx.subject);
    drawDecor(doc, sky, frame, ctx.decorations || []);
    stage.append(sky);

    const title = el(doc, "h2", "world-title");
    title.id = "world-title";
    title.tabIndex = -1;
    title.textContent = ctx.subject === "literacy" ? "Grammar Coast" : "Number Wilds";
    host.append(title);

    const grid = el(doc, "div", "world-grid");
    const corner = el(doc, "div", "year-head");
    corner.textContent = "Year";
    corner.style.gridColumn = "1";
    corner.style.gridRow = "1";
    grid.append(corner);
    const strandList = strandsFor(ctx.subject);
    for (let index = 0; index < strandList.length; index += 1) {
        const head = el(doc, "div", "strand-head");
        head.textContent = SHORT_STRAND[strandList[index].id] || strandList[index].label;
        paintStrandIcon(doc, head, strandList[index].id);
        head.style.gridColumn = String(index + 2);
        head.style.gridRow = "1";
        grid.append(head);
    }

    const mine = REGIONS.filter((region) => region.subject === ctx.subject);
    const home = homeRegion(mine, ctx.subject, ctx.progress, ctx.today, ctx.recommendedIds);
    for (let year = 1; year <= 8; year += 1) {
        const row = 10 - year;
        const yearHead = el(doc, "div", "year-head");
        yearHead.textContent = `Year ${year}`;
        yearHead.style.gridColumn = "1";
        yearHead.style.gridRow = String(row);
        grid.append(yearHead);
        for (let index = 0; index < strandList.length; index += 1) {
            const strand = strandList[index];
            const region = mine.find((item) => item.year === year && item.strand === strand.id);
            const cell = el(doc, "div", region ? "world-cell" : "world-cell is-empty");
            cell.style.gridColumn = String(index + 2);
            cell.style.gridRow = String(row);
            cell.dataset.band = bandFor(year);
            if (!region) {
                cell.setAttribute("aria-hidden", "true");
                grid.append(cell);
                continue;
            }
            const state = regionState(region, ctx.progress, ctx.today);
            const recommended = isRecommended(region, ctx.recommendedIds);
            const button = el(doc, "button", "region-pin");
            button.type = "button";
            button.dataset.region = region.id;
            button.dataset.state = state;
            if (recommended) {
                button.dataset.recommended = "true";
                button.classList.add("is-recommended");
            }
            const strandName = el(doc, "span", "sr-only");
            strandName.textContent = `${region.name}.`;
            const visibleYear = el(doc, "span", "region-year");
            visibleYear.textContent = `Y${year}`;
            const stateText = el(doc, "span", "region-state");
            stateText.textContent = REGION_STATE_LABEL[state];
            button.append(strandName, visibleYear, stateText);
            if (recommended) {
                const next = el(doc, "span", "region-next");
                next.textContent = "A good next step";
                button.append(next);
            }
            if (home && home.id === region.id) {
                const here = el(doc, "span", "sr-only");
                here.textContent = " Your look stands here.";
                button.append(here);
                const token = el(doc, "span", "you-on-map");
                token.setAttribute("aria-hidden", "true");
                token.innerHTML = avatarSvg(ctx.avatar, `you-map-${region.id}`);
                cell.append(token);
            }
            button.addEventListener("click", () => openRegion(doc, ctx, region.id));
            cell.append(button);
            grid.append(cell);
        }
    }
    stage.append(grid);
    host.append(stage);
    const help = doc.getElementById("world-help");
    if (help) {
        help.textContent = ctx.subject === "literacy"
            ? "Grammar Coast. Arrow keys move. Enter opens a place."
            : "Number Wilds. Arrow keys move. Enter opens a place.";
    }
}

function openRegion(doc, ctx, regionId) {
    const region = REGIONS.find((item) => item.id === regionId);
    const panel = doc.getElementById("region-panel");
    if (!region || !panel) return;
    const state = regionState(region, ctx.progress, ctx.today);
    const title = doc.getElementById("region-panel-title");
    const lead = doc.getElementById("region-panel-lead");
    const list = doc.getElementById("region-skills");
    title.textContent = region.name;
    const recommended = isRecommended(region, ctx.recommendedIds);
    lead.textContent = `${REGION_STATE_LABEL[state]}. ${region.skillIds.length === 1 ? "1 skill lives here." : `${region.skillIds.length} skills live here.`} You can choose any of them.${recommended ? " A good next step is in this place." : ""}`;
    list.replaceChildren();
    for (const id of region.skillIds) {
        const skill = skillById(id);
        const status = skillStatus(skill, ctx.progress, ctx.today);
        const item = el(doc, "li");
        const button = el(doc, "button", "skill-button");
        button.type = "button";
        button.dataset.skill = skill.id;
        button.dataset.status = status;
        button.dataset.gate = "open";
        if (isRecommended({ skillIds: [skill.id] }, ctx.recommendedIds)) {
            button.dataset.recommended = "true";
            button.classList.add("is-recommended");
        }
        const name = el(doc, "span", "skill-name");
        name.textContent = skill.name;
        const stateText = el(doc, "span", "skill-status");
        stateText.textContent = statusLabel(status);
        button.append(name, stateText);
        if (button.dataset.recommended === "true") {
            const next = el(doc, "span", "skill-next");
            next.textContent = "A good next step";
            button.append(next);
        }
        if (status === "locked") {
            const note = el(doc, "span", "skill-need");
            note.textContent = "Earlier skills come first. You can still choose this.";
            button.append(note);
        }
        button.addEventListener("click", () => ctx.onChoose(skill));
        item.append(button);
        list.append(item);
    }
    panel.classList.remove("hidden");
    panel.dataset.region = region.id;
    title.focus();
}

function closeRegion(doc) {
    const panel = doc.getElementById("region-panel");
    if (!panel || panel.classList.contains("hidden")) return null;
    const id = panel.dataset.region || "";
    panel.classList.add("hidden");
    panel.removeAttribute("data-region");
    const opener = id ? doc.querySelector(`.region-pin[data-region="${id}"]`) : null;
    if (opener) opener.focus();
    return id;
}

export function mountWorld(doc, { onView }) {
    let ctx = null;
    const map = doc.getElementById("world-map");
    const worldButton = doc.getElementById("view-world");
    const listButton = doc.getElementById("view-list");
    const closeButton = doc.getElementById("region-panel-close");

    function paint(next) {
        ctx = next;
        const worldWrap = doc.getElementById("world-wrap");
        const listWrap = doc.getElementById("map-list-wrap");
        const showingWorld = next.view === "world";
        if (worldWrap) worldWrap.classList.toggle("hidden", !showingWorld);
        if (listWrap) listWrap.classList.toggle("hidden", showingWorld);
        if (worldButton) worldButton.setAttribute("aria-pressed", showingWorld ? "true" : "false");
        if (listButton) listButton.setAttribute("aria-pressed", showingWorld ? "false" : "true");
        if (!showingWorld) {
            const panel = doc.getElementById("region-panel");
            if (panel) panel.classList.add("hidden");
            return;
        }
        paintMap(doc, next);
        const panel = doc.getElementById("region-panel");
        if (panel && !panel.classList.contains("hidden") && panel.dataset.region) {
            openRegion(doc, next, panel.dataset.region);
        }
    }

    worldButton?.addEventListener("click", () => onView("world"));
    listButton?.addEventListener("click", () => onView("list"));
    closeButton?.addEventListener("click", () => closeRegion(doc));

    map?.addEventListener("keydown", (event) => {
        if (!ctx || ctx.view !== "world") return;
        if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
        const current = doc.activeElement?.closest?.("[data-region]");
        if (!current || !map.contains(current)) return;
        const nextId = neighborRegion(REGIONS, current.dataset.region, event.key);
        if (!nextId) return;
        const next = map.querySelector(`[data-region="${nextId}"]`);
        if (!next) return;
        event.preventDefault();
        next.focus();
    });

    doc.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const panel = doc.getElementById("region-panel");
        if (!panel || panel.classList.contains("hidden")) return;
        if (!panel.contains(doc.activeElement) && doc.activeElement !== panel) return;
        event.preventDefault();
        closeRegion(doc);
    });

    return { paint, closeRegion: () => closeRegion(doc) };
}
