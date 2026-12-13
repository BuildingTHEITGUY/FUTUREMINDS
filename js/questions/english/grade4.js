import { q } from "./item.js";

// Year 4 (Appendix 2): plural and possessive -s, determiners, pronouns,
// fronted adverbials, expanded noun phrases, direct speech, and
// Standard English verb forms.

const ONE_OWNER_HINT = "For one owner, put an apostrophe before the s.";
const MANY_OWNER_HINT = "When the owners already end in s, add the apostrophe after that s.";
const MANY_IRREGULAR_HINT = "If the plural does not end in s, add an apostrophe and then s.";
const DETERMINER_HINT = "A determiner comes before a naming word and points to which one, or to the amount.";
const PRONOUN_HINT = "A pronoun stands in for a naming word so the name is not repeated.";
const FRONTED_HINT = "A fronted adverbial opens the sentence. Put a comma straight after it.";
const PHRASE_HINT = "An expanded noun phrase builds a naming word with describing words or a with-phrase.";
const SPEECH_HINT = "Put a comma before the spoken words, speech marks around them, and the end mark inside.";
const STANDARD_HINT = "Standard English is the form used in school writing. The doing word has to fit the naming word.";
const COHESION_HINT = "Replace a repeated name with a pronoun that matches who or what it is.";

function oneOwner(owner, thing, verb) {
    const correct = `The ${owner}'s ${thing} ${verb}.`;
    return q(
        "possessive",
        `Which sentence shows that one ${owner} owns the ${thing}?`,
        correct,
        [
            `The ${owner}s ${thing} ${verb}.`,
            `The ${owner}s' ${thing} ${verb}.`,
            `The ${owner} ${thing} ${verb}.`,
        ],
        ONE_OWNER_HINT,
        `${correct} One ${owner} owns the ${thing}, so the apostrophe comes before the s.`,
    );
}

function manyOwners(owner, thing) {
    const correct = `The ${owner}s' ${thing} is new.`;
    return q(
        "possessive-plural",
        `Which sentence shows that more than one ${owner} owns the ${thing}?`,
        correct,
        [
            `The ${owner}'s ${thing} is new.`,
            `The ${owner}s ${thing} is new.`,
            `The ${owner} ${thing} is new.`,
        ],
        MANY_OWNER_HINT,
        `${correct} More than one ${owner} already ends in s, so the apostrophe comes after the s.`,
    );
}

function determiner(sentence, answer, wrong, because) {
    return q(
        "determiner",
        `Which word is the determiner in "${sentence}"?`,
        answer,
        wrong,
        DETERMINER_HINT,
        because,
    );
}

function pronoun(sentence, answer, wrong, because) {
    return q(
        "pronoun",
        `Which of these words is a pronoun in "${sentence}"?`,
        answer,
        wrong,
        PRONOUN_HINT,
        because,
    );
}

function fronted(adverbial, rest) {
    const correct = `${adverbial}, ${rest}`;
    const [first, ...tail] = adverbial.split(" ");
    return q(
        "fronted-adverbial",
        `Which sentence uses a comma correctly after the fronted adverbial "${adverbial}"?`,
        correct,
        [
            `${adverbial} ${rest}`,
            `${first}, ${tail.join(" ")} ${rest}`,
            `${adverbial} ${rest.replace(" ", ", ")}`,
        ],
        FRONTED_HINT,
        `The comma comes right after the whole fronted adverbial: ${correct}`,
    );
}

function nounPhrase(label, answer, bare, action, reason) {
    return q(
        "noun-phrase",
        `Which group of words is an expanded noun phrase about the ${label}?`,
        answer,
        [bare, action, reason],
        PHRASE_HINT,
        `${answer} is an expanded noun phrase. ${bare} is only the naming word, ${action} is an action, and ${reason} gives a reason.`,
    );
}

function said(name, words) {
    const correct = `${name} said, "${words}."`;
    return q(
        "speech",
        `Which sentence punctuates what ${name} says?`,
        correct,
        [
            `${name} said ${words}.`,
            `${name} said, "${words}.`,
            `"${name} said, ${words}."`,
        ],
        SPEECH_HINT,
        `The spoken words, the comma, and the full stop are all in the right place: ${correct}`,
    );
}

function asked(name, words) {
    const correct = `${name} asked, "${words}?"`;
    return q(
        "speech",
        `Which sentence punctuates what ${name} asks?`,
        correct,
        [
            `${name} asked, ${words}?`,
            `${name} asked, "${words}?`,
            `"${name} asked, ${words}?"`,
        ],
        SPEECH_HINT,
        `The question mark stays inside the speech marks, after a comma: ${correct}`,
    );
}

export const grade4 = [
    oneOwner("girl", "book", "is new"),
    oneOwner("boy", "bike", "is red"),
    oneOwner("dog", "lead", "is long"),
    oneOwner("teacher", "desk", "is tidy"),
    oneOwner("parent", "car", "is blue"),
    oneOwner("pupil", "bag", "is heavy"),

    manyOwners("girl", "book"),
    manyOwners("boy", "bike"),
    manyOwners("dog", "lead"),
    manyOwners("teacher", "desk"),
    manyOwners("parent", "car"),
    manyOwners("pupil", "bag"),

    q(
        "possessive-plural",
        "Which sentence shows that more than one child owns the toys?",
        "The children's toys are new.",
        ["The childrens toys are new.", "The child's toys are new.", "The childrens' toys are new."],
        MANY_IRREGULAR_HINT,
        "The children's toys are new. Children does not end in s, so we add an apostrophe and s. Child's would mean one child.",
    ),
    q(
        "possessive-plural",
        "Which sentence shows that more than one man owns the coats?",
        "The men's coats are dry.",
        ["The mens coats are dry.", "The man's coats are dry.", "The mens' coats are dry."],
        MANY_IRREGULAR_HINT,
        "The men's coats are dry. Men does not end in s, so we add an apostrophe and s. Man's would mean one man.",
    ),

    determiner("Those ducks swam away.", "Those", ["ducks", "swam", "away"], "Those is the determiner. It comes before ducks and tells us which ones."),
    determiner("Many stars filled the sky.", "Many", ["stars", "filled", "sky"], "Many is the determiner. It comes before stars and tells us how many."),
    determiner("Each child has a pencil.", "Each", ["child", "has", "pencil"], "Each is the determiner. It comes before child and means every single one."),
    determiner("Some birds landed quietly.", "Some", ["birds", "landed", "quietly"], "Some is the determiner. It comes before birds and tells us an amount."),
    determiner("Three cakes sat on the plate.", "Three", ["cakes", "sat", "plate"], "Three is the determiner. It comes before cakes and tells us how many."),
    determiner("My coat is on the hook.", "My", ["coat", "is", "hook"], "My is the determiner. It comes before coat and tells us whose it is."),

    pronoun("Maya lost her hat.", "her", ["Maya", "lost", "hat"], "Her is the pronoun. It stands in for Maya. Hat is a naming word, and lost is the action."),
    pronoun("Tom was late because he missed the bus.", "he", ["Tom", "missed", "bus"], "He is the pronoun. It stands in for Tom. Bus is a naming word, and missed is the action."),
    pronoun("Amina smiled when she saw the rainbow.", "she", ["Amina", "smiled", "rainbow"], "She is the pronoun. It stands in for Amina. Rainbow is a naming word, and smiled is the action."),
    pronoun("The coats are wet, so leave them by the door.", "them", ["coats", "leave", "door"], "Them is the pronoun. It stands in for the coats. Door is a naming word, and leave is the action."),
    pronoun("The river is deep, so we crossed it at the bridge.", "it", ["river", "crossed", "bridge"], "It is the pronoun. It stands in for the river. Bridge is a naming word, and crossed is the action."),
    pronoun("I finished the puzzle by myself.", "myself", ["finished", "puzzle", "by"], "Myself is the pronoun. It points back to I. Puzzle is a naming word, and finished is the action."),

    fronted("After lunch", "we read our books."),
    fronted("Before sunset", "the birds grew quiet."),
    fronted("In the morning", "the class sang together."),
    fronted("At the park", "we flew a kite."),
    fronted("With a smile", "she shared her snack."),
    fronted("Later that day", "the rain stopped."),

    nounPhrase("bike", "the bright red bike with a bell", "bike", "rode quickly", "because it was new"),
    nounPhrase("kitten", "the tiny grey kitten under the chair", "kitten", "slept quietly", "because it was tired"),
    nounPhrase("table", "a long wooden table by the window", "table", "stood firmly", "because it was heavy"),
    nounPhrase("frogs", "those three spotted frogs in the pond", "frogs", "jumped suddenly", "because the pond was cool"),

    said("Sam", "I am ready"),
    said("Amina", "The bus is here"),
    said("Leo", "I can help"),
    said("Priya", "This sum is tricky"),
    asked("Omar", "Where is my coat"),
    asked("Maya", "Can we start"),

    q("standard-english", "Which sentence uses Standard English about being ready?", "We were ready for the match.", ["We was ready for the match.", "We is ready for the match.", "We be ready for the match."], STANDARD_HINT, "We were ready for the match. In Standard English, more than one person uses were, so we say we were. We was is not the form used in school writing."),
    q("standard-english", "Which sentence uses Standard English about playing outside?", "They were playing outside.", ["They was playing outside.", "They is playing outside.", "They be playing outside."], STANDARD_HINT, "They were playing outside. In Standard English, the word they is followed by were. They was is not the form used in school writing."),
    q("standard-english", "Which sentence uses Standard English about the homework?", "I did my homework.", ["I done my homework.", "I done did my homework.", "I have did my homework."], STANDARD_HINT, "I did my homework. In Standard English the past of do is did, not done, when it is the main doing word."),
    q("standard-english", "Which sentence uses Standard English about the comet?", "She saw the comet.", ["She seen the comet.", "She have saw the comet.", "She seen did the comet."], STANDARD_HINT, "She saw the comet. In Standard English the past of see is saw, not seen, when it is the main doing word."),
    q("standard-english", "Which sentence uses Standard English about the result?", "We were happy with the result.", ["We was happy with the result.", "We is happy with the result.", "We be happy with the result."], STANDARD_HINT, "We were happy with the result. In Standard English, more than one person uses were, so we say we were."),
    q("standard-english", "Which sentence uses Standard English about the bags?", "You were carrying the bags.", ["You was carrying the bags.", "You is carrying the bags.", "You be carrying the bags."], STANDARD_HINT, "You were carrying the bags. In Standard English, the past form with you is were. You was is not the form used in school writing."),

    q("cohesion", 'Which pronoun can replace the second "Sam" in "Sam picked up the bag and Sam walked home"?', "he", ["she", "they", "it"], COHESION_HINT, "He can replace the second Sam. Sam is one boy, so she, they, and it do not match."),
    q("cohesion", 'Which pronoun can replace the second "Amina" in "Amina waved and Amina left"?', "she", ["he", "they", "it"], COHESION_HINT, "She can replace the second Amina. Amina is one girl, so he, they, and it do not match."),
    q("cohesion", 'Which pronoun can replace the second "dogs" in "The dogs barked and the dogs ran"?', "they", ["he", "she", "it"], COHESION_HINT, "They can replace the second dogs. Dogs means more than one, so he, she, and it do not match."),
    q("cohesion", 'Which pronoun can replace the second "book" in "The book fell and the book opened"?', "it", ["he", "she", "they"], COHESION_HINT, "It can replace the second book. A book is a thing, so he, she, and they do not match."),
];
