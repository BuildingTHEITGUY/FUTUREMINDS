// Worked examples, backward fading, and a 3-level hint ladder.
//
// A worked example is a full solution revealed one step at a time (Sweller's
// worked-example effect). The next practice items blank steps from the end
// (Renkl and Atkinson's backward fading): last step, then last two, then
// the child works alone. A miss on a faded step restores one step on the
// next item (adaptive fading).
//
// Hints are a ladder, not a dump of the answer: a nudge, a strategy, then a
// near-complete step. Use is stored per skill. A hint trims mastery credit
// and never blocks it.

export const HINTS_KEY = "futureminds.hints.v1";
export const LONG_GAP_DAYS = 14;
export const REVIEW_GAP_DAYS = 7;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function daysBetween(earlier, later) {
    if (!DAY.test(earlier || "") || !DAY.test(later || "")) return null;
    const [y1, m1, d1] = earlier.split("-").map(Number);
    const [y2, m2, d2] = later.split("-").map(Number);
    const start = Date.UTC(y1, m1 - 1, d1);
    const end = Date.UTC(y2, m2 - 1, d2);
    return Math.round((end - start) / 86400000);
}

export function emptyHintStore() {
    return { version: 1, skills: {} };
}

function blankSkill() {
    return { hintCount: 0, maxLevel: 0, exampleOn: null, phase: "independent", hidden: 0 };
}

function cleanSkill(value) {
    const skill = blankSkill();
    if (!value || typeof value !== "object" || Array.isArray(value)) return skill;
    const count = Number(value.hintCount);
    skill.hintCount = Number.isInteger(count) && count > 0 ? count : 0;
    const level = Number(value.maxLevel);
    skill.maxLevel = level === 1 || level === 2 || level === 3 ? level : 0;
    skill.exampleOn = typeof value.exampleOn === "string" && DAY.test(value.exampleOn) ? value.exampleOn : null;
    if (value.phase === "fade" || value.phase === "example" || value.phase === "independent") skill.phase = value.phase;
    const hidden = Number(value.hidden);
    skill.hidden = hidden === 1 || hidden === 2 ? hidden : 0;
    return skill;
}

export function normalizeHints(data) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1) return emptyHintStore();
    const skills = {};
    if (data.skills && typeof data.skills === "object" && !Array.isArray(data.skills)) {
        for (const [id, record] of Object.entries(data.skills)) {
            if (typeof id === "string" && id) skills[id] = cleanSkill(record);
        }
    }
    return { version: 1, skills };
}

export function loadHints(storage) {
    try {
        const raw = storage.getItem(HINTS_KEY);
        if (!raw) return emptyHintStore();
        return normalizeHints(JSON.parse(raw));
    } catch {
        return emptyHintStore();
    }
}

export function saveHints(storage, data) {
    try {
        storage.setItem(HINTS_KEY, JSON.stringify(data));
    } catch {
        // The ladder still works for this page if the device refuses storage.
    }
}

function ensureSkill(data, skillId) {
    if (!data.skills[skillId]) data.skills[skillId] = blankSkill();
    return data.skills[skillId];
}

export function recordHintUse(data, skillId, level) {
    const skill = ensureSkill(data, skillId);
    const step = level === 1 || level === 2 || level === 3 ? level : 0;
    if (!step) return skill;
    skill.hintCount += 1;
    skill.maxLevel = Math.max(skill.maxLevel, step);
    return skill;
}

export function writePhase(data, skillId, phase, today) {
    const skill = ensureSkill(data, skillId);
    skill.phase = phase.phase;
    skill.hidden = phase.hidden === 1 || phase.hidden === 2 ? phase.hidden : 0;
    if (today && phase.exampleOn) skill.exampleOn = today;
    return skill;
}

// First visit, or a gap long enough that the example is worth seeing again.
// A review due after a week also counts. A short return the next day does not.
export function needsWorkedExample(record, today, { due = false } = {}) {
    if (!record || !record.exampleOn) return true;
    const gap = daysBetween(record.exampleOn, today);
    if (!Number.isInteger(gap) || gap < 0) return true;
    if (gap >= LONG_GAP_DAYS) return true;
    if (due && gap >= REVIEW_GAP_DAYS) return true;
    return false;
}

export function openingPlan(record, today, options = {}) {
    if (needsWorkedExample(record, today, options)) return { phase: "example" };
    if (record?.phase === "example") return { phase: "example" };
    if (record && record.phase === "fade" && (record.hidden === 1 || record.hidden === 2)) {
        return { phase: "fade", hidden: record.hidden };
    }
    return { phase: "independent" };
}

export function afterExample() {
    return { phase: "fade", hidden: 1, exampleOn: true };
}

// Correct fading hides one more step, then leaves the child to work alone.
// A miss restores one step. Restoring the last faded step shows a full example.
export function afterFadedItem(hidden, { correct }) {
    const current = hidden === 2 ? 2 : 1;
    if (!correct) {
        const restored = current - 1;
        if (restored <= 0) return { phase: "example", hidden: 0 };
        return { phase: "fade", hidden: restored };
    }
    const next = current + 1;
    if (next >= 3) return { phase: "independent", hidden: 0 };
    return { phase: "fade", hidden: next };
}

export function fadeKicker(hidden) {
    if (hidden === 1) return "Your turn for the last step.";
    if (hidden === 2) return "Your turn for the last two steps.";
    return "Your turn.";
}

function answerOf(spec) {
    if (spec.correct != null && String(spec.correct).length) return String(spec.correct);
    if (spec.label != null) return String(spec.label);
    if (typeof spec.answer === "string") return spec.answer;
    return "";
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactAnswer(text, answer) {
    if (!text || !answer) return text || "";
    const pattern = new RegExp(escapeRegExp(answer), "gi");
    return text.replace(pattern, (match, offset, whole) => {
        const before = offset > 0 ? whole[offset - 1] : "";
        const after = whole[offset + match.length] || "";
        const afterNext = whole[offset + match.length + 1] || "";
        if (/[\w./]/.test(before)) return match;
        if (/[\w/]/.test(after)) return match;
        if (after === "." && /\d/.test(afterNext)) return match;
        return "___";
    });
}

function sentence(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return "";
    return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function choicesFor(answer, extras) {
    const options = [String(answer)];
    for (const extra of extras) {
        const text = String(extra).trim();
        if (!text || options.includes(text)) continue;
        options.push(text);
        if (options.length === 4) break;
    }
    const fillers = ["Look at the question again", "Skip this step", "Guess without reading"];
    for (const filler of fillers) {
        if (options.length >= 3) break;
        if (!options.includes(filler)) options.push(filler);
    }
    // Rotate without Math.random so drawing a question does not change the dice.
    const shift = [...String(answer)].reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;
    return options.slice(shift).concat(options.slice(0, shift));
}

function step(id, text, prompt, answer, extras) {
    return {
        id,
        text: sentence(text),
        prompt,
        answer: String(answer),
        choices: choicesFor(answer, extras),
        final: false,
    };
}

function finalStep(text, prompt, answer) {
    return {
        id: "result",
        text: sentence(text),
        prompt,
        answer: String(answer),
        choices: [],
        final: true,
    };
}

function ladder(nudge, strategy, worked) {
    return [
        { level: 1, text: sentence(nudge) },
        { level: 2, text: sentence(strategy) },
        { level: 3, text: sentence(worked) },
    ];
}

function protectSteps(steps, answer) {
    return steps.map((item) => {
        if (item.final) return item;
        const text = sentence(redactAnswer(item.text, answer));
        return { ...item, text: text || item.text };
    });
}

function guardLadder(rungs, answer) {
    return rungs.map((rung, index) => {
        let text = sentence(redactAnswer(rung.text, answer));
        if (!text || text === "." || text.replace(/[_.\s]/g, "") === "") {
            text = index === 2
                ? "The steps above set up the last part. You finish that part."
                : "What is the question asking you to find?";
        }
        if (text.trim() === answer || text.toLowerCase() === `the answer is ${String(answer).toLowerCase()}.`) {
            text = "Follow the steps, then finish the last part yourself.";
        }
        return { level: index + 1, text };
    });
}

function pack(steps, rungs, answer) {
    const safeSteps = protectSteps(steps, answer);
    safeSteps[safeSteps.length - 1] = { ...safeSteps[safeSteps.length - 1], final: true, choices: [] };
    return { steps: safeSteps, ladder: guardLadder(rungs, answer) };
}

function authored(spec) {
    const text = spec.text || "";
    const answer = answerOf(spec);
    const hint = spec.hint || "";

    if (spec.type === "number-line") {
        return pack(
            [
                step("notice", "Find the start of the line and the size of each jump", "What should you find first?", "The start and the jumps", ["The colour of the line", "A number off the line"]),
                step("strategy", "Count the jumps from the start toward the place the question names", "Which way do the numbers grow?", "Toward the higher numbers", ["Toward the start only", "They stay still"]),
                finalStep(spec.explanation || "Move the marker to the place the question names", "Move the marker to finish the last step", answer),
            ],
            ladder(
                "Where does this line start, and which way do the numbers go?",
                hint || "Count the jumps from the start",
                "Count the jumps from the start. The last move is placing the marker. You make that move",
            ),
            answer,
        );
    }

    if (spec.type === "base-ten") {
        return pack(
            [
                step("notice", "A ten is a stick of 10 ones, and a hundred is 10 tens", "How many ones make one ten?", "10", ["1", "100", "5"]),
                step("strategy", "Build the number the question names, trading when a place is full", "What do you do when you have 10 ones?", "Trade them for a ten", ["Leave them as ones", "Throw them away"]),
                finalStep(spec.explanation || "Show the number with the blocks", "Build the number to finish the last step", answer),
            ],
            ladder(
                "Which place are you building: hundreds, tens, or ones?",
                hint || "A ten is 10 ones",
                "Group 10 ones as a ten, and 10 tens as a hundred. You build the number the question names",
            ),
            answer,
        );
    }

    if (spec.type === "bar-model") {
        return pack(
            [
                step("notice", "The parts sit inside the whole bar", "Where do the parts sit?", "Inside the whole bar", ["Outside the bar", "In a different question"]),
                step("strategy", "Find one part, then see what is left of the whole", "What do you look at after one part?", "What is left of the whole", ["Only the colour", "A new bar"]),
                finalStep(spec.explanation || "Set the missing part of the bar", "Set the bar to finish the last step", answer),
            ],
            ladder(
                "Is this bar showing parts of a whole, or two amounts side by side?",
                hint || "Count one part, then the rest",
                "Name the whole and the part you can see. The last step is the missing part. You set that",
            ),
            answer,
        );
    }

    if (spec.type === "fraction-bar") {
        return pack(
            [
                step("notice", "The bar is split into equal parts", "What is true of each part?", "Each part is the same size", ["The parts are different sizes", "The bar is one part"]),
                step("strategy", "Shade or compare only the parts the question asks for", "How many parts should you count?", "Only the parts you need", ["Every part, even the empty ones", "None of the parts"]),
                finalStep(spec.explanation || "Finish the fraction bar", "Shade or tap the bar to finish the last step", answer),
            ],
            ladder(
                "How many equal parts is the bar split into?",
                hint || "Shade only the parts you need",
                "Count the equal parts, then mark the ones the question asks for. You make that mark",
            ),
            answer,
        );
    }

    if (spec.type === "drag-word") {
        return pack(
            [
                step("notice", "Read every word before you move one", "What should you do before you move a word?", "Read every word", ["Move the longest word first", "Hide the sentence"]),
                step("strategy", spec.mode === "gap"
                    ? "The gap needs the word that makes the sentence make sense"
                    : "A sentence starts with a capital letter, and the stop comes at the end",
                spec.mode === "gap" ? "What belongs in the gap?" : "Which word starts a sentence?",
                spec.mode === "gap" ? "The word that fits the meaning" : "The word with a capital letter",
                spec.mode === "gap" ? ["Any leftover word", "A word from a different sentence"] : ["The word with the stop", "The shortest word"]),
                finalStep(spec.explanation || "Put the words in place", "Place the words to finish the last step", answer),
            ],
            ladder(
                spec.mode === "gap" ? "Read the whole sentence, then look at the gap." : "Which word has a capital letter, and which word has the stop?",
                hint || "Read the sentence and try the word that fits",
                "Say the sentence in order in your head. The last step is putting each word in that order. You place them",
            ),
            answer,
        );
    }

    if (spec.type === "tap-word") {
        return pack(
            [
                step("notice", "Read the sentence and ask what job each word does", "What should you ask about each word?", "What job it does", ["How long it is", "Whether it looks pretty"]),
                step("strategy", hint || "The word you need does a special job", "What are you hunting for?", "The word with the job the question names", ["The first word always", "The last word always"]),
                finalStep(spec.explanation || "Tap the word the question asks for", "Tap the word to finish the last step", answer),
            ],
            ladder(
                "What job is the question asking a word to do?",
                hint || "Read each word and name its job",
                "Name the job, then find the word that does it. You tap that word",
            ),
            answer,
        );
    }

    const take = text.match(/has (\d+) stickers\..*shares (\d+)/);
    if (take) {
        const start = Number(take[1]);
        const given = Number(take[2]);
        const left = start - given;
        if (String(left) === answer) {
            const shared = String(given) === answer
                ? step("strategy", "The shared stickers are taken away", "Are the stickers added or taken away?", "Taken away", ["Added on", "Doubled"])
                : step("strategy", `Give away ${given}. That amount is taken away`, "How many stickers are given away?", given, [start, left, given + 1]);
            return pack(
                [
                    step("notice", `Start with the ${start} stickers`, "How many stickers are there at the start?", start, [given, left, start + 1]),
                    shared,
                    finalStep(`${start} take away ${given} is ${left}`, "How many stickers are left?", left),
                ],
                ladder(
                    "What do you notice first: the stickers at the start, or the ones that are shared?",
                    hint,
                    `Start at ${start}, then take away ${given}. You work out how many are left`,
                ),
                answer,
            );
        }
    }

    const sequence = text.match(/^Find the next number: (.+), \?$/);
    if (sequence) {
        const terms = sequence[1].split(", ").map(Number);
        if (terms.length >= 2 && terms.every((term) => Number.isInteger(term))) {
            const stepSize = terms[1] - terms[0];
            const last = terms[terms.length - 1];
            if (String(last + stepSize) === answer) {
                return pack(
                    [
                        step("notice", `The numbers grow by ${stepSize} each time`, "How much do the numbers grow by?", stepSize, [stepSize + 1, stepSize - 1, 1]),
                        step("strategy", `The last number shown is ${last}`, "What is the last number shown?", last, [last + stepSize, last - stepSize, terms[0]]),
                        finalStep(`Add ${stepSize} to ${last}. That is ${answer}`, "What number comes next?", answer),
                    ],
                    ladder(
                        "Do the numbers grow by the same amount each time?",
                        hint,
                        `The jump is ${stepSize}. Add that jump to ${last}. You find the next number`,
                    ),
                    answer,
                );
            }
        }
    }

    const signs = text.match(/^Make this true: (\d+) \[ \? \] (\d+) = (\d+)$/);
    if (signs) {
        const left = signs[1];
        const right = signs[2];
        const result = signs[3];
        return pack(
            [
                step("notice", `The first number is ${left} and the second is ${right}`, "What is the first number?", left, [right, result, String(Number(left) + 1)]),
                step("strategy", `The sign has to make ${result}`, "What number should we land on?", result, [left, right, String(Number(result) + 1)]),
                finalStep(`The sign that makes this true is ${answer}`, "Which sign makes the sentence true?", answer),
            ],
            ladder(
                "What is the number after the equals sign asking for?",
                hint,
                `Try each sign on ${left} and ${right}, and keep the one that lands on ${result}. You choose that sign`,
            ),
            answer,
        );
    }

    const share = text.match(/^The welcome team needs (\d+) cards\. They have made (\d+)\. Each friend makes (\d+) cards\. How many more friends are needed\?$/);
    if (share) {
        const total = Number(share[1]);
        const have = Number(share[2]);
        const each = Number(share[3]);
        const still = total - have;
        if (each > 0 && still % each === 0 && String(still / each) === answer) {
            return pack(
                [
                    step("notice", `The team needs ${total} cards and already has ${have}, so ${still} are still needed`, "How many cards are still needed?", still, [total, have, still + 1]),
                    step("strategy", `Each friend makes ${each} cards`, "How many cards does each friend make?", each, [still, total, each + 1]),
                    finalStep(`${still} ÷ ${each} = ${answer} friends`, "How many more friends are needed?", answer),
                ],
                ladder(
                    "How many cards are still needed before you think about friends?",
                    hint,
                    `${still} cards are still needed, and each friend makes ${each}. You share the cards between friends`,
                ),
                answer,
            );
        }
    }

    const pemdas = text.match(/^Use PEMDAS: (\d+) \+ (\d+) x (\d+) = \?$/);
    if (pemdas) {
        const a = Number(pemdas[1]);
        const b = Number(pemdas[2]);
        const c = Number(pemdas[3]);
        const product = b * c;
        if (String(a + product) === answer) {
            return pack(
                [
                    step("notice", "Multiply before you add", "Which operation comes first?", "Multiply", ["Add", "Always go left to right"]),
                    step("strategy", `${b} × ${c} is ${product}`, `What is ${b} × ${c}?`, product, [b + c, product + a, product + 1]),
                    finalStep(`Add ${a} to ${product}. That is ${answer}`, "What is the total?", answer),
                ],
                ladder(
                    "Which sign do you do first, the plus or the times?",
                    hint,
                    `First work out ${b} × ${c}. Then add ${a}. You finish that addition`,
                ),
                answer,
            );
        }
    }

    const fractionOf = text.match(/^What is (\d+)\/(\d+) of (\d+)\?$/);
    if (fractionOf) {
        const num = Number(fractionOf[1]);
        const den = Number(fractionOf[2]);
        const whole = Number(fractionOf[3]);
        if (den > 0 && whole % den === 0) {
            const unit = whole / den;
            if (String(unit * num) === answer) {
                const split = String(unit) === answer
                    ? step("notice", "The bottom number tells how many equal groups to make", "What does the bottom number tell you?", "How many equal groups", ["How many to keep", "The whole amount"])
                    : step("notice", `Split ${whole} into ${den} equal shares. One share is ${unit}`, `What is ${whole} ÷ ${den}?`, unit, [whole, den, unit + 1]);
                return pack(
                    [
                        split,
                        step("strategy", `Use ${num} of those equal shares`, "How many shares do you keep?", num, [den, whole, num + 1]),
                        finalStep(`${num}/${den} of ${whole} is ${answer}`, "What is the amount?", answer),
                    ],
                    ladder(
                        "What does the bottom number tell you to split the whole into?",
                        hint,
                        `Divide ${whole} by ${den}, then take ${num} of those shares. You work out the amount`,
                    ),
                    answer,
                );
            }
        }
    }

    const percent = text.match(/^What is (\d+)% of (\d+)\?$/);
    if (percent) {
        const rate = Number(percent[1]);
        const whole = Number(percent[2]);
        const idea = rate === 50 ? "a half" : rate === 25 ? "a quarter" : rate === 10 ? "a tenth" : rate === 20 ? "two tenths" : rate === 5 ? "half of a tenth" : "that many hundredths";
        return pack(
            [
                step("notice", `The whole amount is ${whole}`, "What is the whole amount?", whole, [rate, whole + 1, Math.max(1, whole - 1)]),
                step("strategy", `${rate}% is ${idea} of the whole`, "What share is this percentage?", idea, ["the whole amount", "one more than the whole", "none of it"]),
                finalStep(`${rate}% of ${whole} is ${answer}`, "What is that percentage of the whole?", answer),
            ],
            ladder(
                "Are you finding a part of the whole, or the whole itself?",
                hint,
                `Start with ${whole}. ${rate}% is ${idea} of it. You work out that part`,
            ),
            answer,
        );
    }

    const ratio = text.match(/^A paint mix uses (\d+) parts red for every (\d+) parts blue\. There are (\d+) parts red\. How many parts blue\?$/);
    if (ratio) {
        const redParts = Number(ratio[1]);
        const blueParts = Number(ratio[2]);
        const red = Number(ratio[3]);
        if (redParts > 0 && red % redParts === 0) {
            const scale = red / redParts;
            const groups = String(scale) === answer
                ? step("strategy", "Use the same number of groups for the blue", "How many red parts make one group?", redParts, [blueParts, red, redParts + 1])
                : step("strategy", `${red} red is ${scale} groups of ${redParts}`, "How many groups of red is that?", scale, [red, redParts, scale + 1]);
            return pack(
                [
                    step("notice", `${redParts} parts red go with ${blueParts} parts blue`, `How many parts blue go with ${redParts} parts red?`, blueParts, [redParts, red, blueParts + 1]),
                    groups,
                    finalStep(`Blue is ${blueParts} × ${scale}`, "How many parts blue?", answer),
                ],
                ladder(
                    "How many parts blue go with one group of red?",
                    hint,
                    `Find how many groups of ${redParts} are in ${red}. Use that same number of groups for the blue. You find the blue parts`,
                ),
                answer,
            );
        }
    }

    const algebra = text.match(/^n stands for (\d+)\. What is the value of (\d+)n \+ (\d+)\?$/);
    if (algebra) {
        const value = Number(algebra[1]);
        const mult = Number(algebra[2]);
        const add = Number(algebra[3]);
        const product = mult * value;
        if (String(product + add) === answer) {
            return pack(
                [
                    step("notice", `n stands for ${value}`, "What does n stand for?", value, [mult, add, value + 1]),
                    step("strategy", `${mult} × ${value} is ${product}`, `What is ${mult} × ${value}?`, product, [mult + value, product + add, product + 1]),
                    finalStep(`Add ${add} to ${product}`, "What is the value?", answer),
                ],
                ladder(
                    "What number is hiding behind n?",
                    hint,
                    `Multiply ${mult} by ${value}, then add ${add}. You finish that addition`,
                ),
                answer,
            );
        }
    }

    const equation = text.match(/^What is n if (\d+)n \+ (\d+) = (\d+)\?$/);
    if (equation) {
        const mult = Number(equation[1]);
        const add = Number(equation[2]);
        const total = Number(equation[3]);
        const undone = total - add;
        if (mult > 0 && undone % mult === 0 && String(undone / mult) === answer) {
            const first = String(undone) === answer
                ? step("notice", "Undo the addition before you divide", "Which operation do you undo first?", "Addition", ["Multiplication", "A guess"])
                : step("notice", `Undo the addition: ${total} − ${add} is ${undone}`, `What is ${total} − ${add}?`, undone, [total, add, undone + 1]);
            const second = String(mult) === answer
                ? step("strategy", "Undo the multiplication after the addition", "Which operation do you undo second?", "Division", ["Addition", "A guess"])
                : step("strategy", `Then divide by ${mult}`, "What do you divide by?", mult, [add, total, mult + 1]);
            return pack(
                [
                    first,
                    second,
                    finalStep(`${undone} ÷ ${mult} = ${answer}`, "What is n?", answer),
                ],
                ladder(
                    "Which part can you undo first, the addition or the multiplication?",
                    hint,
                    `Take ${add} away from ${total}, then divide by ${mult}. You find n`,
                ),
                answer,
            );
        }
    }

    const plural = text.match(/^Which word means more than one (\w+)\?$/);
    if (plural) {
        const word = plural[1];
        const rule = hint.includes("es") ? "add es" : hint.includes("change their spelling") ? "the spelling changes" : "add s";
        return pack(
            [
                step("notice", `The one word is ${word}`, "Which word are we making into more than one?", word, [`${word}s`, "more", "one"]),
                step("strategy", hint, "What is the plural rule here?", rule, ["add ed", "take a letter away", "add ing"]),
                finalStep(spec.explanation || `The word for more than one follows the rule`, "Which word means more than one?", answer),
            ],
            ladder(
                "Are you looking for one, or for more than one?",
                hint,
                `Start with ${word} and use the plural rule. You choose the word for more than one`,
            ),
            answer,
        );
    }

    const prefix = text.match(/^What does "un(\w+)" mean\?$/);
    if (prefix) {
        return pack(
            [
                step("notice", "The letters un sit at the start of the word", "Where are the letters un?", "At the start", ["At the end", "In the middle"]),
                step("strategy", "Un often means not, or the opposite action", "What do the letters un often mean?", "not, or the opposite", ["very", "again", "a bigger one"]),
                finalStep(spec.explanation || "Un changes the word into its opposite", "What does the word mean?", answer),
            ],
            ladder(
                "What do the letters un at the start often do to a word?",
                hint,
                "Un means not, or it undoes the action. You choose the meaning that matches",
            ),
            answer,
        );
    }

    const noun = text.match(/^In the sentence "(.+)", which word names (a person|an animal|a place|a thing)\?$/);
    if (noun) {
        const kind = noun[2];
        return pack(
            [
                step("notice", `A naming word can be ${kind}`, "What kind of word are you looking for?", "A naming word", ["A doing word", "A describing word"]),
                step("strategy", `The sentence names ${kind}`, `What does the question ask the word to name?`, kind, ["an action", "a time", "a colour"]),
                finalStep(spec.explanation || "The naming word is the one that names", "Which word is the naming word?", answer),
            ],
            ladder(
                `Which word in the sentence names ${kind}?`,
                hint,
                `Look for the word that names ${kind}. Doing words and time words are a different job. You choose the naming word`,
            ),
            answer,
        );
    }

    const verb = text.match(/^In the sentence "(.+)", which word is a doing word\?$/);
    if (verb) {
        return pack(
            [
                step("notice", "A doing word tells what happens", "What kind of word are you looking for?", "A doing word", ["A naming word", "A joining word"]),
                step("strategy", "Ask which word tells the action", "What question finds a doing word?", "What happens?", ["How many?", "What colour?"]),
                finalStep(spec.explanation || "The doing word tells the action", "Which word is the doing word?", answer),
            ],
            ladder(
                "Which word tells what someone or something does?",
                hint,
                "Naming words tell who or what. The doing word tells the action. You choose that word",
            ),
            answer,
        );
    }

    return null;
}

function generic(spec) {
    const answer = answerOf(spec);
    const hint = sentence(spec.hint || "Read the question and notice what it asks you to find");
    const explanation = sentence(spec.explanation || hint);
    const pieces = explanation.split(/(?<=\.)\s+/).filter(Boolean);
    const middle = pieces[0] || hint;
    return pack(
        [
            step(
                "notice",
                hint,
                "What should you look at first?",
                "What the question asks",
                ["Only the last word", "A guess with no reading"],
            ),
            step(
                "strategy",
                middle,
                "Which move comes next?",
                "Use the hint on the first small piece",
                ["Skip to a different question", "Change the numbers"],
            ),
            finalStep(explanation, "Finish the last step.", answer),
        ],
        ladder(
            "What is the question asking you to find?",
            hint,
            redactAnswer(explanation, answer) || "The earlier steps set up the last part. You finish that part",
        ),
        answer,
    );
}

export function buildScaffold(spec) {
    const built = authored(spec) || generic(spec);
    if (built.steps.length < 2) throw new Error(`Scaffold needs steps: ${spec.text}`);
    if (built.ladder.length !== 3) throw new Error(`Scaffold needs 3 hints: ${spec.text}`);
    return built;
}

// Steps the child must fill, from the end, not including a final step that
// the question itself asks. `hidden` is 1 (last step) or 2 (last two).
export function fadedSteps(steps, hidden) {
    const count = Math.max(0, Math.min(hidden, steps.length));
    const visible = steps.slice(0, steps.length - count);
    const blanks = steps.slice(steps.length - count);
    const fills = blanks.filter((item) => !item.final);
    return { visible, fills, blanks };
}
