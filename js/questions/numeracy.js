import { cast } from "../cast.js";
import { drawFair, present } from "../question.js";
import { OPERATORS, soleResult } from "./operators.js";

// Each grade exports a dice generator (what the exhaustive tests roll) and
// a pool of every fair question that generator can produce. Both go through
// the same spec, so the session cannot serve a question the tests don't know.
// `exclude` can skip stems. The page does not use it: the shuffle bag walks
// the pool instead.

function range(start, end) {
    const values = [];
    for (let value = start; value <= end; value += 1) values.push(value);
    return values;
}

function cached(build) {
    let pool = null;
    return () => {
        if (!pool) pool = build();
        return pool;
    };
}

const SHARE_STARTS = range(3, 7);
const SHARE_GIVEN = range(1, 2);

function specNumGrade1(person, start, given) {
    const answer = start - given;
    return {
        text: `${person.name} has ${start} stickers. ${person.pronouns.subject} shares ${given} with a friend. How many are left?`,
        correct: String(answer),
        options: [answer, answer + 1, answer - 1, answer + 2].map(String),
        hint: "Start with how many there are, then take away the ones that are given away.",
        explanation: `${start} take away ${given} is ${answer}.`,
    };
}

export const poolNumGrade1 = cached(() => {
    const pool = [];
    for (const person of cast) {
        for (const start of SHARE_STARTS) {
            for (const given of SHARE_GIVEN) pool.push(specNumGrade1(person, start, given));
        }
    }
    return pool;
});

export function generateNumGrade1(exclude = []) {
    return drawFair(() => {
        const person = cast[Math.floor(Math.random() * cast.length)];
        const start = SHARE_STARTS[Math.floor(Math.random() * SHARE_STARTS.length)];
        const given = SHARE_GIVEN[Math.floor(Math.random() * SHARE_GIVEN.length)];
        return specNumGrade1(person, start, given);
    }, exclude, poolNumGrade1);
}

const SEQUENCE_STARTS = range(2, 6);
const SEQUENCE_STEPS = range(2, 4);

// Off by one, one step too far, and two past the answer. When the step is
// 2, two past the answer IS one step too far (2, 4, 6, 8, ? used to offer
// 10, 9, 12, 12). That slot becomes the other off-by-one instead.
function sequenceChoices(answer, step) {
    const tooFar = answer + step;
    const fourth = tooFar === answer + 2 ? answer + 1 : answer + 2;
    return [answer, answer - 1, tooFar, fourth];
}

function specNumGrade2(start, step) {
    const terms = [start, start + step, start + step * 2, start + step * 3];
    const answer = start + step * 4;
    return {
        text: `Find the next number: ${terms.join(", ")}, ?`,
        correct: String(answer),
        options: sequenceChoices(answer, step).map(String),
        hint: "See how much the numbers grow from one to the next, then add that same step again.",
        explanation: `Each number grows by ${step}. ${terms[3]} + ${step} = ${answer}.`,
    };
}

export const poolNumGrade2 = cached(() => {
    const pool = [];
    for (const start of SEQUENCE_STARTS) {
        for (const step of SEQUENCE_STEPS) pool.push(specNumGrade2(start, step));
    }
    return pool;
});

export function generateNumGrade2(exclude = []) {
    return drawFair(() => {
        const start = SEQUENCE_STARTS[Math.floor(Math.random() * SEQUENCE_STARTS.length)];
        const step = SEQUENCE_STEPS[Math.floor(Math.random() * SEQUENCE_STEPS.length)];
        return specNumGrade2(start, step);
    }, exclude, poolNumGrade2);
}

// Operator first, then a fitting pair, so +, -, x, and ÷ each come up
// about a quarter of the time. Pairs with two true operators are left out.
function buildGrade3Pools() {
    const pools = { "+": [], "-": [], "x": [], "÷": [] };
    for (let a = 2; a <= 6; a += 1) {
        for (let b = 2; b <= 6; b += 1) {
            for (const op of OPERATORS) {
                const result = soleResult(a, b, op);
                if (result === null) continue;
                pools[op].push({
                    text: `Make this true: ${a} [ ? ] ${b} = ${result}`,
                    correct: op,
                    options: [...OPERATORS],
                    hint: op === "+"
                        ? `Adding ${a} and ${b} is one try. Check whether that lands on ${result}.`
                        : op === "-"
                            ? `Taking ${b} away from ${a} is one try. Check whether that lands on ${result}.`
                            : op === "x"
                                ? `Multiplying ${a} by ${b} is one try. Check whether that lands on ${result}.`
                                : `Sharing ${a} into groups of ${b} is one try. Check whether that lands on ${result}.`,
                    explanation: `${a} ${op} ${b} = ${result}. The other signs do not give ${result}.`,
                });
            }
        }
    }
    for (const op of OPERATORS) {
        if (pools[op].length === 0) throw new Error(`No fair ${op} questions`);
    }
    return pools;
}

let grade3Pools = null;
export function poolsNumGrade3() {
    if (!grade3Pools) grade3Pools = buildGrade3Pools();
    return grade3Pools;
}

export const poolNumGrade3 = cached(() => OPERATORS.flatMap((op) => poolsNumGrade3()[op]));

export function generateNumGrade3(exclude = []) {
    const pools = poolsNumGrade3();
    const blocked = new Set(exclude);
    let ops = OPERATORS.filter((op) => pools[op].some((spec) => !blocked.has(spec.text)));
    if (ops.length === 0) ops = OPERATORS;
    const op = ops[Math.floor(Math.random() * ops.length)];
    const fresh = pools[op].filter((spec) => !blocked.has(spec.text));
    const source = fresh.length > 0 ? fresh : pools[op];
    return present(source[Math.floor(Math.random() * source.length)]);
}

const CARDS_MADE = range(2, 4);
const FRIEND_GROUPS = range(3, 6);

function specNumGrade4(alreadyHas, groups) {
    const perFriend = 2;
    const total = groups * perFriend + alreadyHas;
    const stillNeeded = total - alreadyHas;
    return {
        text: `The welcome team needs ${total} cards. They have made ${alreadyHas}. Each friend makes ${perFriend} cards. How many more friends are needed?`,
        correct: String(groups),
        options: [groups, groups + 1, groups - 1, groups + 2].map(String),
        hint: `The team still needs some cards after the ${alreadyHas} already made. Each friend makes ${perFriend}.`,
        explanation: `The team needs ${total} and already has ${alreadyHas}, so ${stillNeeded} cards are still needed. ${stillNeeded} ÷ ${perFriend} = ${groups} friends.`,
    };
}

export const poolNumGrade4 = cached(() => {
    const pool = [];
    for (const alreadyHas of CARDS_MADE) {
        for (const groups of FRIEND_GROUPS) pool.push(specNumGrade4(alreadyHas, groups));
    }
    return pool;
});

export function generateNumGrade4(exclude = []) {
    return drawFair(() => {
        const alreadyHas = CARDS_MADE[Math.floor(Math.random() * CARDS_MADE.length)];
        const groups = FRIEND_GROUPS[Math.floor(Math.random() * FRIEND_GROUPS.length)];
        return specNumGrade4(alreadyHas, groups);
    }, exclude, poolNumGrade4);
}

const BODMAS_A = range(2, 6);
const BODMAS_B = range(2, 5);
const BODMAS_C = range(2, 4);

// Designed misses: do the sum first (left to right), add c on again, and
// take b off the left-to-right total. Some triples make two of those the
// same number, or make a miss equal the true total (2 + 2 x 2 → 6, 8, 8, 6).
// Those triples are not asked.
function specNumGrade5(a, b, c) {
    const answer = a + b * c;
    const leftToRight = (a + b) * c;
    const options = [answer, leftToRight, answer + c, leftToRight - b];
    if (new Set(options).size !== 4) return null;
    return {
        text: `Use BODMAS: ${a} + ${b} x ${c} = ?`,
        correct: String(answer),
        options: options.map(String),
        hint: `Multiply ${b} by ${c} before you add ${a}. Do not work strictly from left to right.`,
        explanation: `First do ${b} x ${c} = ${b * c}. Then add ${a}. ${a} + ${b * c} = ${answer}.`,
    };
}

export const poolNumGrade5 = cached(() => {
    const pool = [];
    for (const a of BODMAS_A) {
        for (const b of BODMAS_B) {
            for (const c of BODMAS_C) {
                const spec = specNumGrade5(a, b, c);
                if (spec) pool.push(spec);
            }
        }
    }
    return pool;
});

export function generateNumGrade5(exclude = []) {
    return drawFair(() => {
        const a = BODMAS_A[Math.floor(Math.random() * BODMAS_A.length)];
        const b = BODMAS_B[Math.floor(Math.random() * BODMAS_B.length)];
        const c = BODMAS_C[Math.floor(Math.random() * BODMAS_C.length)];
        return specNumGrade5(a, b, c);
    }, exclude, poolNumGrade5);
}
