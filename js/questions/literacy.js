import { present } from "../question.js";

// Hand-written prompts. Each grade needs at least 6 so a round can avoid
// repeating any of the last 5. Every item has one key and three wrong
// answers that are not also right.
//
// A new character's lines go in the grade they fit. Keep the stems unique
// inside a grade: the recent-question window matches on the stem.

function bank(items) {
    const stems = new Set();
    return items.map((item) => {
        if (stems.has(item.text)) throw new Error(`Duplicate literacy stem: ${item.text}`);
        stems.add(item.text);
        const keyCount = item.options.filter((option) => option === item.answer).length;
        if (item.options.length !== 4 || new Set(item.options).size !== 4 || keyCount !== 1) {
            throw new Error(`Literacy item needs 4 choices and one key: ${item.text}`);
        }
        return {
            text: item.text,
            correct: item.answer,
            options: item.options,
        };
    });
}

export const literacyGrade1 = bank([
    {
        text: "Find the missing letter for: C_T (Meow)",
        answer: "A",
        options: ["A", "E", "O", "I"],
    },
    {
        text: "Find the missing letter for: D_G (Bark)",
        answer: "O",
        options: ["O", "A", "E", "U"],
    },
    {
        text: "Find the missing letter for: S_N (Bright)",
        answer: "U",
        options: ["U", "A", "I", "E"],
    },
    {
        text: "Find the missing letter for: B_G (Huge)",
        answer: "I",
        options: ["I", "A", "E", "U"],
    },
    {
        text: "Find the missing letter for: H_T (Warm)",
        answer: "O",
        options: ["O", "A", "E", "I"],
    },
    {
        text: "Find the missing letter for: P_G (Oink)",
        answer: "I",
        options: ["I", "A", "E", "U"],
    },
]);

export const literacyGrade2 = bank([
    {
        text: "Which word rhymes with 'STAR'?",
        answer: "Car",
        options: ["Car", "Sun", "Sky", "Moon"],
    },
    {
        text: "Which word rhymes with 'COOK'?",
        answer: "Book",
        options: ["Book", "Food", "Chef", "Pan"],
    },
    {
        text: "Which is the opposite of 'FAST'?",
        answer: "Slow",
        options: ["Slow", "Quick", "Speed", "Run"],
    },
    {
        text: "Which word rhymes with 'BLUE'?",
        answer: "Shoe",
        options: ["Shoe", "Red", "Green", "Color"],
    },
    {
        text: "Which word rhymes with 'CAKE'?",
        answer: "Snake",
        options: ["Snake", "Bread", "Pie", "Cookie"],
    },
    {
        text: "Which is the opposite of 'HOT'?",
        answer: "Cold",
        options: ["Cold", "Warm", "Boiling", "Fire"],
    },
]);

export const literacyGrade3 = bank([
    {
        text: "Hot is to Cold as Up is to...?",
        answer: "Down",
        options: ["Down", "Sky", "High", "Fly"],
    },
    {
        text: "Naruto is to Ninja as MrBeast is to...?",
        answer: "YouTuber",
        options: ["YouTuber", "Teacher", "Chef", "Gamer"],
    },
    {
        text: "Eye is to See as Ear is to...?",
        answer: "Hear",
        options: ["Hear", "Smell", "Sound", "Loud"],
    },
    {
        text: "Day is to Night as Light is to...?",
        answer: "Dark",
        options: ["Dark", "Bright", "Sun", "Lamp"],
    },
    {
        text: "Fish is to Swim as Bird is to...?",
        answer: "Fly",
        options: ["Fly", "Sky", "Nest", "Wing"],
    },
    {
        text: "Puppy is to Dog as Kitten is to...?",
        answer: "Cat",
        options: ["Cat", "Mouse", "Fish", "Milk"],
    },
]);

export const literacyGrade4 = bank([
    {
        text: "If IShowSpeed says a game is 'HILARIOUS', the game is...?",
        answer: "Very Funny",
        options: ["Very Funny", "Scary", "Boring", "Difficult"],
    },
    {
        text: "Identify the VERB: 'Goku flies incredibly fast.'",
        answer: "flies",
        options: ["flies", "Goku", "incredibly", "fast"],
    },
    {
        text: "What does 'EXHAUSTED' mean?",
        answer: "Very Tired",
        options: ["Very Tired", "Angry", "Happy", "Hungry"],
    },
    {
        text: "Identify the VERB: 'Sakura studies every night.'",
        answer: "studies",
        options: ["studies", "Sakura", "every", "night"],
    },
    {
        text: "What does 'ENORMOUS' mean?",
        answer: "Very Big",
        options: ["Very Big", "Tiny", "Angry", "Fast"],
    },
    {
        text: "If someone is 'BRAVE', they are...?",
        answer: "Not Afraid",
        options: ["Not Afraid", "Sleepy", "Hungry", "Lost"],
    },
]);

export const literacyGrade5 = bank([
    {
        text: "Read: 'The team was losing by 20 points, but their captain refused to give up. He rallied them with an epic speech.' What is the captain's main trait?",
        answer: "Determined",
        options: ["Determined", "Lazy", "Scared", "Angry"],
    },
    {
        text: "Read: 'Despite the pouring rain, she smiled, knowing her plants would thrive.' What can we infer?",
        answer: "She likes gardening",
        options: ["She likes gardening", "She hates rain", "She is cold", "She wants to go inside"],
    },
    {
        text: "Choose the correct spelling:",
        answer: "Definitely",
        options: ["Definitely", "Definatly", "Definately", "Definitly"],
    },
    {
        text: "Choose the correct spelling of the word that means 'for a reason':",
        answer: "Because",
        options: ["Because", "Becuase", "Becouse", "Beacuse"],
    },
    {
        text: "Read: 'He practiced his kicks every morning before school, even when it was cold.' What is his main trait?",
        answer: "Dedicated",
        options: ["Dedicated", "Lazy", "Careless", "Bored"],
    },
    {
        text: "Read: 'The map was torn, so she checked the sun and kept walking until the river appeared.' What can we infer?",
        answer: "She found her way",
        options: ["She found her way", "She is lost forever", "She hates walking", "She cannot read"],
    },
]);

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
