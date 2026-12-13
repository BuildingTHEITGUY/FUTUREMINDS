import { q } from "./item.js";

// Year 1 (Appendix 2): plural -s/-es, the prefix un-, capital letters,
// full stops, question marks, exclamation marks, nouns, verbs, and "and".

const PLURAL_S_HINT = "For many naming words, add the letter s to mean more than one.";
const PLURAL_ES_HINT = "Naming words that end in s, x, ch, or sh add the letters es.";
const PLURAL_IRREGULAR_HINT = "A few naming words change their spelling when there is more than one. Adding s is not enough.";
const UN_HINT = "The letters un at the start often mean not, or the opposite action.";
const BOUNDARY_HINT = "A telling sentence starts with a capital letter and ends with a full stop.";
const NAME_HINT = "A person's name starts with a capital letter. The word for yourself is a capital letter too.";
const QUESTION_HINT = "A question starts with a capital letter and ends with a question mark.";
const SHOUT_HINT = "An excited shout starts with a capital letter and ends with an exclamation mark.";
const NOUN_HINT = "A naming word can be a person, an animal, a place, or a thing.";
const VERB_HINT = "A doing word tells us what happens.";
const AND_HINT = "One small word can join two naming words.";

function pluralS(word) {
    return q(
        "plural-s",
        `Which word means more than one ${word}?`,
        `${word}s`,
        [word, `${word}es`, `${word}'s`],
        PLURAL_S_HINT,
        `One ${word}. The word for more than one is ${word}s. Add s. ${word}'s would mean it belongs to a ${word}.`,
    );
}

function pluralEs(word) {
    return q(
        "plural-es",
        `Which word means more than one ${word}?`,
        `${word}es`,
        [`${word}s`, word, `${word}'s`],
        PLURAL_ES_HINT,
        `${word} ends in a hissing sound, so the word for more than one is ${word}es. Adding only s is not enough.`,
    );
}

function pluralIrregular(word, plural) {
    return q(
        "plural-irregular",
        `Which word means more than one ${word}?`,
        plural,
        [`${word}s`, `${word}es`, word],
        PLURAL_IRREGULAR_HINT,
        `More than one ${word} is ${plural}. ${word}s and ${word}es are not the real plural.`,
    );
}

function boundary(lower) {
    const capped = lower.charAt(0).toUpperCase() + lower.slice(1);
    const correct = `${capped}.`;
    return q(
        "sentence-boundary",
        `Which is the correct way to write "${lower}"?`,
        correct,
        [`${lower}.`, capped, lower],
        BOUNDARY_HINT,
        `Use a capital letter at the start and a full stop at the end: ${correct}`,
    );
}

function nameAndI(name, verb) {
    const correct = `${name} and I ${verb}.`;
    const lower = name.toLowerCase();
    return q(
        "capital-i",
        `Which sentence about ${name} is written correctly?`,
        correct,
        [`${lower} and I ${verb}.`, `${name} and i ${verb}.`, `${lower} and i ${verb}.`],
        NAME_HINT,
        `The name ${name} needs a capital letter, and I needs a capital letter too: ${correct}`,
    );
}

function question(lower) {
    const capped = lower.charAt(0).toUpperCase() + lower.slice(1);
    const correct = `${capped}?`;
    return q(
        "question-mark",
        `Which sentence is the correct way to ask "${lower}"?`,
        correct,
        [`${capped}.`, `${lower}?`, `${lower}.`],
        QUESTION_HINT,
        `This asks something, so it needs a capital letter and a question mark: ${correct}`,
    );
}

function shout(lower) {
    const capped = lower.charAt(0).toUpperCase() + lower.slice(1);
    const correct = `${capped}!`;
    return q(
        "exclamation",
        `Which sentence writes "${lower}" as an excited shout?`,
        correct,
        [`${capped}.`, `${lower}!`, capped],
        SHOUT_HINT,
        `An excited shout uses a capital letter and an exclamation mark: ${correct}`,
    );
}

function noun(sentence, answer, wrong, kind, because) {
    return q(
        "noun",
        `In the sentence "${sentence}", which word names ${kind}?`,
        answer,
        wrong,
        NOUN_HINT,
        because,
    );
}

function verb(sentence, answer, wrong, because) {
    return q(
        "verb",
        `In the sentence "${sentence}", which word is a doing word?`,
        answer,
        wrong,
        VERB_HINT,
        because,
    );
}

function joiner(sentence, other) {
    return q(
        "conjunction-spot",
        `Which word joins the two parts in "${sentence}"?`,
        "and",
        other,
        AND_HINT,
        `And joins the two parts in "${sentence}". The other words do not join them.`,
    );
}

export const grade1 = [
    ...["cat", "dog", "pen", "cup", "hat", "book", "tree", "car", "boat", "bird"].map(pluralS),
    ...["bus", "box", "fox", "dish", "church", "bench"].map(pluralEs),
    pluralIrregular("child", "children"),
    pluralIrregular("man", "men"),
    pluralIrregular("tooth", "teeth"),
    pluralIrregular("mouse", "mice"),
    pluralIrregular("foot", "feet"),

    q("prefix-un", 'What does "unhappy" mean?', "not happy", ["very happy", "happy again", "full of joy"], UN_HINT, "Unhappy means not happy. The letters un change happy into its opposite."),
    q("prefix-un", 'What does "unkind" mean?', "not kind", ["very kind", "kind again", "full of kindness"], UN_HINT, "Unkind means not kind. The letters un change kind into its opposite."),
    q("prefix-un", 'What does "unfair" mean?', "not fair", ["very fair", "fair again", "full of fairness"], UN_HINT, "Unfair means not fair. The letters un change fair into its opposite."),
    q("prefix-un", 'What does "unsafe" mean?', "not safe", ["very safe", "safe again", "full of safety"], UN_HINT, "Unsafe means not safe. The letters un change safe into its opposite."),
    q("prefix-un", 'What does "unwell" mean?', "not well", ["very well", "well again", "full of health"], UN_HINT, "Unwell means not well. The letters un change well into its opposite."),
    q("prefix-un", 'What does "unlock" mean?', "to open a lock", ["to close a lock", "a big lock", "to lock again"], UN_HINT, "Unlock means to open a lock. It is the opposite of locking something."),
    q("prefix-un", 'What does "untie" mean?', "to undo a knot", ["to make a knot", "a big knot", "to tie again"], UN_HINT, "Untie means to undo a knot. It is the opposite of tying something."),
    q("prefix-un", 'What does "unpack" mean?', "to take things out", ["to put things in", "a big pack", "to pack again"], UN_HINT, "Unpack means to take things out of a bag or box. It is the opposite of packing."),

    ...[
        "the cat sat on a mat",
        "my bag is red",
        "birds can fly",
        "the sun is hot",
        "we like to read",
        "a dog can run",
        "fish live in water",
        "the bus is yellow",
    ].map(boundary),

    nameAndI("Sam", "play"),
    nameAndI("Amina", "read"),
    nameAndI("Leo", "sing"),
    nameAndI("Priya", "draw"),
    nameAndI("Omar", "hop"),
    nameAndI("Maya", "swim"),

    ...[
        "where is the cat",
        "can you see the bird",
        "is the dog big",
        "what is your name",
        "do you like jam",
        "who has the ball",
    ].map(question),

    ...[
        "the dog is huge",
        "we won the game",
        "this cake is great",
        "the bus is here",
    ].map(shout),

    noun("The dog can run fast", "dog", ["The", "run", "fast"], "an animal", "Dog names an animal. Run tells us the action, and fast tells us how."),
    noun("A cat will sit quietly", "cat", ["will", "sit", "quietly"], "an animal", "Cat names an animal. Sit tells us the action, and quietly tells us how."),
    noun("The bird can sing now", "bird", ["can", "sing", "now"], "an animal", "Bird names an animal. Sing tells us the action, and now tells us when."),
    noun("Our teacher will help today", "teacher", ["will", "help", "today"], "a person", "Teacher names a person. Help tells us the action, and today tells us when."),
    noun("The baby can sleep now", "baby", ["can", "sleep", "now"], "a person", "Baby names a person. Sleep tells us the action, and now tells us when."),
    noun("We visit the park today", "park", ["We", "visit", "today"], "a place", "Park names a place. Visit tells us the action, and today tells us when."),
    noun("I read a book today", "book", ["read", "a", "today"], "a thing", "Book names a thing. Read tells us the action, and today tells us when."),
    noun("She eats an apple now", "apple", ["eats", "an", "now"], "a thing", "Apple names a thing. Eats tells us the action, and now tells us when."),

    verb("Birds sing in the trees", "sing", ["Birds", "in", "trees"], "Sing is the doing word. Birds and trees are naming words, and in tells us where."),
    verb("Ducks swim on the pond", "swim", ["Ducks", "on", "pond"], "Swim is the doing word. Ducks and pond are naming words, and on tells us where."),
    verb("Children read at school", "read", ["Children", "at", "school"], "Read is the doing word. Children and school are naming words, and at tells us where."),
    verb("Rabbits hop in the grass", "hop", ["Rabbits", "in", "grass"], "Hop is the doing word. Rabbits and grass are naming words, and in tells us where."),
    verb("Horses sleep in a barn", "sleep", ["Horses", "in", "barn"], "Sleep is the doing word. Horses and barn are naming words, and in tells us where."),
    verb("Pupils write in their books", "write", ["Pupils", "in", "books"], "Write is the doing word. Pupils and books are naming words, and in tells us where."),

    joiner("I have a pen and a book", ["pen", "book", "have"]),
    joiner("We saw a cat and a dog", ["saw", "cat", "dog"]),
    joiner("Sam has a hat and a coat", ["Sam", "hat", "coat"]),
    joiner("I like milk and bread", ["like", "milk", "bread"]),
];
