// Item types a question can declare. Multiple choice stays the default and does
// not come through this registry.

import { barModelType } from "./bar-model.js";
import { baseTenType } from "./base-ten.js";
import { dragWordType } from "./drag-word.js";
import { fractionBarType } from "./fraction-bar.js";
import { numberLineType } from "./number-line.js";
import { tapWordType } from "./tap-word.js";
import { isTyped, typedAnswerMatches, typedHelp } from "../typed-answer.js";

export const ITEM_TYPES = [numberLineType, baseTenType, barModelType, fractionBarType, dragWordType, tapWordType];

const TYPES = new Map(ITEM_TYPES.map((type) => [type.id, type]));

export const HANDS_ON_TYPES = ITEM_TYPES.map((type) => type.id);

export function getType(id) {
    const type = TYPES.get(id);
    if (!type) throw new Error(`Unknown item type ${id}`);
    return type;
}

export function isHandsOn(question) {
    return Boolean(question && typeof question.type === "string" && question.type !== "multiple-choice" && TYPES.has(question.type));
}

export function itemProblem(spec) {
    if (!spec || !spec.type || spec.type === "multiple-choice") return null;
    const type = TYPES.get(spec.type);
    if (!type) return `unknown item type ${spec.type}`;
    return type.validate(spec);
}

export function prepareItem(spec) {
    const type = getType(spec.type);
    const problem = type.validate(spec);
    if (problem) throw new Error(`${spec.type}: ${problem}: ${spec.text}`);
    return type.prepare(spec);
}

export function answerIsCorrect(question, selected) {
    if (isTyped(question)) return typedAnswerMatches(selected, question);
    if (!isHandsOn(question)) return selected === question.correct;
    return getType(question.type).check(question, selected);
}

export function itemHelp(question) {
    if (isTyped(question)) return typedHelp(question);
    if (!isHandsOn(question)) return "Press 1, 2, 3, or 4, or tap an answer.";
    return getType(question.type).help(question);
}

// Placement and the grade quick start stay on multiple choice. A hands-on
// model or a typed answer takes longer than tapping one of four answers.
export function forPlacement(items) {
    return (items || []).filter((item) => !item?.type || item.type === "multiple-choice");
}
