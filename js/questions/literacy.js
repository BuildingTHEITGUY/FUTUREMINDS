import { present } from "../question.js";
import { grade1 } from "./english/grade1.js";
import { grade2 } from "./english/grade2.js";
import { grade3 } from "./english/grade3.js";
import { grade4 } from "./english/grade4.js";
import { grade5 } from "./english/grade5.js";

// English questions follow UK National Curriculum Appendix 2, one grade
// per school year from Year 1 to Year 5. The page does not draw these at
// random: js/bag.js walks each grade's bank once before any stem repeats.

function bank(items) {
    const stems = new Set();
    return items.map((item) => {
        if (stems.has(item.text)) throw new Error(`Duplicate literacy stem: ${item.text}`);
        stems.add(item.text);
        const keyCount = item.options.filter((option) => option === item.answer).length;
        if (item.options.length !== 4 || new Set(item.options).size !== 4 || keyCount !== 1) {
            throw new Error(`Literacy item needs 4 choices and one key: ${item.text}`);
        }
        if (!item.hint || !item.explanation || !item.topic) {
            throw new Error(`Literacy item needs a topic, hint, and explanation: ${item.text}`);
        }
        return {
            topic: item.topic,
            text: item.text,
            correct: item.answer,
            options: item.options,
            hint: item.hint,
            explanation: item.explanation,
        };
    });
}

export const literacyGrade1 = bank(grade1);
export const literacyGrade2 = bank(grade2);
export const literacyGrade3 = bank(grade3);
export const literacyGrade4 = bank(grade4);
export const literacyGrade5 = bank(grade5);

export const literacyBanks = {
    1: literacyGrade1,
    2: literacyGrade2,
    3: literacyGrade3,
    4: literacyGrade4,
    5: literacyGrade5,
};

function fromBank(items, exclude) {
    const blocked = new Set(exclude ?? []);
    const fresh = items.filter((item) => !blocked.has(item.text));
    const source = fresh.length > 0 ? fresh : items;
    return present(source[Math.floor(Math.random() * source.length)]);
}

export function generateLitGrade1(exclude = []) {
    return fromBank(literacyGrade1, exclude);
}

export function generateLitGrade2(exclude = []) {
    return fromBank(literacyGrade2, exclude);
}

export function generateLitGrade3(exclude = []) {
    return fromBank(literacyGrade3, exclude);
}

export function generateLitGrade4(exclude = []) {
    return fromBank(literacyGrade4, exclude);
}

export function generateLitGrade5(exclude = []) {
    return fromBank(literacyGrade5, exclude);
}
