// Year 5 maths beyond order of operations: decimals, percentages, factors,
// multi-step problems, and area with perimeter.

import { mc, typed } from "./item-bank.js";

export const year5Decimals = [
    mc("Which digit is in the tenths place in 4.27?", "2", ["4", "7", "0"], "The tenths digit sits just after the decimal point.", "In 4.27 the tenths digit is 2."),
    mc("Which number is larger, 0.6 or 0.45?", "0.6", ["0.45", "They are equal", "Cannot tell"], "Compare tenths first. Six tenths is more than four tenths.", "0.6 is 0.60, which is larger than 0.45."),
    mc("What is 1.3 + 0.4?", "1.7", ["1.34", "0.17", "5.3"], "Line up the decimal points, then add the tenths.", "1.3 + 0.4 = 1.7."),
    mc("Which number is missing? 2.5 + [ ? ] = 3.0", "0.5", ["1.5", "0.3", "5.5"], "Find the tenths that take 2.5 up to 3.", "2.5 + 0.5 = 3.0."),
    mc("A pupil wrote 0.8 > 0.75 as false. Is 0.8 greater than 0.75?", "Yes", ["No", "They are equal", "Cannot tell"], "Write 0.8 as 0.80 before you compare hundredths.", "0.80 is greater than 0.75, so the pupil's false mark was the mistake."),
    mc("Which is smaller, 3.09 or 3.2?", "3.09", ["3.2", "They are equal", "Cannot tell"], "Compare the tenths digits after the point.", "3.09 has 0 tenths, and 3.2 has 2 tenths, so 3.09 is smaller."),
    typed("Type 7 tenths as a decimal.", "0.7", "Tenths sit in the first place after the decimal point.", "7 tenths is 0.7.", { input: "decimal", accept: [".7"] }),
    typed("Type the value of 2.4 + 1.5.", "3.9", "Add the ones, then add the tenths.", "2.4 + 1.5 = 3.9.", { input: "decimal" }),
];

export const year5Percent = [
    mc("What is 50% of 18?", "9", ["6", "12", "36"], "50% is a half of the amount.", "50% of 18 is half of 18, which is 9."),
    mc("What is 10% of 80?", "8", ["10", "18", "70"], "10% is one tenth. Divide by 10.", "10% of 80 is 80 ÷ 10 = 8."),
    mc("What is 25% of 32?", "8", ["6", "12", "16"], "25% is a quarter. Divide by 4.", "25% of 32 is 32 ÷ 4 = 8."),
    mc("A class of 30 has 50% wearing hats. How many wear hats?", "15", ["10", "20", "25"], "Find half of the class.", "50% of 30 is 15."),
    mc("Which is more, 10% of 50 or 25% of 20?", "They are equal", ["10% of 50", "25% of 20", "Cannot tell"], "Work out both percentages, then compare.", "10% of 50 is 5, and 25% of 20 is 5. They are equal."),
    mc("A pupil said 10% of 90 is 10. What is the correct amount?", "9", ["10", "19", "80"], "10% is one tenth of the whole, not the number 10 itself.", "10% of 90 is 9. The written 10 mixed up the percent with the answer."),
    typed("Type 50% of 16.", "8", "50% means half of the amount.", "Half of 16 is 8.", { input: "numeric" }),
    typed("Type 10% of 70.", "7", "Divide the amount by 10 to find 10%.", "70 ÷ 10 = 7.", { input: "numeric" }),
];

export const year5Factors = [
    mc("Which number is a factor of 12?", "3", ["5", "7", "8"], "A factor divides the number with nothing left over.", "3 × 4 = 12, so 3 is a factor of 12."),
    mc("Which number is a multiple of 6?", "18", ["16", "20", "22"], "A multiple is the number times a whole number.", "6 × 3 = 18, so 18 is a multiple of 6."),
    mc("Which number is prime?", "7", ["9", "15", "21"], "A prime has exactly two factors: 1 and itself.", "7 is prime. 9, 15 and 21 each have extra factors."),
    mc("What is the next multiple of 5 after 20?", "25", ["21", "24", "30"], "Count on in fives from 20.", "The next multiple of 5 after 20 is 25."),
    mc("A pupil said 9 is prime. Why is that wrong?", "9 = 3 × 3", ["9 is odd", "9 is less than 10", "9 is a multiple of 2"], "Check whether any whole number other than 1 and itself divides it.", "9 = 3 × 3, so 9 has a factor besides 1 and 9."),
    mc("Which list shows all the factors of 10?", "1, 2, 5, 10", ["1, 10", "2, 5", "1, 2, 4, 5, 10"], "List every whole number that divides 10 exactly.", "The factors of 10 are 1, 2, 5 and 10."),
    typed("Type the smallest prime number.", "2", "The smallest prime is the first even prime.", "2 is the smallest prime number.", { input: "numeric" }),
    typed("Type the missing factor: 4 × [ ? ] = 28.", "7", "Divide 28 by 4 to find the missing factor.", "28 ÷ 4 = 7.", { input: "numeric" }),
];

export const year5Word = [
    mc("A bus has 18 seats. 7 are empty. 5 more children get on. How many seats are filled now?", "16", ["11", "12", "20"], "Find how many seats were filled first, then add the children who get on.", "18 - 7 = 11 filled, then 11 + 5 = 16."),
    mc("Maya buys 3 packs of 6 cards and gives away 4 cards. How many cards are left?", "14", ["18", "13", "22"], "Multiply to find the cards, then take away the ones she gives away.", "3 × 6 = 18, then 18 - 4 = 14."),
    mc("A rope is 24 m long. It is cut into 3 equal pieces, then 2 m is cut from one piece. How long is that short piece?", "6", ["8", "7", "10"], "Divide first, then subtract from one piece.", "24 ÷ 3 = 8, then 8 - 2 = 6."),
    mc("Which number is missing? 4 × 5 + [ ? ] = 26", "6", ["5", "9", "20"], "Work out 4 × 5 first, then find what must be added to reach 26.", "4 × 5 = 20, and 20 + 6 = 26."),
    mc("A pupil solved 3 × 4 + 2 as 18. What is the correct total?", "14", ["18", "12", "9"], "Multiply first, then add. Adding first makes a different total.", "3 × 4 = 12, then 12 + 2 = 14. The written 18 added first."),
    mc("Which total is larger: 5 boxes of 4, plus 3, or 5 plus 4 boxes of 3?", "5 boxes of 4, plus 3", ["5 plus 4 boxes of 3", "They are equal", "Cannot tell"], "Work out each story, then compare the totals.", "5 × 4 + 3 = 23. 5 + 4 × 3 = 17. 23 is larger."),
    typed("Type the answer: 6 packs of 5 stickers, then 4 stickers given away.", "26", "Multiply the packs first, then take away the stickers that are given away.", "6 × 5 = 30, then 30 - 4 = 26.", { input: "numeric" }),
    typed("Type the answer: 28 children, 4 teams, then 2 extra children join one team. How many are in that team?", "9", "Share the children equally, then add the two who join.", "28 ÷ 4 = 7, then 7 + 2 = 9.", { input: "numeric" }),
];

export const year5Area = [
    mc("A rectangle is 6 cm long and 4 cm wide. What is its area?", "24", ["10", "20", "48"], "Area of a rectangle is length times width.", "6 × 4 = 24 square centimetres."),
    mc("A rectangle is 6 cm long and 4 cm wide. What is its perimeter?", "20", ["24", "10", "16"], "Perimeter adds all four sides: two lengths and two widths.", "6 + 4 + 6 + 4 = 20 cm."),
    mc("A square has sides of 5 cm. What is its area?", "25", ["20", "10", "15"], "A square's area is side times side.", "5 × 5 = 25 square centimetres."),
    mc("Which number is missing? A rectangle has area 18 and length 6. What is the width?", "3", ["2", "4", "12"], "Divide the area by the length to find the width.", "18 ÷ 6 = 3."),
    mc("A pupil found the perimeter of a 5 by 3 rectangle as 15. What is the correct perimeter?", "16", ["15", "8", "30"], "Perimeter is the distance around, not length times width.", "5 + 3 + 5 + 3 = 16. The written 15 used area instead."),
    mc("Which is larger, the area of a 4 by 4 square or a 6 by 2 rectangle?", "The square", ["The rectangle", "They are equal", "Cannot tell"], "Work out both areas, then compare.", "4 × 4 = 16 and 6 × 2 = 12. The square's area is larger."),
    typed("Type the area of a rectangle 8 cm by 3 cm.", "24", "Multiply the length by the width.", "8 × 3 = 24.", { input: "numeric" }),
    typed("Type the perimeter of a square with sides of 7 cm.", "28", "Add the four equal sides.", "7 × 4 = 28.", { input: "numeric" }),
];
