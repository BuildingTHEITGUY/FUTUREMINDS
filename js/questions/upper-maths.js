// Starter questions for Years 6 to 8. Answers are computed from the
// numbers in the question, then checked by tests. Add a case to a list
// below and keep the four choices different.

function gcd(a, b) {
    let left = Math.abs(a);
    let right = Math.abs(b);
    while (right) {
        const next = left % right;
        left = right;
        right = next;
    }
    return left || 1;
}

function numberChoices(answer, extras) {
    const options = [String(answer)];
    const push = (value) => {
        if (!Number.isFinite(value) || !Number.isInteger(value)) return;
        const text = String(value);
        if (!options.includes(text)) options.push(text);
    };
    for (const extra of extras) push(extra);
    let bump = 1;
    while (options.length < 4 && bump < 12) {
        push(answer + bump);
        push(answer - bump);
        bump += 1;
    }
    if (options.length < 4) throw new Error(`Not enough number choices for ${answer}`);
    return options.slice(0, 4);
}

function uniqueChoices(answer, candidates) {
    const options = [String(answer)];
    for (const candidate of candidates) {
        const text = String(candidate);
        if (text !== String(answer) && !options.includes(text)) options.push(text);
        if (options.length === 4) break;
    }
    if (options.length < 4 || new Set(options).size !== 4) {
        throw new Error(`Not enough choices for ${answer}: ${options.join(" | ")}`);
    }
    return options;
}

function spec(text, correct, options, hint, explanation) {
    return { text, correct: String(correct), options, hint, explanation };
}

const FRACTION_OF = [
    [1, 2, 8], [1, 2, 12], [1, 2, 18], [1, 2, 20],
    [1, 4, 12], [1, 4, 20], [1, 4, 24],
    [1, 3, 9], [1, 3, 18], [1, 3, 21],
    [1, 5, 15], [1, 5, 20], [1, 5, 25],
    [3, 4, 12], [3, 4, 20],
    [2, 3, 12], [2, 3, 18],
    [2, 5, 20], [3, 5, 20],
    [3, 10, 20], [1, 10, 30], [1, 10, 70],
];

function fractionOfPool() {
    return FRACTION_OF.map(([num, den, whole]) => {
        if (whole % den !== 0) throw new Error(`Not divisible: ${num}/${den} of ${whole}`);
        const unit = whole / den;
        const answer = unit * num;
        return spec(
            `What is ${num}/${den} of ${whole}?`,
            answer,
            numberChoices(answer, [unit, whole - answer, answer + unit, answer + num, whole]),
            "Divide by the bottom number first, then multiply by the top number.",
            `${num}/${den} of ${whole} is ${whole} ÷ ${den} = ${unit}, then × ${num} = ${answer}.`,
        );
    });
}

const EQUIVALENT = [
    [1, 2, 2], [1, 2, 3], [1, 2, 4], [1, 2, 5],
    [1, 3, 2], [1, 3, 3], [1, 4, 2], [1, 4, 3],
    [2, 3, 2], [3, 4, 2], [1, 5, 2], [2, 5, 2], [3, 5, 2], [3, 4, 3],
];

const SIMPLIFY = [
    [2, 4], [2, 6], [3, 6], [4, 6], [4, 8], [6, 8], [4, 10], [6, 10],
    [8, 12], [9, 12], [10, 15], [6, 9], [8, 10], [10, 12],
];

function frac(num, den) {
    return `${num}/${den}`;
}

function equivalentPool() {
    const equal = EQUIVALENT.map(([num, den, factor]) => {
        const answer = frac(num * factor, den * factor);
        return spec(
            `Which fraction is equal to ${num}/${den} and has ${den * factor} on the bottom?`,
            answer,
            uniqueChoices(answer, [
                frac(num, den * factor),
                frac(num * factor, den),
                frac(num + factor, den * factor),
                frac(num * factor, den * factor + 1),
            ]),
            "Multiply the top and the bottom by the same number. The fraction keeps the same value.",
            `${num}/${den} = ${answer}, because the top and the bottom are both multiplied by ${factor}.`,
        );
    });
    const simplest = SIMPLIFY.map(([num, den]) => {
        const divisor = gcd(num, den);
        const answer = frac(num / divisor, den / divisor);
        return spec(
            `Which fraction is ${num}/${den} in its simplest form?`,
            answer,
            uniqueChoices(answer, [
                frac(num, den),
                frac(num / divisor, den),
                frac(num, den / divisor),
                frac(num / divisor + 1, den / divisor),
            ]),
            "Divide the top and the bottom by the same number until you cannot do it any more.",
            `${num}/${den} = ${answer}. Both ${num} and ${den} can be divided by ${divisor}.`,
        );
    });
    return [...equal, ...simplest];
}

function formatTenths(tenths) {
    const sign = tenths < 0 ? "-" : "";
    const abs = Math.abs(tenths);
    return `${sign}${Math.floor(abs / 10)}.${abs % 10}`;
}

function formatHundredths(hundredths) {
    const sign = hundredths < 0 ? "-" : "";
    const abs = Math.abs(hundredths);
    const whole = Math.floor(abs / 100);
    const fracPart = abs % 100;
    if (fracPart === 0) return `${sign}${whole}`;
    if (fracPart % 10 === 0) return `${sign}${whole}.${fracPart / 10}`;
    return `${sign}${whole}.${String(fracPart).padStart(2, "0")}`;
}

const TENTH_SUMS = [
    [1, 2], [1, 4], [2, 3], [2, 5], [3, 4], [4, 5],
    [6, 2], [7, 2], [3, 6], [4, 4], [5, 5], [8, 1], [6, 6], [7, 5],
];

const COMPARE = [
    [60, 48], [50, 45], [30, 40], [70, 68], [20, 25], [80, 8],
    [6, 60], [15, 2], [90, 89], [34, 40], [7, 70], [55, 6],
];

const PLACES = [
    [3, 4, 7], [6, 2, 5], [8, 1, 9], [4, 6, 3], [2, 5, 8], [7, 1, 6], [5, 3, 4], [9, 7, 2],
];

function decimalPool() {
    const sums = TENTH_SUMS.map(([left, right]) => {
        const sum = left + right;
        const answer = formatTenths(sum);
        return spec(
            `What is ${formatTenths(left)} + ${formatTenths(right)}?`,
            answer,
            uniqueChoices(answer, [sum + 1, sum - 1, left, right, sum + 2].filter((value) => value > 0).map(formatTenths)),
            "Add the tenths. Ten tenths make one whole.",
            `${formatTenths(left)} + ${formatTenths(right)} = ${answer}. Add the tenths. Ten tenths make one whole.`,
        );
    });
    const larger = COMPARE.map(([left, right]) => {
        const answerValue = Math.max(left, right);
        const answer = formatHundredths(answerValue);
        const shownLeft = formatHundredths(left);
        const shownRight = formatHundredths(right);
        return spec(
            `Which number is larger, ${shownLeft} or ${shownRight}?`,
            answer,
            uniqueChoices(answer, [
                formatHundredths(Math.min(left, right)),
                formatHundredths(answerValue + 10),
                formatHundredths(Math.abs(left - right)),
                formatHundredths(answerValue + 1),
            ]),
            "Line up the decimal points. Tenths are bigger steps than hundredths.",
            `${answer} is larger than ${formatHundredths(Math.min(left, right))}. Compare the tenths before the hundredths.`,
        );
    });
    const places = PLACES.map(([whole, tenths, hundredths]) => {
        const shown = `${whole}.${tenths}${hundredths}`;
        const answer = String(hundredths);
        const spare = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((digit) => digit !== whole && digit !== tenths && digit !== hundredths);
        return spec(
            `Which digit is in the hundredths place in ${shown}?`,
            answer,
            uniqueChoices(answer, [whole, tenths, spare, (hundredths + 1) % 10]),
            "The first digit after the decimal point is tenths. The second is hundredths.",
            `In ${shown}, ${tenths} is in the tenths place and ${answer} is in the hundredths place.`,
        );
    });
    return [...sums, ...larger, ...places];
}

const PERCENTS = [
    [50, 20], [50, 40], [50, 60], [50, 80], [50, 14],
    [10, 30], [10, 50], [10, 70], [10, 90], [10, 120],
    [25, 20], [25, 40], [25, 60], [25, 80], [25, 12],
    [20, 30], [20, 45], [20, 50], [20, 80], [5, 40], [5, 60],
];

function percentPool() {
    return PERCENTS.map(([percent, whole]) => {
        if ((whole * percent) % 100 !== 0) throw new Error(`Not a whole percent: ${percent}% of ${whole}`);
        const answer = (whole * percent) / 100;
        return spec(
            `What is ${percent}% of ${whole}?`,
            answer,
            numberChoices(answer, [percent, whole - answer, answer + 1, Math.round(whole / 2), whole]),
            "50% is a half, 25% is a quarter, 10% is the amount divided by 10, and 20% is two of those tenths.",
            `${percent}% of ${whole} is ${answer}. The whole amount is ${whole}, and this percentage of it is ${answer}.`,
        );
    });
}

const RATIOS = [
    [2, 3, 4], [2, 3, 6], [1, 2, 3], [1, 2, 5], [1, 3, 4], [1, 4, 3],
    [3, 2, 6], [2, 5, 4], [3, 4, 6], [2, 1, 8], [4, 3, 8], [5, 2, 10],
    [3, 5, 6], [1, 5, 4],
];

function ratioPool() {
    return RATIOS.map(([redParts, blueParts, red]) => {
        if (red % redParts !== 0) throw new Error(`Ratio does not scale: ${redParts}:${blueParts} with ${red}`);
        const scale = red / redParts;
        const answer = blueParts * scale;
        return spec(
            `A paint mix uses ${redParts} parts red for every ${blueParts} parts blue. There are ${red} parts red. How many parts blue?`,
            answer,
            numberChoices(answer, [red, blueParts, redParts, answer + redParts, red + blueParts]),
            "Keep the parts in the same relationship. Scale both numbers by the same amount.",
            `${redParts} parts red go with ${blueParts} parts blue. ${red} is ${redParts} × ${scale}, so blue is ${blueParts} × ${scale} = ${answer}.`,
        );
    });
}

const RISES = [
    [-5, 3], [-5, 5], [-5, 8], [-4, 4], [-4, 7], [-3, 3], [-3, 6], [-2, 5], [-1, 4], [-8, 2], [-6, 9],
];
const FALLS = [
    [4, 6], [3, 5], [2, 7], [1, 4], [5, 5], [6, 8], [0, 3], [-2, 4], [-1, 6], [8, 3], [7, 10],
];
const COLDER = [
    [-1, -5], [-2, -6], [-3, 1], [0, -4], [-8, -1], [2, -2], [-4, -7], [3, -3],
];

function negativePool() {
    const rises = RISES.map(([start, rise]) => {
        const answer = start + rise;
        return spec(
            `The thermometer shows ${start} degrees. The temperature rises by ${rise} degrees. What does it show now?`,
            answer,
            numberChoices(answer, [start, rise, start - rise, answer + rise]),
            "Count up from the start. You may cross zero.",
            `Start at ${start} and count up ${rise}. The thermometer now shows ${answer}.`,
        );
    });
    const falls = FALLS.map(([start, fall]) => {
        const answer = start - fall;
        return spec(
            `The thermometer shows ${start} degrees. The temperature falls by ${fall} degrees. What does it show now?`,
            answer,
            numberChoices(answer, [start, fall, start + fall, answer - fall]),
            "Count down from the start. Going below zero is allowed.",
            `Start at ${start} and count down ${fall}. The thermometer now shows ${answer}.`,
        );
    });
    const colder = COLDER.map(([left, right]) => {
        const answer = Math.min(left, right);
        const other = Math.max(left, right);
        return spec(
            `Which temperature is colder, ${left} degrees or ${right} degrees?`,
            answer,
            numberChoices(answer, [other, Math.abs(left), Math.abs(right), answer - 1]),
            "The colder temperature is further down the thermometer.",
            `${answer} degrees is colder than ${other} degrees, because it is further down the thermometer.`,
        );
    });
    return [...rises, ...falls, ...colder];
}

const VALUES = [
    [2, 3, 4], [2, 1, 5], [3, 1, 3], [3, 2, 4], [4, 1, 2], [5, 2, 3],
    [2, 5, 6], [3, 4, 2], [4, 3, 5], [2, 6, 3], [6, 1, 2], [3, 5, 5],
];

function algebraPool() {
    return VALUES.map(([mult, add, value]) => {
        const product = mult * value;
        const answer = product + add;
        return spec(
            `n stands for ${value}. What is the value of ${mult}n + ${add}?`,
            answer,
            numberChoices(answer, [product, value + add, mult + add, mult * add, answer + value]),
            "Multiply n by the number in front, then add.",
            `${mult} × ${value} = ${product}, then ${product} + ${add} = ${answer}.`,
        );
    });
}

const FRACTION_SUMS = [
    [1, 2, 1, 4], [1, 2, 1, 6], [1, 2, 1, 8], [1, 2, 1, 10],
    [1, 3, 1, 6], [1, 4, 1, 8], [1, 5, 1, 10], [1, 3, 1, 9],
    [2, 3, 1, 6], [3, 4, 1, 8], [1, 4, 1, 12], [2, 5, 1, 10],
    [1, 2, 3, 8], [1, 6, 1, 3], [3, 10, 1, 5],
];

function addFractionPool() {
    return FRACTION_SUMS.map(([n1, d1, n2, d2]) => {
        const rawN = n1 * d2 + n2 * d1;
        const rawD = d1 * d2;
        const divisor = gcd(rawN, rawD);
        const answer = frac(rawN / divisor, rawD / divisor);
        const left = frac(n1 * d2, rawD);
        const right = frac(n2 * d1, rawD);
        return spec(
            `What is ${frac(n1, d1)} + ${frac(n2, d2)}?`,
            answer,
            uniqueChoices(answer, [
                frac(n1 + n2, d1 + d2),
                frac(rawN, rawD),
                frac(n1, d1),
                frac(rawN / divisor + 1, rawD / divisor),
                frac(n2, d2),
            ]),
            "Use the same bottom number, then add the top numbers. Simplify at the end if you can.",
            `${frac(n1, d1)} + ${frac(n2, d2)} = ${left} + ${right} = ${frac(rawN, rawD)} = ${answer}.`,
        );
    });
}

const PRICE_CHANGES = [
    ["up", 10, 40], ["up", 10, 80], ["up", 10, 50], ["up", 25, 40], ["up", 25, 80],
    ["up", 50, 20], ["up", 20, 30], ["up", 5, 40], ["up", 20, 50],
    ["down", 10, 50], ["down", 10, 80], ["down", 25, 40], ["down", 50, 60],
    ["down", 20, 45], ["down", 5, 80], ["down", 25, 80],
];

function percentChangePool() {
    return PRICE_CHANGES.map(([direction, percent, whole]) => {
        if ((whole * percent) % 100 !== 0) throw new Error(`Price change not whole: ${percent}% of ${whole}`);
        const delta = (whole * percent) / 100;
        const answer = direction === "up" ? whole + delta : whole - delta;
        const opposite = direction === "up" ? whole - delta : whole + delta;
        const verb = direction === "up" ? "goes up" : "goes down";
        return spec(
            `A ticket costs ${whole}. The price ${verb} by ${percent}%. What is the new price?`,
            answer,
            numberChoices(answer, [whole, delta, opposite, answer + percent, whole + percent]),
            "First find that percentage of the price. Going up means add it. Going down means take it away.",
            `${percent}% of ${whole} is ${delta}. The new price is ${answer}.`,
        );
    });
}

const BRACKETS = [
    [2, 3, 4], [3, 2, 4], [2, 5, 3], [4, 1, 5], [3, 4, 2], [5, 2, 3],
    [2, 6, 2], [3, 1, 6], [4, 3, 2], [2, 4, 5], [6, 1, 3], [3, 5, 1],
];

function bracketPool() {
    return BRACKETS.map(([mult, add, value]) => {
        const inside = value + add;
        const answer = mult * inside;
        return spec(
            `n stands for ${value}. What is the value of ${mult}(n + ${add})?`,
            answer,
            numberChoices(answer, [mult * value + add, inside, mult * value * add, mult * add, answer + value]),
            "Work out the brackets first, then multiply.",
            `Inside the brackets, ${value} + ${add} = ${inside}. Then ${mult} × ${inside} = ${answer}.`,
        );
    });
}

const ACROSS = [
    [4, 9], [3, 8], [2, 6], [1, 7], [5, 12], [6, 10], [8, 11],
    [-2, 4], [-3, 5], [-1, 6], [-4, 3], [0, 7], [7, 9], [-5, 2], [9, 15],
];

function acrossZeroPool() {
    return ACROSS.map(([start, take]) => {
        const answer = start - take;
        return spec(
            `Work out ${start} - ${take}.`,
            answer,
            numberChoices(answer, [start, take, start + take, answer - 1, Math.abs(answer)]),
            "Start on the first number and count down. If you pass zero, the result is negative.",
            `${start} take away ${take} is ${answer}. Count down, and keep going if you pass zero.`,
        );
    });
}

const PRODUCTS = [
    [1, 2, 1, 3], [1, 2, 1, 4], [1, 2, 1, 5], [1, 3, 1, 4],
    [1, 2, 2, 3], [1, 2, 3, 5], [2, 3, 1, 4], [2, 3, 1, 5],
    [3, 4, 1, 2], [1, 4, 2, 3], [2, 5, 1, 2], [3, 5, 1, 3],
    [1, 3, 3, 4], [2, 5, 5, 6],
];

function multiplyFractionPool() {
    return PRODUCTS.map(([n1, d1, n2, d2]) => {
        const rawN = n1 * n2;
        const rawD = d1 * d2;
        const divisor = gcd(rawN, rawD);
        const answer = frac(rawN / divisor, rawD / divisor);
        return spec(
            `What is ${frac(n1, d1)} × ${frac(n2, d2)}?`,
            answer,
            uniqueChoices(answer, [
                frac(n1 + n2, d1 + d2),
                frac(rawN, rawD),
                frac(n1 * d2, d1 * n2),
                frac(rawN / divisor + 1, rawD / divisor),
                frac(n1, d2),
            ]),
            "Multiply the two top numbers. Multiply the two bottom numbers. Then simplify if you can.",
            `${frac(n1, d1)} × ${frac(n2, d2)} = ${frac(rawN, rawD)} = ${answer}.`,
        );
    });
}

const RATIO_SIMPLE = [
    [6, 8], [4, 6], [10, 15], [8, 12], [9, 6], [12, 8], [14, 21], [15, 10],
    [6, 9], [8, 10], [12, 16], [9, 12], [10, 4], [21, 14], [16, 12], [18, 12],
];

function simplifyRatioPool() {
    return RATIO_SIMPLE.map(([left, right]) => {
        const divisor = gcd(left, right);
        if (divisor === 1) throw new Error(`Already simple: ${left}:${right}`);
        const answer = `${left / divisor}:${right / divisor}`;
        return spec(
            `Which ratio is ${left}:${right} in its simplest form?`,
            answer,
            uniqueChoices(answer, [
                `${left}:${right}`,
                `${right / divisor}:${left / divisor}`,
                `${left / divisor}:${right}`,
                `${left / divisor + 1}:${right / divisor}`,
            ]),
            "Divide both numbers in the ratio by the same number until you cannot do it any more.",
            `${left}:${right} = ${answer}. Both numbers can be divided by ${divisor}.`,
        );
    });
}

const EQUATIONS = [
    [2, 3, 11], [2, 1, 9], [3, 1, 13], [3, 2, 14], [2, 5, 15], [4, 1, 17],
    [2, 4, 12], [5, 2, 17], [3, 4, 19], [4, 3, 23], [2, 7, 17], [3, 5, 20],
    [6, 1, 19], [4, 2, 18],
];

function equationPool() {
    return EQUATIONS.map(([mult, add, total]) => {
        if ((total - add) % mult !== 0) throw new Error(`Equation does not land on a whole number: ${mult}n + ${add} = ${total}`);
        const answer = (total - add) / mult;
        const undone = total - add;
        const extras = [undone, add, mult, answer + 1, answer - 1, total];
        if (total % mult === 0) extras.push(total / mult);
        return spec(
            `What is n if ${mult}n + ${add} = ${total}?`,
            answer,
            numberChoices(answer, extras),
            "Undo the addition first, then undo the multiplication.",
            `${total} − ${add} = ${undone}. Then ${undone} ÷ ${mult} = ${answer}. Check: ${mult} × ${answer} + ${add} = ${total}.`,
        );
    });
}

const SHARES = [
    [15, 50], [20, 80], [10, 40], [8, 40], [12, 40], [9, 30], [6, 30], [12, 60],
    [18, 60], [7, 20], [16, 40], [24, 80], [9, 50], [21, 70], [15, 60], [12, 48],
];

function sharePool() {
    return SHARES.map(([part, whole]) => {
        if ((part * 100) % whole !== 0) throw new Error(`Share is not a whole percent: ${part} of ${whole}`);
        const answer = (part * 100) / whole;
        return spec(
            `${part} out of ${whole} is what percentage?`,
            `${answer}%`,
            uniqueChoices(`${answer}%`, [`${part}%`, `${whole}%`, `${answer + 5}%`, `${answer + 10}%`, `${Math.max(1, answer - 5)}%`]),
            "A percentage is the amount out of 100. Divide the part by the whole, then multiply by 100.",
            `${part} out of ${whole} is ${answer}%. ${part} ÷ ${whole} × 100 = ${answer}.`,
        );
    });
}

export const upperMathsPools = {
    "fraction-of": fractionOfPool,
    equivalent: equivalentPool,
    decimals: decimalPool,
    percent: percentPool,
    ratio: ratioPool,
    negative: negativePool,
    algebra: algebraPool,
    "add-fractions": addFractionPool,
    "percent-change": percentChangePool,
    brackets: bracketPool,
    "across-zero": acrossZeroPool,
    "multiply-fractions": multiplyFractionPool,
    "simplify-ratio": simplifyRatioPool,
    equations: equationPool,
    "percent-share": sharePool,
};

const built = new Map();

const TYPED_EXTRAS = {
    "fraction-of": [
        { type: "typed", text: "Type the value of 3/4 of 20.", correct: "15", input: "numeric", hint: "Divide by the bottom number, then multiply by the top number.", explanation: "20 ÷ 4 = 5, then 5 × 3 = 15." },
        { type: "typed", text: "Type the value of 2/5 of 30.", correct: "12", input: "numeric", hint: "Find one fifth first, then take two of those shares.", explanation: "30 ÷ 5 = 6, then 6 × 2 = 12." },
    ],
    decimals: [
        { type: "typed", text: "Type the value of 1.4 + 0.5.", correct: "1.9", input: "decimal", hint: "Line up the decimal points before you add.", explanation: "1.4 + 0.5 = 1.9." },
        { type: "typed", text: "Type the digit in the hundredths place in 3.47.", correct: "7", input: "numeric", hint: "The hundredths digit is the second digit after the point.", explanation: "In 3.47 the hundredths digit is 7." },
    ],
    percent: [
        { type: "typed", text: "Type 10% of 90.", correct: "9", input: "numeric", hint: "10% is one tenth of the amount.", explanation: "10% of 90 is 9." },
        { type: "typed", text: "Type 50% of 36.", correct: "18", input: "numeric", hint: "50% is a half of the amount.", explanation: "Half of 36 is 18." },
    ],
    algebra: [
        { type: "typed", text: "n stands for 4. Type the value of 3n + 2.", correct: "14", input: "numeric", hint: "Replace n with 4, then multiply before you add.", explanation: "3 × 4 = 12, then 12 + 2 = 14." },
    ],
    "add-fractions": [
        { type: "typed", text: "Type 1/4 + 1/4 as a simplified fraction.", correct: "1/2", input: "text", accept: ["2/4"], hint: "The bottoms match, so add the tops and simplify.", explanation: "1/4 + 1/4 = 2/4, which simplifies to 1/2." },
    ],
    equations: [
        { type: "typed", text: "Type n if 3n + 2 = 14.", correct: "4", input: "numeric", hint: "Undo the addition first, then divide.", explanation: "14 - 2 = 12, and 12 ÷ 3 = 4." },
    ],
    "percent-share": [
        { type: "typed", text: "Type the percentage: 3 out of 12.", correct: "25%", input: "text", accept: ["25"], hint: "Divide the part by the whole, then multiply by 100.", explanation: "3 ÷ 12 × 100 = 25%." },
    ],
};

export function upperMathsPool(id) {
    const build = upperMathsPools[id];
    if (!build) throw new Error(`No upper maths pool: ${id}`);
    if (!built.has(id)) built.set(id, [...build(), ...(TYPED_EXTRAS[id] || [])]);
    return built.get(id);
}
