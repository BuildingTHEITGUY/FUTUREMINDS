import {
    generateLitGrade1,
    generateLitGrade2,
    generateLitGrade3,
    generateLitGrade4,
    generateLitGrade5,
    literacyBanks,
} from "./literacy.js";
import {
    generateNumGrade1,
    generateNumGrade2,
    generateNumGrade3,
    generateNumGrade4,
    generateNumGrade5,
    poolNumGrade1,
    poolNumGrade2,
    poolNumGrade3,
    poolNumGrade4,
    poolNumGrade5,
} from "./numeracy.js";

export const GENERATORS = [
    "generateNumGrade1",
    "generateNumGrade2",
    "generateNumGrade3",
    "generateNumGrade4",
    "generateNumGrade5",
    "generateLitGrade1",
    "generateLitGrade2",
    "generateLitGrade3",
    "generateLitGrade4",
    "generateLitGrade5",
];

export const generators = {
    generateNumGrade1,
    generateNumGrade2,
    generateNumGrade3,
    generateNumGrade4,
    generateNumGrade5,
    generateLitGrade1,
    generateLitGrade2,
    generateLitGrade3,
    generateLitGrade4,
    generateLitGrade5,
};

const numeracyGenerate = {
    1: generateNumGrade1,
    2: generateNumGrade2,
    3: generateNumGrade3,
    4: generateNumGrade4,
    5: generateNumGrade5,
};

const literacyGenerate = {
    1: generateLitGrade1,
    2: generateLitGrade2,
    3: generateLitGrade3,
    4: generateLitGrade4,
    5: generateLitGrade5,
};

const numeracyPool = {
    1: poolNumGrade1,
    2: poolNumGrade2,
    3: poolNumGrade3,
    4: poolNumGrade4,
    5: poolNumGrade5,
};

// Grades that are not built yet use that subject's grade 1 questions.
export function generatorFor(subject, grade) {
    const table = subject === "numeracy" ? numeracyGenerate : literacyGenerate;
    return table[grade] || table[1];
}

export function poolFor(subject, grade) {
    if (subject === "numeracy") {
        const build = numeracyPool[grade] || numeracyPool[1];
        return build();
    }
    return literacyBanks[grade] || literacyBanks[1];
}
