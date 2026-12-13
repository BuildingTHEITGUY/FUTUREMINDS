// Hands-on question banks. Each skill mixes a concrete model with a few
// multiple-choice questions, so a round is not only one kind of answer.

function line(text, fields) {
    return {
        type: "number-line",
        hint: "Count the jumps from the start of the line. Each jump is one step.",
        explanation: `The marker belongs on ${fields.label}. That is the place the question asked for.`,
        start: 0,
        ...fields,
        text,
    };
}

function blocks(text, fields) {
    return {
        ...fields,
        type: "base-ten",
        hint: "A ten is a stick of 10 ones. A hundred is 10 tens.",
        explanation: `The blocks should show ${fields.explanation}.`,
        text,
    };
}

function bar(text, fields) {
    return {
        type: "bar-model",
        hint: "The parts sit inside the whole bar. Count one part, then the rest.",
        max: 12,
        start: 0,
        ...fields,
        text,
    };
}

function fraction(text, fields) {
    return {
        type: "fraction-bar",
        hint: "Each part of the bar is the same size. Shade only the parts you need.",
        explanation: fields.explanation,
        ...fields,
        text,
    };
}

function order(text, words) {
    return {
        type: "drag-word",
        mode: "order",
        words,
        hint: "Start with the capital letter. The word with the stop comes last.",
        explanation: `The sentence is "${words.join(" ")}"`,
        text,
    };
}

function gap(text, fields) {
    return {
        type: "drag-word",
        mode: "gap",
        hint: "Read the whole sentence, then try the word that makes sense.",
        explanation: `The sentence is "${fields.sentence}"`,
        ...fields,
        text,
    };
}

function tap(text, mode, tokens, answer) {
    const word = tokens.find((token) => token.id === answer).text;
    return {
        type: "tap-word",
        mode,
        tokens,
        answer,
        hint: "Read each word. The one you need does a special job in the sentence.",
        explanation: `The word to choose is "${word}".`,
        text,
    };
}

function mc(text, correct, options, hint, explanation) {
    return { text, correct: String(correct), options: options.map(String), hint, explanation };
}

const bag = {
    hundreds: 0,
    tens: 0,
    ones: 0,
};

function places(hundreds, tens, ones) {
    return { hundreds, tens, ones };
}

export const handsOnPools = {
    "num-y1-line-whole": () => [
        line("Put the marker on 3 on the number line from 0 to 10.", { demo: true, style: "integer", denom: 1, min: 0, max: 10, step: 1, target: 3, label: "3" }),
        line("Put the marker on 5 on the number line from 0 to 10.", { style: "integer", denom: 1, min: 0, max: 10, step: 1, target: 5, label: "5" }),
        line("Put the marker on 8 on the number line from 0 to 10.", { style: "integer", denom: 1, min: 0, max: 10, step: 1, target: 8, label: "8" }),
        line("Put the marker on 2 on the number line from 0 to 10.", { style: "integer", denom: 1, min: 0, max: 10, step: 1, target: 2, label: "2" }),
        mc("On a number line from 0 to 10, which number is one jump to the right of 4?", "5", ["5", "4", "3", "6"], "A jump to the right goes to the next number.", "4 and one more is 5."),
        mc("On a number line from 0 to 10, which number is one jump to the left of 6?", "5", ["5", "6", "7", "4"], "A jump to the left goes to the number just before.", "6 with one taken away is 5."),
    ],
    "num-y2-line-twenty": () => [
        line("Put the marker on 11 on the number line from 0 to 20.", { style: "integer", denom: 1, min: 0, max: 20, step: 1, target: 11, label: "11" }),
        line("Put the marker on 14 on the number line from 0 to 20.", { style: "integer", denom: 1, min: 0, max: 20, step: 1, target: 14, label: "14" }),
        line("Put the marker on 18 on the number line from 0 to 20.", { style: "integer", denom: 1, min: 0, max: 20, step: 1, target: 18, label: "18" }),
        line("Put the marker on 20 on the number line from 0 to 20.", { style: "integer", denom: 1, min: 0, max: 20, step: 1, target: 20, label: "20" }),
        mc("On a number line from 0 to 20, which number is one jump to the right of 12?", "13", ["13", "12", "14", "11"], "Move one step toward the higher numbers.", "12 and one more is 13."),
        mc("On a number line from 0 to 20, which number is one jump to the left of 16?", "15", ["15", "16", "17", "14"], "Move one step toward zero.", "16 with one taken away is 15."),
    ],
    "num-y3-line-fraction": () => [
        line("Put the marker on 1/4 on the number line from 0 to 1.", { style: "fraction", denom: 4, min: 0, max: 4, step: 1, target: 1, label: "1/4" }),
        line("Put the marker on 3/4 on the number line from 0 to 1.", { style: "fraction", denom: 4, min: 0, max: 4, step: 1, target: 3, label: "3/4" }),
        line("Put the marker on 1/2 on the halves line from 0 to 1.", { style: "fraction", denom: 2, min: 0, max: 2, step: 1, target: 1, label: "1/2" }),
        line("Put the marker on 1 1/2 on the number line from 0 to 2.", { style: "fraction", denom: 2, min: 0, max: 4, step: 1, target: 3, label: "1 1/2" }),
        mc("Which mark is halfway between 0 and 1 on a number line?", "1/2", ["1/2", "1/4", "1", "0"], "Halfway means the middle of the line.", "The middle of 0 and 1 is 1/2."),
        mc("Which fraction is one quarter past 1/2 on a number line from 0 to 1?", "3/4", ["3/4", "1/2", "1/4", "1"], "Add one quarter to a half.", "1/2 and 1/4 make 3/4."),
    ],
    "num-y4-line-tenth": () => [
        line("Put the marker on 0.2 on the tenths line from 0 to 1.", { style: "decimal", denom: 10, min: 0, max: 10, step: 1, target: 2, label: "0.2" }),
        line("Put the marker on 0.4 on the tenths line from 0 to 1.", { style: "decimal", denom: 10, min: 0, max: 10, step: 1, target: 4, label: "0.4" }),
        line("Put the marker on 0.7 on the tenths line from 0 to 1.", { style: "decimal", denom: 10, min: 0, max: 10, step: 1, target: 7, label: "0.7" }),
        line("Put the marker on 0.9 on the tenths line from 0 to 1.", { style: "decimal", denom: 10, min: 0, max: 10, step: 1, target: 9, label: "0.9" }),
        mc("Which decimal is one tenth more than 0.4?", "0.5", ["0.5", "0.4", "0.6", "0.3"], "One tenth more moves you one small jump up.", "0.4 and 0.1 is 0.5."),
        mc("Which decimal is one tenth less than 0.8?", "0.7", ["0.7", "0.8", "0.9", "0.6"], "One tenth less moves you one small jump down.", "0.8 take away 0.1 is 0.7."),
    ],
    "num-y6-line-negative": () => [
        line("Put the marker on -2 on the number line from -5 to 5.", { style: "integer", denom: 1, min: -5, max: 5, step: 1, start: 1, target: -2, label: "-2" }),
        line("Put the marker on -4 on the number line from -5 to 5.", { style: "integer", denom: 1, min: -5, max: 5, step: 1, start: 1, target: -4, label: "-4" }),
        line("Put the marker on 0 on the number line from -5 to 5.", { style: "integer", denom: 1, min: -5, max: 5, step: 1, start: 2, target: 0, label: "0" }),
        line("Put the marker on -5 on the number line from -5 to 5.", { style: "integer", denom: 1, min: -5, max: 5, step: 1, start: 1, target: -5, label: "-5" }),
        mc("Which number is one step warmer than -3?", "-2", ["-2", "-3", "-4", "-1"], "Warmer moves toward the positive numbers.", "One step above -3 is -2."),
        mc("Which number is one step colder than -2?", "-3", ["-3", "-2", "-1", "-4"], "Colder moves further below zero.", "One step below -2 is -3."),
    ],
    "num-y1-blocks-teen": () => [
        blocks("Build 12 with tens and ones.", { demo: true, mode: "value", start: places(0, 0, 0), target: places(0, 1, 2), max: places(0, 9, 9), hintPlace: "tens", explanation: "1 ten and 2 ones" }),
        blocks("Build 15 with tens and ones.", { mode: "value", start: { ...bag }, target: places(0, 1, 5), max: places(0, 9, 9), hintPlace: "tens", explanation: "1 ten and 5 ones" }),
        blocks("Build 18 with tens and ones.", { mode: "value", start: { ...bag }, target: places(0, 1, 8), max: places(0, 9, 9), hintPlace: "tens", explanation: "1 ten and 8 ones" }),
        blocks("Build 11 with tens and ones.", { mode: "value", start: { ...bag }, target: places(0, 1, 1), max: places(0, 9, 9), hintPlace: "tens", explanation: "1 ten and 1 one" }),
        mc("What number is 1 ten and 2 ones?", "12", ["12", "21", "3", "11"], "A ten is worth 10, then add the ones.", "10 and 2 make 12."),
        mc("What number is 2 tens and 0 ones?", "20", ["20", "2", "12", "30"], "Two tens and no extra ones.", "2 tens make 20."),
    ],
    "num-y2-blocks-build": () => [
        blocks("Build 23 with tens and ones blocks.", { mode: "value", start: { ...bag }, target: places(0, 2, 3), max: places(0, 9, 9), hintPlace: "tens", explanation: "2 tens and 3 ones" }),
        blocks("Build 40 with tens and ones blocks.", { mode: "value", start: { ...bag }, target: places(0, 4, 0), max: places(0, 9, 9), hintPlace: "tens", explanation: "4 tens and 0 ones" }),
        blocks("Build 57 with tens and ones blocks.", { mode: "value", start: { ...bag }, target: places(0, 5, 7), max: places(0, 9, 9), hintPlace: "tens", explanation: "5 tens and 7 ones" }),
        blocks("Build 64 with tens and ones blocks.", { mode: "value", start: { ...bag }, target: places(0, 6, 4), max: places(0, 9, 9), hintPlace: "tens", explanation: "6 tens and 4 ones" }),
        mc("What number is 4 tens and 6 ones?", "46", ["46", "64", "10", "406"], "Tens come first in a two-digit number.", "40 and 6 make 46."),
        mc("What number is 3 tens and 1 one?", "31", ["31", "13", "4", "301"], "Three tens make 30, then add the one.", "30 and 1 make 31."),
    ],
    "num-y2-blocks-trade": () => [
        blocks("You have 14 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(0, 0, 14), target: places(0, 1, 4), max: places(0, 9, 19), hintPlace: "ones", explanation: "1 ten and 4 ones" }),
        blocks("You have 16 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(0, 0, 16), target: places(0, 1, 6), max: places(0, 9, 19), hintPlace: "ones", explanation: "1 ten and 6 ones" }),
        blocks("You have 1 ten and 12 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(0, 1, 12), target: places(0, 2, 2), max: places(0, 9, 19), hintPlace: "ones", explanation: "2 tens and 2 ones" }),
        blocks("You have 2 tens and 11 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(0, 2, 11), target: places(0, 3, 1), max: places(0, 9, 19), hintPlace: "ones", explanation: "3 tens and 1 one" }),
        mc("10 ones trade for how many tens?", "1", ["1", "10", "0", "2"], "A full stick of ones becomes one ten.", "10 ones make 1 ten."),
        mc("1 ten broken apart makes how many ones?", "10", ["10", "1", "9", "2"], "Breaking a ten gives the ones back.", "1 ten is the same as 10 ones."),
    ],
    "num-y3-blocks-hundred": () => [
        blocks("Build 120 with hundreds, tens and ones.", { mode: "value", start: { ...bag }, target: places(1, 2, 0), max: places(9, 9, 9), hintPlace: "hundreds", explanation: "1 hundred and 2 tens" }),
        blocks("Build 205 with hundreds, tens and ones.", { mode: "value", start: { ...bag }, target: places(2, 0, 5), max: places(9, 9, 9), hintPlace: "hundreds", explanation: "2 hundreds and 5 ones" }),
        blocks("Build 340 with hundreds, tens and ones.", { mode: "value", start: { ...bag }, target: places(3, 4, 0), max: places(9, 9, 9), hintPlace: "hundreds", explanation: "3 hundreds and 4 tens" }),
        blocks("Build 406 with hundreds, tens and ones.", { mode: "value", start: { ...bag }, target: places(4, 0, 6), max: places(9, 9, 9), hintPlace: "hundreds", explanation: "4 hundreds and 6 ones" }),
        mc("What number is 3 hundreds and 4 tens?", "340", ["340", "34", "304", "430"], "Hundreds, then tens, then ones.", "300 and 40 make 340."),
        mc("What number is 2 hundreds and 5 ones?", "205", ["205", "25", "250", "520"], "The tens place stays empty, so it is 0.", "200 and 5 make 205."),
    ],
    "num-y3-blocks-trade": () => [
        blocks("You have 12 tens. Trade so each place has 9 or fewer.", { mode: "places", start: places(0, 12, 0), target: places(1, 2, 0), max: places(9, 19, 9), hintPlace: "tens", explanation: "1 hundred and 2 tens" }),
        blocks("You have 1 hundred, 11 tens and 3 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(1, 11, 3), target: places(2, 1, 3), max: places(9, 19, 9), hintPlace: "tens", explanation: "2 hundreds, 1 ten and 3 ones" }),
        blocks("You have 15 tens and 2 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(0, 15, 2), target: places(1, 5, 2), max: places(9, 19, 9), hintPlace: "tens", explanation: "1 hundred, 5 tens and 2 ones" }),
        blocks("You have 2 hundreds, 10 tens and 4 ones. Trade so each place has 9 or fewer.", { mode: "places", start: places(2, 10, 4), target: places(3, 0, 4), max: places(9, 19, 9), hintPlace: "tens", explanation: "3 hundreds and 4 ones" }),
        mc("10 tens trade for how many hundreds?", "1", ["1", "10", "100", "0"], "Ten tens make one hundred.", "10 tens are the same as 1 hundred."),
        mc("1 hundred broken apart makes how many tens?", "10", ["10", "100", "1", "9"], "A hundred flat is 10 ten-sticks.", "1 hundred is the same as 10 tens."),
    ],
    "num-y1-bar-whole": () => [
        bar("The bar shows 2 red and 3 green. How long is the whole bar?", { demo: true, model: "part-whole", unknown: "whole", wholeLabel: "apples", parts: [{ label: "red", value: 2 }, { label: "green", value: 3 }], answer: 5, explanation: "2 and 3 make 5, so the whole bar is 5." }),
        bar("The bar shows 4 red and 1 green. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "apples", parts: [{ label: "red", value: 4 }, { label: "green", value: 1 }], answer: 5, explanation: "4 and 1 make 5, so the whole bar is 5." }),
        bar("The bar shows 3 red and 3 green. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "apples", parts: [{ label: "red", value: 3 }, { label: "green", value: 3 }], answer: 6, explanation: "3 and 3 make 6, so the whole bar is 6." }),
        bar("The bar shows 2 blue and 6 yellow. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "blocks", parts: [{ label: "blue", value: 2 }, { label: "yellow", value: 6 }], answer: 8, explanation: "2 and 6 make 8, so the whole bar is 8." }),
        mc("A bar has parts of 2 and 3. What is the whole?", "5", ["5", "6", "1", "23"], "Add the two parts.", "2 and 3 make 5."),
        mc("A bar has parts of 4 and 4. What is the whole?", "8", ["8", "4", "0", "44"], "Both parts are the same length.", "4 and 4 make 8."),
    ],
    "num-y2-bar-missing": () => [
        bar("The whole bar is 9. One part is 4. How long is the other part?", { model: "part-whole", unknown: "part", whole: 9, parts: [{ label: "known", value: 4 }, { label: "other", value: null }], answer: 5, explanation: "9 take away 4 is 5, so the other part is 5." }),
        bar("The whole bar is 8. One part is 3. How long is the other part?", { model: "part-whole", unknown: "part", whole: 8, parts: [{ label: "known", value: 3 }, { label: "other", value: null }], answer: 5, explanation: "8 take away 3 is 5, so the other part is 5." }),
        bar("The whole bar is 10. One part is 6. How long is the other part?", { model: "part-whole", unknown: "part", whole: 10, parts: [{ label: "known", value: 6 }, { label: "other", value: null }], answer: 4, explanation: "10 take away 6 is 4, so the other part is 4." }),
        bar("The whole bar is 7. One part is 2. How long is the other part?", { model: "part-whole", unknown: "part", whole: 7, parts: [{ label: "known", value: 2 }, { label: "other", value: null }], answer: 5, explanation: "7 take away 2 is 5, so the other part is 5." }),
        mc("The whole bar is 9 and one part is 4. What is the other part?", "5", ["5", "9", "4", "13"], "Take the known part away from the whole.", "9 take away 4 is 5."),
        mc("The whole bar is 8 and one part is 5. What is the other part?", "3", ["3", "8", "5", "13"], "The missing part is what is left.", "8 take away 5 is 3."),
    ],
    "num-y2-bar-compare": () => [
        bar("Noor has 4 pens. Samir has 3 more pens than Noor. How many pens does Samir have?", { model: "comparison", left: { label: "Noor", value: 4 }, right: { label: "Samir" }, relation: "more", difference: 3, answer: 7, explanation: "4 and 3 more is 7, so Samir has 7 pens." }),
        bar("Hana has 5 books. Mateo has 2 more books than Hana. How many books does Mateo have?", { model: "comparison", left: { label: "Hana", value: 5 }, right: { label: "Mateo" }, relation: "more", difference: 2, answer: 7, explanation: "5 and 2 more is 7, so Mateo has 7 books." }),
        bar("Amira has 2 cups. Yusuf has 4 more cups than Amira. How many cups does Yusuf have?", { model: "comparison", left: { label: "Amira", value: 2 }, right: { label: "Yusuf" }, relation: "more", difference: 4, answer: 6, explanation: "2 and 4 more is 6, so Yusuf has 6 cups." }),
        bar("Priya has 6 cards. Noor has 3 more cards than Priya. How many cards does Noor have?", { model: "comparison", left: { label: "Priya", value: 6 }, right: { label: "Noor" }, relation: "more", difference: 3, answer: 9, explanation: "6 and 3 more is 9, so Noor has 9 cards." }),
        mc("Samir has 5 stickers. Noor has 3 more stickers than Samir. How many does Noor have?", "8", ["8", "5", "3", "2"], "Start from Samir's stickers and add the extra.", "5 and 3 more is 8."),
        mc("Hana has 6 pencils. Mateo has 2 fewer pencils than Hana. How many does Mateo have?", "4", ["4", "6", "8", "2"], "Fewer means take away.", "6 take away 2 is 4."),
    ],
    "num-y3-bar-more": () => [
        bar("Noor has 4 shells. She has 3 more than yesterday. How many shells does she have now? Set Noor's bar.", { model: "comparison", left: { label: "Yesterday", value: 4 }, right: { label: "Noor" }, relation: "more", difference: 3, answer: 7, explanation: "4 and 3 more is 7 shells now." }),
        bar("Samir has 5 marbles. He finds 3 more. How many marbles does he have now? Set Samir's bar.", { model: "comparison", left: { label: "Before", value: 5 }, right: { label: "Samir" }, relation: "more", difference: 3, answer: 8, explanation: "5 and 3 more is 8 marbles." }),
        bar("Amira counted 2 birds, then 3 more landed. How many birds are there now? Set the birds bar.", { model: "comparison", left: { label: "First", value: 2 }, right: { label: "Birds" }, relation: "more", difference: 3, answer: 5, explanation: "2 and 3 more is 5 birds." }),
        bar("Yusuf has 6 stamps. He is given 3 more. How many stamps does he have? Set Yusuf's bar.", { model: "comparison", left: { label: "Had", value: 6 }, right: { label: "Yusuf" }, relation: "more", difference: 3, answer: 9, explanation: "6 and 3 more is 9 stamps." }),
        mc("What is 3 more than 4?", "7", ["7", "4", "3", "1"], "More than means add.", "4 and 3 is 7."),
        mc("What is 3 more than 6?", "9", ["9", "6", "3", "8"], "Start at 6 and count on 3.", "6 and 3 is 9."),
    ],
    "num-y4-bar-split": () => [
        bar("A picnic bar shows 5 sandwiches and 4 apples. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "picnic", parts: [{ label: "sandwiches", value: 5 }, { label: "apples", value: 4 }], answer: 9, explanation: "5 and 4 make 9, so the whole picnic bar is 9." }),
        bar("A team bar shows 3 goals and 4 saves. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "team", parts: [{ label: "goals", value: 3 }, { label: "saves", value: 4 }], answer: 7, explanation: "3 and 4 make 7, so the whole team bar is 7." }),
        bar("A garden bar shows 6 red flowers and 2 yellow flowers. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "flowers", parts: [{ label: "red", value: 6 }, { label: "yellow", value: 2 }], answer: 8, explanation: "6 and 2 make 8, so the whole flower bar is 8." }),
        bar("A class bar shows 4 rulers and 4 pencils. How long is the whole bar?", { model: "part-whole", unknown: "whole", wholeLabel: "tools", parts: [{ label: "rulers", value: 4 }, { label: "pencils", value: 4 }], answer: 8, explanation: "4 and 4 make 8, so the whole tools bar is 8." }),
        mc("A bar shows 5 sandwiches and 4 apples. What is the whole?", "9", ["9", "5", "4", "1"], "Add the two parts of the picnic.", "5 and 4 make 9."),
        mc("A bar shows 6 red flowers and 2 yellow flowers. What is the whole?", "8", ["8", "6", "2", "4"], "Add the red flowers and the yellow flowers.", "6 and 2 make 8."),
    ],
    "num-y2-shade-parts": () => [
        fraction("Shade 2 of the 4 equal parts.", { demo: true, mode: "shade", numerator: 2, denominator: 4, explanation: "2 of the 4 equal parts should be shaded." }),
        fraction("Shade 2 of the 3 equal parts.", { mode: "shade", numerator: 2, denominator: 3, explanation: "2 of the 3 equal parts should be shaded." }),
        fraction("Shade 3 of the 4 equal parts.", { mode: "shade", numerator: 3, denominator: 4, explanation: "3 of the 4 equal parts should be shaded." }),
        fraction("Shade 3 of the 5 equal parts.", { mode: "shade", numerator: 3, denominator: 5, explanation: "3 of the 5 equal parts should be shaded." }),
        mc("How many parts should you shade to show 1/2 of a bar split into 4?", "2", ["2", "1", "4", "3"], "A half of 4 equal parts is 2 parts.", "Half of 4 is 2."),
        mc("How many parts should you shade to show 1/2 of a bar split into 6?", "3", ["3", "1", "2", "6"], "A half of 6 equal parts is 3 parts.", "Half of 6 is 3."),
    ],
    "num-y3-shade-more": () => [
        fraction("Shade 2 parts of this bar. It has 5 equal parts.", { mode: "shade", numerator: 2, denominator: 5, explanation: "2 of the 5 equal parts should be shaded." }),
        fraction("Shade 3 parts of this bar. It has 6 equal parts.", { mode: "shade", numerator: 3, denominator: 6, explanation: "3 of the 6 equal parts should be shaded." }),
        fraction("Shade 4 parts of this bar. It has 6 equal parts.", { mode: "shade", numerator: 4, denominator: 6, explanation: "4 of the 6 equal parts should be shaded." }),
        fraction("Shade 5 parts of this bar. It has 8 equal parts.", { mode: "shade", numerator: 5, denominator: 8, explanation: "5 of the 8 equal parts should be shaded." }),
        mc("A bar has 5 equal parts. How many do you shade to show 2/5?", "2", ["2", "5", "3", "1"], "The top number tells you how many parts to shade.", "2/5 means shade 2 of the 5 parts."),
        mc("A bar has 6 equal parts. How many do you shade to show 4/6?", "4", ["4", "6", "2", "5"], "Shade the top number of parts.", "4/6 means shade 4 of the 6 parts."),
    ],
    "num-y4-bar-equivalent": () => [
        fraction("The top bar shows 1/2. Shade the bar of 4 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 1, denominator: 2 }, numerator: 2, denominator: 4, explanation: "1/2 is the same amount as 2/4, so shade 2 parts." }),
        fraction("The top bar shows 1/2. Shade the bar of 6 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 1, denominator: 2 }, numerator: 3, denominator: 6, explanation: "1/2 is the same amount as 3/6, so shade 3 parts." }),
        fraction("The top bar shows 1/3. Shade the bar of 6 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 1, denominator: 3 }, numerator: 2, denominator: 6, explanation: "1/3 is the same amount as 2/6, so shade 2 parts." }),
        fraction("The top bar shows 3/4. Shade the bar of 8 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 3, denominator: 4 }, numerator: 6, denominator: 8, explanation: "3/4 is the same amount as 6/8, so shade 6 parts." }),
        mc("Which fraction shows the same amount as 1/2 on a bar of 4 parts?", "2/4", ["2/4", "1/4", "3/4", "4/4"], "The same amount can use more, smaller parts.", "Half of 4 parts is 2, so 2/4."),
        mc("Which fraction shows the same amount as 1/3 on a bar of 6 parts?", "2/6", ["2/6", "1/6", "3/6", "4/6"], "Each third becomes two of the smaller parts.", "1/3 of 6 parts is 2, so 2/6."),
    ],
    "num-y5-bar-compare": () => [
        fraction("Which bar is more, 1/2 or 1/3? Tap the larger one.", { mode: "compare", bars: [{ id: "left", numerator: 1, denominator: 2 }, { id: "right", numerator: 1, denominator: 3 }], answer: "left", explanation: "1/2 is more than 1/3 because the parts are larger." }),
        fraction("Which bar is more, 1/4 or 3/4? Tap the larger one.", { mode: "compare", bars: [{ id: "left", numerator: 1, denominator: 4 }, { id: "right", numerator: 3, denominator: 4 }], answer: "right", explanation: "3/4 shades more of the bar than 1/4." }),
        fraction("Which bar is more, 2/5 or 4/5? Tap the larger one.", { mode: "compare", bars: [{ id: "left", numerator: 2, denominator: 5 }, { id: "right", numerator: 4, denominator: 5 }], answer: "right", explanation: "4/5 shades more equal parts than 2/5." }),
        fraction("Which bar is more, 5/6 or 1/6? Tap the larger one.", { mode: "compare", bars: [{ id: "left", numerator: 5, denominator: 6 }, { id: "right", numerator: 1, denominator: 6 }], answer: "left", explanation: "5/6 shades more equal parts than 1/6." }),
        mc("Which fraction is larger, 1/2 or 1/3?", "1/2", ["1/2", "1/3", "1/4", "1/5"], "When the tops match, the smaller bottom is the larger piece.", "1/2 is larger than 1/3."),
        mc("Which fraction is larger, 2/5 or 4/5?", "4/5", ["4/5", "2/5", "1/5", "3/5"], "The bottoms match, so compare how many parts are shaded.", "4 parts is more than 2 parts."),
    ],
    "num-y6-bar-equivalent": () => [
        fraction("The top bar shows 1/2. Shade the bar of 8 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 1, denominator: 2 }, numerator: 4, denominator: 8, explanation: "1/2 is the same amount as 4/8, so shade 4 parts." }),
        fraction("The top bar shows 1/4. Shade the bar of 8 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 1, denominator: 4 }, numerator: 2, denominator: 8, explanation: "1/4 is the same amount as 2/8, so shade 2 parts." }),
        fraction("The top bar shows 2/5. Shade the bar of 10 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 2, denominator: 5 }, numerator: 4, denominator: 10, explanation: "2/5 is the same amount as 4/10, so shade 4 parts." }),
        fraction("The top bar shows 3/5. Shade the bar of 10 equal parts so it shows the same amount.", { mode: "equivalent", given: { numerator: 3, denominator: 5 }, numerator: 6, denominator: 10, explanation: "3/5 is the same amount as 6/10, so shade 6 parts." }),
        mc("Which fraction shows the same amount as 1/2 on a bar of 10 parts?", "5/10", ["5/10", "1/10", "2/10", "8/10"], "Half of 10 equal parts is 5 parts.", "1/2 is the same amount as 5/10."),
        mc("Which fraction shows the same amount as 1/4 on a bar of 8 parts?", "2/8", ["2/8", "1/8", "4/8", "6/8"], "One quarter of 8 is 2.", "1/4 is the same amount as 2/8."),
    ],
    "lit-y1-order-words": () => [
        { ...order("Build the sentence about a cat that sat.", ["The", "cat", "sat."]), demo: true },
        order("Build the sentence about a dog that ran.", ["A", "dog", "ran."]),
        order("Build the sentence about a bird that flew.", ["The", "bird", "flew."]),
        order("Build the sentence about Noor and her pens.", ["Noor", "has", "pens."]),
        mc("Which sentence about a cat is in the right order?", "The cat sat.", ["The cat sat.", "Sat the cat.", "Cat sat the.", "The sat cat."], "The naming word comes before what it did.", "The cat sat. starts with a capital and ends with a stop."),
        mc("Which sentence about a dog is in the right order?", "A dog ran.", ["A dog ran.", "Ran a dog.", "Dog ran a.", "A ran dog."], "Start with the capital letter.", "A dog ran. is the sentence that makes sense."),
    ],
    "lit-y2-order-words": () => [
        order("Build the longer sentence about a small cat.", ["The", "small", "cat", "sat."]),
        order("Build the longer sentence about Noor and Samir sharing.", ["Noor", "and", "Samir", "share."]),
        order("Build the longer sentence about Amira running to school.", ["Amira", "runs", "to", "school."]),
        order("Build the longer sentence about Mateo keeping the ball.", ["Mateo", "keeps", "the", "ball."]),
        mc("Which longer sentence about a cat is in the right order?", "The small cat sat.", ["The small cat sat.", "Small the cat sat.", "Cat small the sat.", "Sat the small cat."], "The describing word sits next to the cat.", "The small cat sat. puts the words in sentence order."),
        mc("Which longer sentence about school is in the right order?", "Amira runs to school.", ["Amira runs to school.", "Runs Amira school to.", "School to runs Amira.", "To school Amira runs."], "The name comes first, then the action.", "Amira runs to school. tells who did what."),
    ],
    "lit-y2-gap-word": () => [
        gap("Drop a word into the gap: The ____ sat down.", { lead: "The", tail: "sat down.", choices: ["cat", "blue", "ran"], answer: "cat", sentence: "The cat sat down." }),
        gap("Drop a word into the gap: She ____ the ball.", { lead: "She", tail: "the ball.", choices: ["kicked", "blue", "happy"], answer: "kicked", sentence: "She kicked the ball." }),
        gap("Drop a word into the gap: The ____ is red.", { lead: "The", tail: "is red.", choices: ["hat", "ran", "quickly"], answer: "hat", sentence: "The hat is red." }),
        gap("Drop a word into the gap: We ____ the song.", { lead: "We", tail: "the song.", choices: ["sang", "blue", "cat"], answer: "sang", sentence: "We sang the song." }),
        mc("Which word fits the gap: The ____ sat down.", "cat", ["cat", "blue", "ran", "quickly"], "The gap needs a naming word.", "The cat sat down. uses cat in the gap."),
        mc("Which word fits the gap: She ____ the ball.", "kicked", ["kicked", "blue", "happy", "cat"], "The gap needs the action.", "She kicked the ball. uses kicked in the gap."),
    ],
    "lit-y3-gap-link": () => [
        gap("Drop the joining word into the gap: I stayed inside ____ it rained.", { lead: "I stayed inside", tail: "it rained.", choices: ["because", "cat", "blue"], answer: "because", sentence: "I stayed inside because it rained." }),
        gap("Drop the joining word into the gap: We ran ____ the bell rang.", { lead: "We ran", tail: "the bell rang.", choices: ["until", "hat", "blue"], answer: "until", sentence: "We ran until the bell rang." }),
        gap("Drop the joining word into the gap: Priya walked ____ her friend.", { lead: "Priya walked", tail: "her friend.", choices: ["with", "ran", "blue"], answer: "with", sentence: "Priya walked with her friend." }),
        gap("Drop the joining word into the gap: We ate lunch ____ the game.", { lead: "We ate lunch", tail: "the game.", choices: ["after", "cat", "happy"], answer: "after", sentence: "We ate lunch after the game." }),
        mc("Which word joins the reason: I stayed inside ____ it rained.", "because", ["because", "cat", "blue", "hat"], "The second part tells why.", "Because joins the rain to the reason they stayed in."),
        mc("Which word shows the time link: We ate lunch ____ the game.", "after", ["after", "cat", "happy", "blue"], "The game happened, then lunch.", "After tells you the lunch came later."),
    ],
    "lit-y4-order-clause": () => [
        order("Build the sentence that starts when the bell rang.", ["When", "the", "bell", "rang,", "we", "lined", "up."]),
        order("Build the sentence that starts if it rains.", ["If", "it", "rains,", "we", "stay", "inside."]),
        order("Build the sentence that starts after lunch.", ["After", "lunch,", "Mateo", "read", "quietly."]),
        order("Build the sentence about what Hana said.", ["Hana", "said", "that", "she", "was", "tired."]),
        mc("Which sentence uses when to start a clause?", "When the bell rang, we lined up.", ["When the bell rang, we lined up.", "The bell when rang we lined.", "Lined we up when bell.", "Bell rang when the up."], "When the bell rang is the opening clause.", "When the bell rang, we lined up. keeps the clause together."),
        mc("Which sentence uses that to report speech?", "Hana said that she was tired.", ["Hana said that she was tired.", "Said Hana tired that she.", "That tired Hana said she.", "She that said Hana tired."], "That links what Hana said.", "Hana said that she was tired. reports her words."),
    ],
    "lit-y1-tap-noun": () => [
        { ...tap("Tap the noun that names an animal: The cat sat.", "noun", [{ id: "the", text: "The" }, { id: "cat", text: "cat" }, { id: "sat", text: "sat" }], "cat"), demo: true },
        tap("Tap the noun that names an animal: A dog ran.", "noun", [{ id: "a", text: "A" }, { id: "dog", text: "dog" }, { id: "ran", text: "ran" }], "dog"),
        tap("Tap the noun that names an animal: The bird flew.", "noun", [{ id: "the2", text: "The" }, { id: "bird", text: "bird" }, { id: "flew", text: "flew" }], "bird"),
        tap("Tap the noun that names a plant: We saw the tree.", "noun", [{ id: "we", text: "We" }, { id: "saw", text: "saw" }, { id: "the3", text: "the" }, { id: "tree", text: "tree" }], "tree"),
        mc("Which word is a noun in the sentence The bird flew?", "bird", ["bird", "The", "flew", "The bird flew"], "A noun names something.", "Bird names the animal, so it is the noun."),
        mc("Which word is a noun in the sentence We saw the tree?", "tree", ["tree", "We", "saw", "the"], "A noun can name a plant.", "Tree names the plant, so it is the noun."),
    ],
    "lit-y2-tap-verb": () => [
        tap("Tap the verb in this sentence: The cat sat down.", "verb", [{ id: "the", text: "The" }, { id: "cat", text: "cat" }, { id: "sat", text: "sat" }, { id: "down", text: "down" }], "sat"),
        tap("Tap the verb in this sentence: The dog ran fast.", "verb", [{ id: "the2", text: "The" }, { id: "dog", text: "dog" }, { id: "ran", text: "ran" }, { id: "fast", text: "fast" }], "ran"),
        tap("Tap the verb in this sentence: Noor kicked the ball.", "verb", [{ id: "noor", text: "Noor" }, { id: "kicked", text: "kicked" }, { id: "the3", text: "the" }, { id: "ball", text: "ball" }], "kicked"),
        tap("Tap the verb in this sentence: Mateo draws a star.", "verb", [{ id: "mateo", text: "Mateo" }, { id: "draws", text: "draws" }, { id: "a", text: "a" }, { id: "star", text: "star" }], "draws"),
        mc("Which word is the verb in The dog ran fast?", "ran", ["ran", "dog", "fast", "The"], "A verb tells the action.", "Ran is the action, so it is the verb."),
        mc("Which word is the verb in Noor kicked the ball?", "kicked", ["kicked", "Noor", "ball", "the"], "Look for what Noor did.", "Kicked is the action, so it is the verb."),
    ],
    "lit-y3-tap-error": () => [
        tap("Tap the word that does not agree: The cats sits down.", "error", [{ id: "the", text: "The" }, { id: "cats", text: "cats" }, { id: "sits", text: "sits" }, { id: "down", text: "down" }], "sits"),
        tap("Tap the word that does not agree: She run to school.", "error", [{ id: "she", text: "She" }, { id: "run", text: "run" }, { id: "to", text: "to" }, { id: "school", text: "school" }], "run"),
        tap("Tap the word that does not agree: They was happy today.", "error", [{ id: "they", text: "They" }, { id: "was", text: "was" }, { id: "happy", text: "happy" }, { id: "today", text: "today" }], "was"),
        tap("Tap the word that does not agree: We is ready now.", "error", [{ id: "we", text: "We" }, { id: "is", text: "is" }, { id: "ready", text: "ready" }, { id: "now", text: "now" }], "is"),
        mc("Which word does not agree in The cats sits down?", "sits", ["sits", "cats", "The", "down"], "Cats is more than one, so the verb should match.", "Sits should be sit, because cats is plural."),
        mc("Which word does not agree in They was happy today?", "was", ["was", "They", "happy", "today"], "They needs were, not was.", "Was does not agree with they."),
    ],
    "lit-y4-tap-stop": () => [
        tap("Tap the word that needs a full stop after it: The dog ran", "punctuation", [{ id: "the", text: "The" }, { id: "dog", text: "dog" }, { id: "ran", text: "ran" }], "ran"),
        tap("Tap the word that needs a question mark after it: Where is the ball", "punctuation", [{ id: "where", text: "Where" }, { id: "is", text: "is" }, { id: "the2", text: "the" }, { id: "ball", text: "ball" }], "ball"),
        tap("Tap the word that needs a full stop after it: Please sit down", "punctuation", [{ id: "please", text: "Please" }, { id: "sit", text: "sit" }, { id: "down", text: "down" }], "down"),
        tap("Tap the word that needs a full stop after it: Noor likes tea", "punctuation", [{ id: "noor", text: "Noor" }, { id: "likes", text: "likes" }, { id: "tea", text: "tea" }], "tea"),
        mc("Where does the full stop belong in The dog ran", "After ran", ["After ran", "After The", "After dog", "Before The"], "A telling sentence ends with a full stop.", "The full stop comes after ran."),
        mc("Where does the question mark belong in Where is the ball", "After ball", ["After ball", "After Where", "After is", "Before Where"], "A question ends with a question mark.", "The question mark comes after ball."),
    ],
    "lit-y5-tap-past": () => [
        tap("Tap the verb in the past tense: Yesterday he walked home.", "tense", [{ id: "yesterday", text: "Yesterday" }, { id: "he", text: "he" }, { id: "walked", text: "walked" }, { id: "home", text: "home" }], "walked"),
        tap("Tap the verb in the past tense: Noor kicked the ball hard.", "tense", [{ id: "noor", text: "Noor" }, { id: "kicked", text: "kicked" }, { id: "the", text: "the" }, { id: "ball", text: "ball" }, { id: "hard", text: "hard" }], "kicked"),
        tap("Tap the verb in the past tense: They played outside today.", "tense", [{ id: "they", text: "They" }, { id: "played", text: "played" }, { id: "outside", text: "outside" }, { id: "today", text: "today" }], "played"),
        tap("Tap the verb in the past tense: Hana closed the door.", "tense", [{ id: "hana", text: "Hana" }, { id: "closed", text: "closed" }, { id: "the2", text: "the" }, { id: "door", text: "door" }], "closed"),
        mc("Which word is the past tense verb in Yesterday he walked home?", "walked", ["walked", "Yesterday", "he", "home"], "Past tense often ends in ed.", "Walked tells what already happened."),
        mc("Which word is the past tense verb in They played outside today?", "played", ["played", "They", "outside", "today"], "Look for the action that already happened.", "Played is the past tense verb."),
    ],
};

const built = new Map();

export function handsOnPool(activity) {
    const make = handsOnPools[activity];
    if (!make) throw new Error(`Unknown hands-on activity ${activity}`);
    if (!built.has(activity)) built.set(activity, make());
    return built.get(activity);
}

export function demoSpec(type) {
    for (const activity of Object.keys(handsOnPools)) {
        for (const item of handsOnPool(activity)) {
            if (item.type === type && item.demo) return item;
        }
    }
    throw new Error(`No demo question for ${type}`);
}
