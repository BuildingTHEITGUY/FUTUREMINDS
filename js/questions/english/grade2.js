import { q } from "./item.js";

// Year 2 (Appendix 2): nouns and adjectives, -ly adverbs, -er/-est,
// past and present tense, sentence types, commas in lists, contractions,
// singular possession, because/when/if/or/but, -ful/-less, and agreement.

const ADJECTIVE_HINT = "A describing word tells us more about a naming word.";
const ADVERB_HINT = "A word that tells us how something is done often ends in ly.";
const SUPERLATIVE_HINT = "The ending est means the most, more than every other one.";
const PAST_HINT = "Yesterday means the action already happened. Many doing words add ed.";
const PRESENT_HINT = "Right now, with more than one person, use the plain doing word.";
const COMMAND_HINT = "A command tells someone to do something.";
const ASK_HINT = "A question asks something and ends with a question mark.";
const TELL_HINT = "A statement tells us something and ends with a full stop.";
const EXCLAIM_HINT = "A Year 2 exclamation starts with What or How and ends with an exclamation mark.";
const LIST_HINT = "In a list, put a comma between the items. Use and before the last item.";
const CONTRACTION_HINT = "A short form joins the words and puts an apostrophe where letters are left out.";
const POSSESSION_HINT = "For one owner, add an apostrophe and then s to the naming word.";
const AGREEMENT_HINT = "The doing word has to match the naming word. One and more than one do not match the same way.";
const SUFFIX_FULL_HINT = "The ending ful means full of something.";
const SUFFIX_LESS_HINT = "The ending less means without something.";
const ANTONYM_HINT = "An opposite means the other way, not a word that is nearly the same.";
const SYNONYM_HINT = "A matching word means nearly the same thing. The other choices do not.";
const JOIN_HINT = "Read what job the missing word has to do. Only one choice does that job.";

function adjective(sentence, answer, wrong, because) {
    return q(
        "adjective",
        `In "${sentence}", which word describes the naming word?`,
        answer,
        wrong,
        ADJECTIVE_HINT,
        because,
    );
}

function adverb(sentence, answer, wrong, because) {
    return q(
        "adverb",
        `In "${sentence}", which word tells us how?`,
        answer,
        wrong,
        ADVERB_HINT,
        because,
    );
}

function superlative(base, er, est) {
    return q(
        "superlative",
        `Which word means more ${base} than all the others?`,
        est,
        [er, base, `${base}es`],
        SUPERLATIVE_HINT,
        `${est} means more ${base} than all the others. ${er} compares only two, and ${base} does not compare.`,
    );
}

function past(verb) {
    const done = `${verb}ed`;
    return q(
        "past-tense",
        `Which word completes "Yesterday the children ____ in the park" for the doing word "${verb}"?`,
        done,
        [verb, `${verb}ing`, `${verb}s`],
        PAST_HINT,
        `Yesterday needs the past form. ${verb} becomes ${done}. ${verb}ing needs a helper, and ${verb}s is not the past.`,
    );
}

function present(verb) {
    return q(
        "present-tense",
        `Which word completes "Right now the children ____ home" for the doing word "${verb}"?`,
        verb,
        [`${verb}ed`, `${verb}ing`, `${verb}s`],
        PRESENT_HINT,
        `Right now, and more than one child, so we use ${verb}. ${verb}ed is the past, ${verb}ing needs a helper such as are, and ${verb}s is for one person.`,
    );
}

function sentence(topic, hint, stem, answer, wrong, because) {
    return q(topic, stem, answer, wrong, hint, because);
}

function list(correct, wrong, items) {
    return q(
        "comma-list",
        `Which sentence lists ${items} with commas in the right places?`,
        correct,
        wrong,
        LIST_HINT,
        `Commas sit between the items, and the word and comes before the last one: ${correct}`,
    );
}

function contraction(full, short, wrong) {
    return q(
        "contraction",
        `Which word is the short form of "${full}"?`,
        short,
        wrong,
        CONTRACTION_HINT,
        `The short form of ${full} is ${short}. The apostrophe marks the missing letters.`,
    );
}

function possession(owner, thing) {
    const correct = `the ${owner}'s ${thing}`;
    return q(
        "possession",
        `Which phrase shows that the ${thing} belongs to one ${owner}?`,
        correct,
        [`the ${owner}s ${thing}`, `the ${owner}s' ${thing}`, `the ${owner} ${thing}`],
        POSSESSION_HINT,
        `${correct} means the ${thing} belongs to one ${owner}. ${owner}s' would mean more than one ${owner}.`,
    );
}

function agreement(blank, answer, wrong, numberWord, because) {
    return q(
        "agreement",
        `Which word completes "${blank}" when the naming word is ${numberWord}?`,
        answer,
        wrong,
        AGREEMENT_HINT,
        because,
    );
}

function suffix(kind, base, answer, opposite, meaning) {
    const hint = kind === "full" ? SUFFIX_FULL_HINT : SUFFIX_LESS_HINT;
    return q(
        "suffix",
        `Which word means ${meaning}?`,
        answer,
        [opposite, `${base}ing`, `${base}ed`],
        hint,
        `${answer} means ${meaning}. ${opposite} means the other idea, and ${base}ing and ${base}ed are doing-word forms.`,
    );
}

function antonym(word, answer, wrong, sense) {
    return q(
        "antonym",
        `Which word is the opposite of "${word}"${sense}?`,
        answer,
        wrong,
        ANTONYM_HINT,
        `${answer} is the opposite of ${word}. The other choices are closer to ${word} than to its opposite.`,
    );
}

function synonym(word, answer, wrong) {
    return q(
        "synonym",
        `Which word means the same as "${word}"?`,
        answer,
        wrong,
        SYNONYM_HINT,
        `${answer} means the same as ${word}. The other choices do not.`,
    );
}

export const grade2 = [
    adjective("The small dog slept well", "small", ["dog", "slept", "well"], "Small describes the dog. Slept is the action, and well tells us how."),
    adjective("A red kite flew high", "red", ["kite", "flew", "high"], "Red describes the kite. Flew is the action, and high tells us where it went."),
    adjective("The loud bell rang once", "loud", ["bell", "rang", "once"], "Loud describes the bell. Rang is the action, and once tells us how many times."),
    adjective("My warm coat is here", "warm", ["coat", "is", "here"], "Warm describes the coat. Here tells us where it is."),
    adjective("The bright lamp lit the room", "bright", ["lamp", "lit", "room"], "Bright describes the lamp. Lit is the action, and room names the place."),
    adjective("A kind child shared lunch", "kind", ["child", "shared", "lunch"], "Kind describes the child. Shared is the action, and lunch names the thing."),
    adjective("The cold milk is ready", "cold", ["milk", "is", "ready"], "Cold describes the milk. Ready tells us it can be used."),
    adjective("That tall tree gives shade", "tall", ["tree", "gives", "shade"], "Tall describes the tree. Gives is the action, and shade names what it gives."),

    adverb("She sang softly at home", "softly", ["sang", "She", "home"], "Softly tells us how she sang. Sang is the action, and home names the place."),
    adverb("The boy ran quickly to school", "quickly", ["ran", "boy", "school"], "Quickly tells us how he ran. Ran is the action, and school names the place."),
    adverb("We spoke quietly in class", "quietly", ["spoke", "We", "class"], "Quietly tells us how we spoke. Spoke is the action, and class names the place."),
    adverb("The rain fell gently on the roof", "gently", ["fell", "rain", "roof"], "Gently tells us how the rain fell. Fell is the action, and roof names the place."),
    adverb("Birds flew slowly across the sky", "slowly", ["flew", "Birds", "sky"], "Slowly tells us how the birds flew. Flew is the action, and sky names the place."),
    adverb("He closed the door carefully", "carefully", ["closed", "door", "He"], "Carefully tells us how he closed the door. Closed is the action, and door names the thing."),

    superlative("tall", "taller", "tallest"),
    superlative("small", "smaller", "smallest"),
    superlative("fast", "faster", "fastest"),
    superlative("cold", "colder", "coldest"),
    superlative("kind", "kinder", "kindest"),
    superlative("bright", "brighter", "brightest"),
    superlative("short", "shorter", "shortest"),
    superlative("light", "lighter", "lightest"),

    ...["walk", "jump", "play", "help", "look", "clean", "open", "start"].map(past),
    ...["walk", "jump", "play", "help", "look", "clean"].map(present),

    sentence("sentence-type", COMMAND_HINT, "Which sentence about the gate is a command?", "Shut the gate.", ["The gate is shut.", "Is the gate shut?", "What a strong gate!"], "\"Shut the gate.\" tells someone what to do. The others tell us, ask, or exclaim."),
    sentence("sentence-type", COMMAND_HINT, "Which sentence about the pencils is a command?", "Pick up the pencils.", ["The pencils are here.", "Where are the pencils?", "What a lot of pencils!"], "\"Pick up the pencils.\" tells someone what to do. The others tell us, ask, or exclaim."),
    sentence("sentence-type", ASK_HINT, "Which sentence about being ready is a question?", "Are you ready?", ["You are ready.", "Get ready now.", "What a ready team!"], "\"Are you ready?\" asks something. The others tell, command, or exclaim."),
    sentence("sentence-type", ASK_HINT, "Which sentence about the book is a question?", "Where is the book?", ["The book is here.", "Fetch the book.", "What a heavy book!"], "\"Where is the book?\" asks something. The others tell, command, or exclaim."),
    sentence("sentence-type", TELL_HINT, "Which sentence about the cat is a statement?", "The cat is asleep.", ["Is the cat asleep?", "Wake the cat.", "What a sleepy cat!"], "\"The cat is asleep.\" tells us something. The others ask, command, or exclaim."),
    sentence("sentence-type", TELL_HINT, "Which sentence about school is a statement?", "We walked to school.", ["Did we walk to school?", "Walk to school.", "What a long walk!"], "\"We walked to school.\" tells us something. The others ask, command, or exclaim."),
    sentence("sentence-type", EXCLAIM_HINT, "Which sentence about a friend is an exclamation?", "What a kind friend!", ["My friend is kind.", "Is your friend kind?", "Thank your friend."], "What a kind friend! is an exclamation. The others tell, ask, or command."),
    sentence("sentence-type", EXCLAIM_HINT, "Which sentence about the race is an exclamation?", "How exciting this race is!", ["The race is exciting.", "Is the race exciting?", "Start the race."], "How exciting this race is! is an exclamation. The others tell, ask, or command."),

    list("We saw hens, ducks and cows.", ["We saw hens ducks and cows.", "We saw hens ducks, and cows.", "We saw, hens ducks and cows."], "hens, ducks and cows"),
    list("I bought apples, pears and plums.", ["I bought apples pears and plums.", "I bought apples pears, and plums.", "I bought, apples pears and plums."], "apples, pears and plums"),
    list("She packed pens, pencils and rulers.", ["She packed pens pencils and rulers.", "She packed pens pencils, and rulers.", "She packed, pens pencils and rulers."], "pens, pencils and rulers"),
    list("We need red, blue and green.", ["We need red blue and green.", "We need red blue, and green.", "We need, red blue and green."], "red, blue and green"),

    contraction("do not", "don't", ["dont", "do'nt", "donot"]),
    contraction("I am", "I'm", ["Im", "I'am", "Iam"]),
    contraction("it is", "it's", ["its", "it'is", "itis"]),
    contraction("cannot", "can't", ["cant", "ca'nt", "canot"]),
    contraction("is not", "isn't", ["isnt", "is'not", "isnot"]),
    contraction("we are", "we're", ["were", "we'are", "weare"]),
    contraction("they are", "they're", ["their", "they'are", "theyre"]),
    contraction("did not", "didn't", ["didnt", "did'not", "dident"]),

    possession("dog", "ball"),
    possession("girl", "book"),
    possession("boy", "bike"),
    possession("teacher", "pen"),
    possession("cat", "bowl"),
    possession("bird", "nest"),

    q("conjunction", 'Which word shows the reason in "I put on a coat ____ it was cold"?', "because", ["but", "or", "and"], JOIN_HINT, "Because shows the reason: it was cold. But shows a difference, or shows a choice, and and only adds."),
    q("conjunction", 'Which word shows a difference in "I wanted to play ____ it was raining"?', "but", ["because", "or", "and"], JOIN_HINT, "But shows the difference between wanting to play and the rain. Because would give a reason, not a difference."),
    q("conjunction", 'Which word shows a choice in "We can read ____ we can draw"?', "or", ["but", "because", "and"], JOIN_HINT, "Or shows a choice between reading and drawing. The other words do not show a choice."),
    q("conjunction", 'Which word shows the time link in "We go inside ____ the bell rings"?', "when", ["but", "or", "and"], JOIN_HINT, "When shows the time link with the bell. The other words do not tell us the time."),
    q("conjunction", 'Which word shows that going out depends on the rain stopping in "We can go out ____ the rain stops"?', "if", ["but", "or", "and"], JOIN_HINT, "If shows that going out depends on the rain stopping. The other words do not show that."),

    agreement("The dog ____ in the garden right now", "sits", ["sit", "sitting", "sat"], "one dog", "The naming word is one dog, and right now needs sits. Sit is for more than one, sitting needs a helper, and sat is the past."),
    agreement("The dogs ____ in the garden right now", "sit", ["sits", "sitting", "sat"], "more than one dog", "The naming word is more than one dog, and right now needs sit. Sits is for one dog, sitting needs a helper, and sat is the past."),
    agreement("The bird ____ in the tree right now", "sings", ["sing", "singing", "sang"], "one bird", "The naming word is one bird, and right now needs sings. Sing is for more than one, singing needs a helper, and sang is the past."),
    agreement("The birds ____ in the tree right now", "sing", ["sings", "singing", "sang"], "more than one bird", "The naming word is more than one bird, and right now needs sing. Sings is for one bird, singing needs a helper, and sang is the past."),
    agreement("My friend ____ football right now", "plays", ["play", "playing", "played"], "one friend", "The naming word is one friend, and right now needs plays. Play is for more than one, playing needs a helper, and played is the past."),
    agreement("My friends ____ football right now", "play", ["plays", "playing", "played"], "more than one friend", "The naming word is more than one friend, and right now needs play. Plays is for one friend, playing needs a helper, and played is the past."),

    suffix("full", "hope", "hopeful", "hopeless", "full of hope"),
    suffix("full", "care", "careful", "careless", "full of care"),
    suffix("full", "help", "helpful", "helpless", "full of help"),
    suffix("full", "use", "useful", "useless", "full of use"),
    suffix("full", "colour", "colourful", "colourless", "full of colour"),
    suffix("less", "hope", "hopeless", "hopeful", "without hope"),
    suffix("less", "care", "careless", "careful", "without care"),
    suffix("less", "help", "helpless", "helpful", "without help"),
    suffix("less", "use", "useless", "useful", "without use"),

    antonym("hot", "cold", ["warm", "boiling", "sunny"], ""),
    antonym("big", "small", ["large", "huge", "tall"], ""),
    antonym("happy", "sad", ["glad", "joyful", "pleased"], ""),
    antonym("fast", "slow", ["quick", "rapid", "speedy"], ""),
    antonym("open", "closed", ["wide", "ajar", "ready"], ""),
    antonym("full", "empty", ["packed", "whole", "filled"], ""),
    antonym("wet", "dry", ["damp", "soaked", "rainy"], ""),
    antonym("up", "down", ["high", "above", "top"], ""),
    antonym("hard", "soft", ["firm", "solid", "tough"], " when it describes how something feels"),

    synonym("big", "large", ["small", "tiny", "little"]),
    synonym("happy", "glad", ["sad", "angry", "upset"]),
    synonym("fast", "quick", ["slow", "late", "still"]),
    synonym("begin", "start", ["end", "stop", "finish"]),
    synonym("jump", "leap", ["sit", "sleep", "crawl"]),
    synonym("neat", "tidy", ["messy", "dirty", "torn"]),
    synonym("shut", "close", ["open", "break", "drop"]),
    synonym("small", "tiny", ["huge", "giant", "wide"]),
];
