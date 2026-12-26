// Extra shapes for high-traffic core skills. The original dice templates stay
// in the year pools. These items add missing numbers, word problems, spot the
// mistake, and comparison questions, each with its own hint.

import { mc, typed } from "./item-bank.js";

export const signsVariety = [
    mc(
        "Noor has 4 bags with 3 shells in each bag. How many shells is that?",
        "12",
        ["7", "9", "15"],
        "Equal bags mean multiply the number of bags by the shells in one bag.",
        "4 bags of 3 shells is 4 × 3 = 12 shells.",
    ),
    mc(
        "18 stickers are shared equally into 3 packs. How many stickers are in each pack?",
        "6",
        ["5", "9", "15"],
        "Sharing equally is division. Split 18 into 3 equal packs.",
        "18 ÷ 3 = 6 stickers in each pack.",
    ),
    mc(
        "Which number is missing? 5 + [ ? ] = 11",
        "6",
        ["5", "7", "16"],
        "Find the number that joins 5 to make 11.",
        "5 + 6 = 11, so the missing number is 6.",
    ),
    mc(
        "A pupil wrote 7 × 2 = 9. Which sign should replace the times sign?",
        "+",
        ["-", "÷", "×"],
        "Check what 7 and 2 make with each sign, and keep the one that lands on 9.",
        "7 + 2 = 9. The times sign made 14, so the written sign was wrong.",
    ),
    mc(
        "Which is larger, 6 × 2 or 6 + 2?",
        "6 × 2",
        ["6 + 2", "They are equal", "Cannot tell"],
        "Work out both totals, then compare them.",
        "6 × 2 is 12, and 6 + 2 is 8. 12 is larger.",
    ),
    mc(
        "There are 9 birds. 4 fly away. Which calculation finds how many are left?",
        "9 - 4",
        ["9 + 4", "9 × 4", "9 ÷ 4"],
        "Flying away means the number gets smaller, so the sign is take away.",
        "9 - 4 finds how many birds are left. Adding would make the flock bigger.",
    ),
    mc(
        "What is 8 ÷ 2?",
        "4",
        ["6", "10", "16"],
        "Division asks how many equal groups, or how many in each group.",
        "8 ÷ 2 = 4.",
    ),
    mc(
        "Which calculation matches 3 groups of 5?",
        "3 × 5",
        ["3 + 5", "5 - 3", "5 ÷ 3"],
        "Groups of the same size are a multiplication.",
        "3 groups of 5 is 3 × 5 = 15.",
    ),
];

export const shareVariety = [
    mc(
        "A class needs 20 badges. They already have 8. Each pack holds 2 badges. How many packs are still needed?",
        "6",
        ["4", "8", "10"],
        "First find how many badges are still needed, then share that number into packs of 2.",
        "20 - 8 = 12 badges still needed. 12 ÷ 2 = 6 packs.",
    ),
    mc(
        "Each tray holds 4 cups. How many trays hold 24 cups?",
        "6",
        ["4", "8", "20"],
        "Divide the total cups by the cups on one tray.",
        "24 ÷ 4 = 6 trays.",
    ),
    mc(
        "Which number is missing? 5 × [ ? ] = 30",
        "6",
        ["5", "7", "25"],
        "Find the number that, multiplied by 5, makes 30.",
        "5 × 6 = 30, so the missing number is 6.",
    ),
    mc(
        "A pupil wrote 18 ÷ 3 = 5. What is the correct answer?",
        "6",
        ["5", "9", "15"],
        "Check the division by multiplying the answer back by 3.",
        "18 ÷ 3 = 6, because 3 × 6 = 18. The written 5 was one short.",
    ),
    mc(
        "Which is larger, 7 × 3 or 7 + 3?",
        "7 × 3",
        ["7 + 3", "They are equal", "Cannot tell"],
        "Work out both values before you compare them.",
        "7 × 3 is 21, and 7 + 3 is 10. 21 is larger.",
    ),
    mc(
        "4 friends share 32 seeds equally. How many seeds does each friend get?",
        "8",
        ["6", "7", "28"],
        "Sharing equally means divide the seeds by the number of friends.",
        "32 ÷ 4 = 8 seeds each.",
    ),
    mc(
        "The art table needs 15 brushes. There are already 3. Each pot holds 3 brushes. How many more pots are needed?",
        "4",
        ["3", "5", "12"],
        "Find the missing brushes first, then divide by the brushes in one pot.",
        "15 - 3 = 12 brushes still needed. 12 ÷ 3 = 4 pots.",
    ),
    mc(
        "If 6 boxes hold 6 pencils each, how many pencils is that?",
        "36",
        ["12", "30", "42"],
        "Multiply the boxes by the pencils in one box.",
        "6 × 6 = 36 pencils.",
    ),
];

export const orderVariety = [
    mc(
        "Which number is missing? 3 + [ ? ] × 2 = 11",
        "4",
        ["5", "8", "14"],
        "The times part is done first. Find the missing factor that makes the total 11.",
        "3 + 4 × 2 = 3 + 8 = 11, so the missing number is 4.",
    ),
    mc(
        "A shop sells 2 pens at 3 coins each, then adds 4 coins for a bag. What is the total?",
        "10",
        ["14", "9", "24"],
        "Multiply the pens first, then add the bag.",
        "2 × 3 = 6 for the pens, then 6 + 4 = 10 coins.",
    ),
    mc(
        "A pupil wrote 5 + 3 × 2 = 16. What is the correct total?",
        "11",
        ["16", "10", "13"],
        "Multiply before you add. The left-to-right total is the usual slip.",
        "3 × 2 = 6, then 5 + 6 = 11. The written 16 came from adding first.",
    ),
    mc(
        "Which is larger, 4 + 2 × 5 or 4 × 2 + 5?",
        "4 + 2 × 5",
        ["4 × 2 + 5", "They are equal", "Cannot tell"],
        "Evaluate each expression with multiplication first, then compare.",
        "4 + 2 × 5 is 14. 4 × 2 + 5 is 13. 14 is larger.",
    ),
    mc(
        "Work out 6 + 4 × 3.",
        "18",
        ["30", "13", "24"],
        "Do the multiplication before the addition.",
        "4 × 3 = 12, then 6 + 12 = 18.",
    ),
    mc(
        "Which expression equals 20: 8 + 3 × 4, or 8 × 3 + 4?",
        "8 + 3 × 4",
        ["8 × 3 + 4", "Both", "Neither"],
        "Multiply first in each expression, then add.",
        "8 + 3 × 4 = 8 + 12 = 20. 8 × 3 + 4 = 28.",
    ),
    typed(
        "Type the value of 7 + 2 × 5.",
        "17",
        "Multiply 2 by 5 first, then add 7.",
        "2 × 5 = 10, then 7 + 10 = 17.",
        { input: "numeric", accept: ["17.0"] },
    ),
    typed(
        "Type the value of 9 + 3 × 3.",
        "18",
        "The times sign is done before the plus sign.",
        "3 × 3 = 9, then 9 + 9 = 18.",
        { input: "numeric" },
    ),
    typed(
        "A pupil wrote 4 + 5 × 2 = 18. Type the correct total.",
        "14",
        "Check whether the written total added before multiplying.",
        "5 × 2 = 10, then 4 + 10 = 14. The written 18 added first.",
        { input: "numeric" },
    ),
];
