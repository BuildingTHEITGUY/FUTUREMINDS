// What you've grown. Earned things stay. The rest is described as progress,
// with no countdown and nothing to buy.

import { REWARDS, growingLine, isEarned } from "./rewards.js";

function evidenceFrom(rewards, derived) {
    return {
        mastered: derived.mastered,
        reviews: Math.max(rewards.activity?.reviews || 0, derived.reviews),
        examples: Math.max(rewards.activity?.examples || 0, derived.examples),
        keptTrying: Math.max(rewards.activity?.keptTrying || 0, derived.keptTrying),
        badges: derived.badges,
    };
}

export function renderRewards(doc, { rewards, derived, onDecor }) {
    const earnedList = doc.getElementById("reward-earned");
    const growingList = doc.getElementById("reward-growing");
    const decorList = doc.getElementById("reward-decor");
    if (!earnedList || !growingList || !decorList) return;
    const evidence = evidenceFrom(rewards, derived);
    const pending = new Set(rewards.pending || []);
    earnedList.replaceChildren();
    growingList.replaceChildren();
    decorList.replaceChildren();

    const earnedItems = REWARDS.filter((item) => isEarned(item, evidence) || rewards.unlocked?.[item.id]);
    const growingItems = REWARDS.filter((item) => !earnedItems.includes(item));

    if (earnedItems.length === 0) {
        const empty = doc.createElement("li");
        empty.textContent = "Nothing has grown yet. Practice, a review, a worked example, or a mission can start one. They never expire.";
        earnedList.append(empty);
    }
    for (const item of earnedItems) {
        const row = doc.createElement("li");
        row.dataset.reward = item.id;
        row.dataset.earned = "true";
        if (pending.has(item.id)) row.classList.add("is-new");
        const name = doc.createElement("span");
        name.className = "reward-name";
        name.textContent = item.name;
        const line = doc.createElement("span");
        line.className = "reward-line";
        line.textContent = item.earnedLine;
        row.append(name, line);
        earnedList.append(row);
    }
    for (const item of growingItems) {
        const row = doc.createElement("li");
        row.dataset.reward = item.id;
        row.dataset.earned = "false";
        const name = doc.createElement("span");
        name.className = "reward-name";
        name.textContent = item.name;
        const line = doc.createElement("span");
        line.className = "reward-line";
        line.textContent = growingLine(item, evidence);
        row.append(name, line);
        growingList.append(row);
    }

    const maps = earnedItems.filter((item) => item.kind === "map");
    if (maps.length === 0) {
        const empty = doc.createElement("li");
        empty.textContent = "Map decorations show up here after they grow. You choose which ones stay on the map.";
        decorList.append(empty);
    }
    for (const item of maps) {
        const row = doc.createElement("li");
        const label = doc.createElement("label");
        label.className = "choice";
        const input = doc.createElement("input");
        input.type = "checkbox";
        input.id = `decor-${item.id}`;
        input.checked = rewards.decorOn?.[item.id] !== false;
        input.addEventListener("change", () => onDecor(item.id, input.checked));
        const text = doc.createElement("span");
        text.textContent = `Show ${item.name.toLowerCase()} on the map`;
        label.append(input, text);
        row.append(label);
        decorList.append(row);
    }
}
