// The grown-up page. The multiplication question matches the starting-year
// gate. It is not a security lock. Printing uses the browser's own print
// dialog, which can save a PDF. Files are built on this device.

import { adultGateAccepts, ADULT_GATE } from "./placement.js";
import { stopSpeech } from "./listen-ui.js";
import { todayIso } from "./mastery.js";
import {
    IMPORT_BYTE_LIMIT,
    applyImport,
    dashboardModel,
    exportDocument,
    exportFilename,
    readDevice,
    resetDevice,
    validateImport,
} from "./family.js";

const FLASH_KEY = "futureminds.family.flash";
const SCREENS = [
    "subject-screen",
    "start-screen",
    "map-screen",
    "missions-screen",
    "mission-screen",
    "placement-screen",
    "placement-result",
    "game-screen",
    "look-screen",
    "rewards-screen",
];

function moveFocus(element) {
    if (!element || typeof element.focus !== "function") return;
    try {
        element.focus({ focusVisible: true });
    } catch {
        element.focus();
    }
    if (element.ownerDocument?.activeElement !== element) element.focus();
}

function el(doc, tag, props = {}, children = []) {
    const node = doc.createElement(tag);
    if (props.className) node.className = props.className;
    if (props.text != null) node.textContent = props.text;
    if (props.attrs) {
        for (const [key, value] of Object.entries(props.attrs)) {
            if (value != null) node.setAttribute(key, String(value));
        }
    }
    for (const child of children) {
        if (child) node.append(child);
    }
    return node;
}

function paragraph(doc, className, text) {
    return el(doc, "p", { className, text });
}

function itemList(doc, tag, className, texts) {
    const list = el(doc, tag, { className });
    for (const text of texts) list.append(el(doc, "li", { text }));
    return list;
}

function sessionChart(doc, sessions) {
    const max = Math.max(1, ...sessions.map((item) => item.count));
    const visual = el(doc, "div", { className: "family-bars", attrs: { "aria-hidden": "true" } });
    for (const item of sessions) {
        const column = el(doc, "div", { className: "family-bar-col" });
        const track = el(doc, "div", { className: "family-bar-track" });
        const fill = el(doc, "div", { className: "family-bar-fill" });
        fill.style.height = `${Math.round((item.count / max) * 100)}%`;
        track.append(fill);
        column.append(track);
        column.append(el(doc, "span", { className: "family-bar-label", text: item.short.split(" ")[0] }));
        visual.append(column);
    }
    return visual;
}

function sessionTable(doc, week) {
    const table = el(doc, "table", { className: "family-table" });
    table.append(el(doc, "caption", { text: `Sessions on this device from ${week.fromLabel} to ${week.toLabel}` }));
    const head = el(doc, "thead");
    const headRow = el(doc, "tr");
    headRow.append(el(doc, "th", { text: "Day", attrs: { scope: "col" } }));
    headRow.append(el(doc, "th", { text: "Sessions", attrs: { scope: "col" } }));
    head.append(headRow);
    const body = el(doc, "tbody");
    for (const item of week.sessions) {
        const row = el(doc, "tr");
        row.append(el(doc, "th", { text: item.label, attrs: { scope: "row" } }));
        row.append(el(doc, "td", { text: String(item.count) }));
        body.append(row);
    }
    table.append(head, body);
    return table;
}

function strandChart(doc, strands) {
    const visual = el(doc, "div", { className: "family-stacks", attrs: { "aria-hidden": "true" } });
    const parts = [
        ["mastered", "is-mastered"],
        ["learning", "is-learning"],
        ["due", "is-due"],
        ["waiting", "is-waiting"],
    ];
    for (const subject of strands) {
        for (const strand of subject.strands) {
            const row = el(doc, "div", { className: "family-stack" });
            const bar = el(doc, "div", { className: "family-stack-bar" });
            for (const [key, className] of parts) {
                const count = strand.totals[key];
                if (!count) continue;
                const segment = el(doc, "span", { className: `family-seg ${className}` });
                segment.style.flexGrow = String(count);
                bar.append(segment);
            }
            row.append(bar);
            visual.append(row);
        }
    }
    return visual;
}

function strandTable(doc, strands) {
    const table = el(doc, "table", { className: "family-table" });
    table.append(el(doc, "caption", { text: "Skills by strand and year" }));
    const head = el(doc, "thead");
    const headRow = el(doc, "tr");
    for (const label of ["Path", "Strand", "Year", "Mastered", "Learning", "Review due", "Not open yet"]) {
        headRow.append(el(doc, "th", { text: label, attrs: { scope: "col" } }));
    }
    head.append(headRow);
    const body = el(doc, "tbody");
    for (const subject of strands) {
        for (const strand of subject.strands) {
            for (const row of strand.rows) {
                const tr = el(doc, "tr");
                tr.append(el(doc, "td", { text: subject.label }));
                tr.append(el(doc, "th", { text: strand.label, attrs: { scope: "row" } }));
                tr.append(el(doc, "td", { text: `Year ${row.year}` }));
                tr.append(el(doc, "td", { text: String(row.mastered) }));
                tr.append(el(doc, "td", { text: String(row.learning) }));
                tr.append(el(doc, "td", { text: String(row.due) }));
                tr.append(el(doc, "td", { text: String(row.waiting) }));
                body.append(tr);
            }
        }
    }
    table.append(head, body);
    return table;
}

function legend(doc) {
    const list = el(doc, "ul", { className: "family-legend" });
    const items = [
        ["is-mastered", "Mastered means careful practice made it stick."],
        ["is-learning", "Learning means the skill is open."],
        ["is-due", "Review due means it is time to practise again."],
        ["is-waiting", "Not open yet means an earlier skill comes first."],
    ];
    for (const [swatch, text] of items) {
        const item = el(doc, "li");
        item.append(el(doc, "span", { className: `family-swatch ${swatch}`, attrs: { "aria-hidden": "true" } }));
        item.append(doc.createTextNode(text));
        list.append(item);
    }
    return list;
}

function renderWeek(doc, week) {
    const card = el(doc, "section", {
        className: "family-sheet",
        attrs: { id: "family-weekly", "aria-labelledby": "family-week-title" },
    });
    card.append(el(doc, "h1", {
        className: "family-print-title",
        text: "Future Minds, last 7 days",
        attrs: { id: "family-print-title" },
    }));
    card.append(el(doc, "h2", { text: "Last 7 days", attrs: { id: "family-week-title" } }));
    card.append(paragraph(doc, "family-range", `${week.fromLabel} to ${week.toLabel}`));
    card.append(paragraph(doc, "family-copy", week.paragraph));
    card.append(paragraph(doc, "family-copy", "The bars show sessions per day. The table has the same numbers, so the picture is not the only way to read them."));
    card.append(sessionChart(doc, week.sessions));
    const wrap = el(doc, "div", {
        className: "family-table-wrap",
        attrs: { tabindex: "0", role: "region", "aria-label": "Sessions for the last 7 days" },
    });
    wrap.append(sessionTable(doc, week));
    card.append(wrap);
    if (week.newlyMastered.length) {
        card.append(el(doc, "h3", { text: "Stuck this week" }));
        card.append(itemList(doc, "ul", "family-list", week.newlyMastered));
    }
    if (week.reviewed.length) {
        card.append(el(doc, "h3", { text: "Came back for review" }));
        card.append(itemList(doc, "ul", "family-list", week.reviewed));
    }
    if (week.missions.length) {
        card.append(el(doc, "h3", { text: "Missions finished" }));
        card.append(itemList(doc, "ul", "family-list", week.missions.map((item) => item.title)));
    }
    card.append(paragraph(doc, "family-footnote", "Saved on this device. Not a grade, and not a comparison with anyone else."));
    return card;
}

function renderDashboard(doc, model) {
    const root = doc.getElementById("family-body");
    if (!root) return;
    root.replaceChildren();

    const well = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-going", "aria-labelledby": "family-going-title" } });
    well.append(el(doc, "h2", { text: "What's going well", attrs: { id: "family-going-title" } }));
    well.append(itemList(doc, "ul", "family-list", model.goingWell));
    root.append(well);

    const next = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-next", "aria-labelledby": "family-next-title" } });
    next.append(el(doc, "h2", { text: "Practise next", attrs: { id: "family-next-title" } }));
    if (model.practice.length === 0) {
        next.append(paragraph(doc, "family-copy", "Nothing is waiting. Skills that have stuck can rest until a review comes due. That rest is part of how memory works."));
    } else {
        next.append(paragraph(doc, "family-copy", "These are the next three. Reviews that are due come first, then skills where a hint has done a lot of the work."));
        const list = el(doc, "ol", { className: "family-list" });
        for (const item of model.practice) {
            const row = el(doc, "li", { text: item.line, attrs: { "data-skill": item.skillId, "data-reason": item.reason } });
            list.append(row);
        }
        next.append(list);
    }
    root.append(next);

    const talk = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-starters", "aria-labelledby": "family-starters-title" } });
    talk.append(el(doc, "h2", { text: "Conversations at home", attrs: { id: "family-starters-title" } }));
    talk.append(paragraph(doc, "family-copy", model.starterIntro));
    const starterList = el(doc, "ol", { className: "family-list" });
    for (const starter of model.starters) {
        starterList.append(el(doc, "li", { text: starter.line, attrs: { "data-virtue": starter.virtue } }));
    }
    talk.append(starterList);
    root.append(talk);

    root.append(renderWeek(doc, model.week));

    const place = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-placement", "aria-labelledby": "family-placement-title" } });
    place.append(el(doc, "h2", { text: "Starting point", attrs: { id: "family-placement-title" } }));
    if (model.placement.lines.length === 0) place.append(paragraph(doc, "family-copy", model.placement.empty));
    else place.append(itemList(doc, "ul", "family-list", model.placement.lines.map((item) => item.line)));
    root.append(place);

    const strands = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-strands", "aria-labelledby": "family-strands-title" } });
    strands.append(el(doc, "h2", { text: "Skills by strand and year", attrs: { id: "family-strands-title" } }));
    strands.append(paragraph(doc, "family-copy", "Each bar is one strand. Gold is mastered, teal is learning, pink is review due, and grey is not open yet. The table has every count, split by year."));
    strands.append(legend(doc));
    strands.append(strandChart(doc, model.strands));
    const strandWrap = el(doc, "div", {
        className: "family-table-wrap",
        attrs: { tabindex: "0", role: "region", "aria-label": "Skills by strand and year" },
    });
    strandWrap.append(strandTable(doc, model.strands));
    strands.append(strandWrap);
    root.append(strands);

    const reviews = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-reviews", "aria-labelledby": "family-reviews-title" } });
    reviews.append(el(doc, "h2", { text: "Spaced reviews", attrs: { id: "family-reviews-title" } }));
    reviews.append(paragraph(doc, "family-copy", model.reviews.note));
    if (model.reviews.due.length === 0) {
        reviews.append(paragraph(doc, "family-copy", "No review is due today."));
    } else {
        reviews.append(el(doc, "h3", { text: "Ready to practise again" }));
        reviews.append(reviewTable(doc, model.reviews.due, "Reviews that are due"));
    }
    if (model.reviews.later.length) {
        reviews.append(el(doc, "h3", { text: "Coming back later" }));
        reviews.append(reviewTable(doc, model.reviews.later, "Reviews scheduled later"));
        if (model.reviews.laterHidden > 0) {
            const more = model.reviews.laterHidden === 1 ? "1 more review is scheduled after these." : `${model.reviews.laterHidden} more reviews are scheduled after these.`;
            reviews.append(paragraph(doc, "family-copy", more));
        }
    }
    root.append(reviews);

    const hints = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-hints", "aria-labelledby": "family-hints-title" } });
    hints.append(el(doc, "h2", { text: "Where hints help", attrs: { id: "family-hints-title" } }));
    hints.append(paragraph(doc, "family-copy", model.hints.note));
    if (model.hints.heavy.length === 0) {
        hints.append(paragraph(doc, "family-copy", model.hints.nudges > 0
            ? `${model.hints.nudges} ${model.hints.nudges === 1 ? "skill has" : "skills have"} used a nudge. None have leaned on a deeper hint yet.`
            : "No hint has been used on this device yet."));
    } else {
        const list = el(doc, "ul", { className: "family-list" });
        for (const item of model.hints.heavy) {
            list.append(el(doc, "li", {
                text: `${item.name} (${item.path}, Year ${item.year}) has leaned on ${item.rung}, ${item.hintCount} ${item.hintCount === 1 ? "time" : "times"}.`,
                attrs: { "data-skill": item.skillId },
            }));
        }
        hints.append(list);
        if (model.hints.nudges > 0) {
            hints.append(paragraph(doc, "family-copy", `${model.hints.nudges} other ${model.hints.nudges === 1 ? "skill has" : "skills have"} used a nudge.`));
        }
    }
    root.append(hints);

    const missionCard = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-missions", "aria-labelledby": "family-missions-title" } });
    missionCard.append(el(doc, "h2", { text: "Leader missions", attrs: { id: "family-missions-title" } }));
    missionCard.append(paragraph(doc, "family-copy", model.missions.note));
    if (model.missions.done.length === 0) {
        missionCard.append(paragraph(doc, "family-copy", model.missions.empty));
    } else {
        const list = el(doc, "ul", { className: "family-list" });
        for (const item of model.missions.done) {
            const choice = item.choices.length
                ? `They chose ${item.choices.map((text) => `“${text}”`).join(", ")}.`
                : "The choice from that visit was not stored.";
            list.append(el(doc, "li", {
                text: `${item.title} with ${item.mentor}, for ${item.virtue}, on ${item.onLabel}. ${choice} There is no single right answer.`,
                attrs: { "data-mission": item.id },
            }));
        }
        missionCard.append(list);
    }
    root.append(missionCard);

    const grown = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-rewards", "aria-labelledby": "family-rewards-title" } });
    grown.append(el(doc, "h2", { text: "What has grown", attrs: { id: "family-rewards-title" } }));
    grown.append(paragraph(doc, "family-copy", model.rewards.line));
    if (model.lookSaved) {
        grown.append(paragraph(doc, "family-copy", "A look is saved on this device. It stays here with the rest of the practice."));
    }
    root.append(grown);

    const curriculum = el(doc, "section", { className: "family-block family-card", attrs: { id: "family-curriculum", "aria-labelledby": "family-curriculum-title" } });
    curriculum.append(el(doc, "h2", { text: "Curriculum notes", attrs: { id: "family-curriculum-title" } }));
    curriculum.append(paragraph(doc, "family-copy", "These notes name the school standards behind each skill. They are for grown-ups. Children see the skill name, the year, and a short friendly line."));
    const notes = el(doc, "details", { className: "family-curriculum" });
    notes.append(el(doc, "summary", { text: "Show the notes for each skill" }));
    const noteList = el(doc, "ul", { className: "family-list" });
    for (const item of model.curriculum || []) {
        noteList.append(el(doc, "li", {
            text: `${item.name} (${item.path}, Year ${item.year}). ${item.note}`,
            attrs: { "data-skill": item.id },
        }));
    }
    notes.append(noteList);
    curriculum.append(notes);
    root.append(curriculum);
}

function reviewTable(doc, rows, caption) {
    const wrap = el(doc, "div", {
        className: "family-table-wrap",
        attrs: { tabindex: "0", role: "region", "aria-label": caption },
    });
    const table = el(doc, "table", { className: "family-table" });
    table.append(el(doc, "caption", { text: caption }));
    const head = el(doc, "thead");
    const headRow = el(doc, "tr");
    for (const label of ["Skill", "Path", "Year", "Next review", "Gap in days"]) {
        headRow.append(el(doc, "th", { text: label, attrs: { scope: "col" } }));
    }
    head.append(headRow);
    const body = el(doc, "tbody");
    for (const row of rows) {
        const tr = el(doc, "tr");
        tr.append(el(doc, "th", { text: row.name, attrs: { scope: "row" } }));
        tr.append(el(doc, "td", { text: row.path }));
        tr.append(el(doc, "td", { text: `Year ${row.year}` }));
        tr.append(el(doc, "td", { text: row.dueLabel }));
        tr.append(el(doc, "td", { text: String(row.intervalDays) }));
        body.append(tr);
    }
    table.append(head, body);
    wrap.append(table);
    return wrap;
}

function focusableIn(container) {
    return [...container.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((element) => {
        if (element.disabled) return false;
        if (element.closest(".hidden")) return false;
        return true;
    });
}

function trap(event, container, onEscape) {
    if (event.key === "Escape") {
        event.preventDefault();
        onEscape();
        return;
    }
    if (event.key !== "Tab") return;
    const items = focusableIn(container);
    if (items.length === 0) {
        event.preventDefault();
        return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = container.ownerDocument.activeElement;
    if (event.shiftKey && (active === first || !container.contains(active))) {
        event.preventDefault();
        moveFocus(last);
    } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault();
        moveFocus(first);
    }
}

function readFlash(view) {
    try {
        const text = view?.sessionStorage?.getItem(FLASH_KEY) || "";
        if (text) view.sessionStorage.removeItem(FLASH_KEY);
        return text;
    } catch {
        return "";
    }
}

function writeFlash(view, text) {
    try {
        view?.sessionStorage?.setItem(FLASH_KEY, text);
    } catch {
        // A refresh without the note is still a completed save.
    }
}

function download(doc, data, filename) {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = doc.createElement("a");
    link.href = url;
    link.download = filename;
    link.hidden = true;
    doc.body.append(link);
    link.click();
    link.remove();
    const view = doc.defaultView;
    if (view) view.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountFamily(doc, { storage }) {
    const link = doc.getElementById("link-family");
    const screen = doc.getElementById("family-screen");
    const overlay = doc.getElementById("family-overlay");
    const form = doc.getElementById("family-form");
    const answer = doc.getElementById("family-answer");
    const feedback = doc.getElementById("family-gate-feedback");
    const gateLead = doc.getElementById("family-gate-lead");
    const title = doc.getElementById("family-title");
    const status = doc.getElementById("family-status");
    const resetDialog = doc.getElementById("family-reset");
    const pageRoot = doc.getElementById("page");
    const flash = doc.getElementById("family-flash");
    if (!link || !screen || !overlay || !form || !answer) return;

    if (gateLead) gateLead.textContent = `What is ${ADULT_GATE.left} × ${ADULT_GATE.right}?`;

    const note = readFlash(doc.defaultView);
    if (flash) {
        flash.textContent = note;
        flash.classList.toggle("hidden", !note);
    }

    let pending = null;
    const combine = doc.getElementById("btn-family-import");
    const fileInput = doc.getElementById("family-import");

    function setStatus(text) {
        if (status) status.textContent = text;
    }

    function hideOthers() {
        stopSpeech(doc);
        for (const id of SCREENS) doc.getElementById(id)?.classList.add("hidden");
        doc.body.classList.remove("map-open", "missions-open", "mission-open", "studio-open");
    }

    function showDashboard() {
        overlay.classList.add("hidden");
        doc.body.classList.remove("modal-open");
        pageRoot?.removeAttribute("inert");
        hideOthers();
        screen.classList.remove("hidden");
        doc.body.classList.add("family-open");
        renderDashboard(doc, dashboardModel(readDevice(storage), todayIso()));
        // The home link sits low on the page, so the window may be scrolled.
        // Put the report at the top, then move focus after the gate has closed.
        const view = doc.defaultView;
        const focusTitle = () => {
            if (view) view.scrollTo(0, 0);
            moveFocus(title);
        };
        focusTitle();
        // A short viewport keeps the scrolled home page for a moment after the
        // gate closes, and that layout pass drops focus. Put it back once.
        if (view?.setTimeout) view.setTimeout(focusTitle, 100);
    }

    function closeDashboard() {
        screen.classList.add("hidden");
        doc.body.classList.remove("family-open");
        doc.getElementById("subject-screen")?.classList.remove("hidden");
        const home = doc.getElementById("home-title");
        const view = doc.defaultView;
        if (view?.requestAnimationFrame) view.requestAnimationFrame(() => moveFocus(home));
        else moveFocus(home);
    }

    function openGate() {
        answer.value = "";
        if (feedback) feedback.textContent = "";
        answer.removeAttribute("aria-invalid");
        overlay.classList.remove("hidden");
        doc.body.classList.add("modal-open");
        pageRoot?.setAttribute("inert", "");
        moveFocus(answer);
    }

    function closeGate() {
        overlay.classList.add("hidden");
        doc.body.classList.remove("modal-open");
        pageRoot?.removeAttribute("inert");
        moveFocus(link);
    }

    function openReset() {
        resetDialog?.classList.remove("hidden");
        doc.body.classList.add("modal-open");
        pageRoot?.setAttribute("inert", "");
        moveFocus(doc.getElementById("btn-family-reset-cancel"));
    }

    function closeReset() {
        resetDialog?.classList.add("hidden");
        doc.body.classList.remove("modal-open");
        pageRoot?.removeAttribute("inert");
        moveFocus(doc.getElementById("btn-family-reset"));
    }

    link.addEventListener("click", (event) => {
        event.preventDefault();
        openGate();
    });
    doc.getElementById("btn-family-cancel")?.addEventListener("click", () => closeGate());
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (adultGateAccepts(answer.value)) {
            answer.removeAttribute("aria-invalid");
            if (feedback) feedback.textContent = "";
            showDashboard();
            return;
        }
        answer.setAttribute("aria-invalid", "true");
        if (feedback) feedback.textContent = "That does not open the grown-up page.";
        moveFocus(answer);
    });

    doc.getElementById("btn-family-back")?.addEventListener("click", () => closeDashboard());
    doc.getElementById("btn-family-print")?.addEventListener("click", () => {
        doc.defaultView?.print();
    });
    doc.getElementById("btn-family-export")?.addEventListener("click", () => {
        const today = todayIso();
        download(doc, exportDocument(storage, today), exportFilename(today));
        setStatus("A copy was saved as a file on this device. It was not uploaded.");
    });

    fileInput?.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files[0];
        pending = null;
        if (combine) combine.disabled = true;
        if (!file) return;
        if (file.size > IMPORT_BYTE_LIMIT) {
            setStatus("That file is too large to read here. Nothing was changed.");
            fileInput.value = "";
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            let payload = null;
            try {
                payload = JSON.parse(String(reader.result || ""));
            } catch {
                payload = null;
            }
            const check = payload ? validateImport(payload) : { ok: false, message: "That file is not a Future Minds save. Nothing was changed." };
            if (!check.ok) {
                setStatus(check.message);
                fileInput.value = "";
                return;
            }
            pending = payload;
            if (combine) combine.disabled = false;
            setStatus(`${file.name} is ready. Combining keeps mastery already on this device. Choose Combine with this device when you want to save it here.`);
        };
        reader.onerror = () => {
            setStatus("That file could not be read. Nothing was changed.");
            fileInput.value = "";
        };
        reader.readAsText(file);
    });

    combine?.addEventListener("click", () => {
        if (!pending) return;
        const result = applyImport(storage, pending);
        if (!result.ok) {
            setStatus(result.message);
            return;
        }
        writeFlash(doc.defaultView, result.message);
        doc.defaultView?.location.reload();
    });

    doc.getElementById("btn-family-reset")?.addEventListener("click", () => openReset());
    doc.getElementById("btn-family-reset-cancel")?.addEventListener("click", () => closeReset());
    doc.getElementById("btn-family-reset-confirm")?.addEventListener("click", () => {
        resetDevice(storage);
        writeFlash(doc.defaultView, "Practice on this device was erased. Nothing was sent anywhere.");
        doc.defaultView?.location.reload();
    });

    doc.addEventListener("keydown", (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (resetDialog && !resetDialog.classList.contains("hidden")) {
            trap(event, resetDialog, closeReset);
            return;
        }
        if (!overlay.classList.contains("hidden")) {
            trap(event, overlay, closeGate);
            return;
        }
        if (event.key === "Escape" && screen && !screen.classList.contains("hidden")) {
            event.preventDefault();
            closeDashboard();
        }
    });
}

export function hideFamilyScreen(doc) {
    doc.getElementById("family-screen")?.classList.add("hidden");
    doc.body.classList.remove("family-open");
}
