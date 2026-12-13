import { q } from "./item.js";

// Year 5 (Appendix 2): modal verbs, relative clauses, parenthesis,
// commas for meaning, verb prefixes and suffixes, and richer
// synonym, antonym, and agreement work.

const MODAL_HINT = "A modal verb shows how sure, able, or obliged someone is. It is not the main action on its own.";
const RELATIVE_HINT = "The extra clause starts with a special linking word and tells us more about a naming word.";
const PAREN_HINT = "Extra information can sit in a pair of brackets, commas, or dashes. The sentence still works without it.";
const CLARITY_HINT = "Without commas, the extra clause picks out which ones. Commas would make it extra news about all of them.";
const PREFIX_HINT = "A prefix at the start can mean again, wrongly, the opposite, or too much.";
const SUFFIX_HINT = "An ending such as ify, ise, or ate can turn a word into a doing word.";
const SYNONYM_HINT = "Choose the word with the same meaning. The others point the other way.";
const ANTONYM_HINT = "Choose the word with the opposite meaning. The others are close to the first word.";
const AGREEMENT_HINT = "Match the doing word to the head naming word, not to the naming word tucked in a phrase after it.";

function modal(stem, answer, wrong, because) {
    return q("modal", stem, answer, wrong, MODAL_HINT, because);
}

function relativeSentence(about, answer, wrong, because) {
    return q(
        "relative-clause",
        `Which sentence about the ${about} contains a relative clause?`,
        answer,
        wrong,
        RELATIVE_HINT,
        because,
    );
}

function relativeWord(sentence, answer, wrong, because) {
    return q(
        "relative-clause",
        `Which word starts the relative clause in "${sentence}"?`,
        answer,
        wrong,
        RELATIVE_HINT,
        because,
    );
}

function brackets(about, correct, wrong, because) {
    return q("parenthesis", `Which sentence about the ${about} uses brackets for the extra information only?`, correct, wrong, PAREN_HINT, because);
}

function commas(about, correct, wrong, because) {
    return q("parenthesis", `Which sentence about the ${about} uses a pair of commas for the extra information?`, correct, wrong, PAREN_HINT, because);
}

function dashes(about, correct, wrong, because) {
    return q("parenthesis", `Which sentence about the ${about} uses a pair of dashes for the extra information?`, correct, wrong, PAREN_HINT, because);
}

function clarity(only, answer, allComma, plain, fronted) {
    return q(
        "comma-clarity",
        `Which sentence means that only the ${only}?`,
        answer,
        [allComma, plain, fronted],
        CLARITY_HINT,
        `${answer} This picks out only the ${only}. Commas around the extra clause would mean all of them.`,
    );
}

function prefixed(meaning, answer, wrong, because) {
    return q("prefix", `Which word means ${meaning}?`, answer, wrong, PREFIX_HINT, because);
}

function suffixed(meaning, answer, wrong, because) {
    return q("suffix", `Which verb means ${meaning}?`, answer, wrong, SUFFIX_HINT, because);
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

function antonym(word, answer, wrong) {
    return q(
        "antonym",
        `Which word is the opposite of "${word}"?`,
        answer,
        wrong,
        ANTONYM_HINT,
        `${answer} is the opposite of ${word}. The other choices are closer to ${word} than to its opposite.`,
    );
}

function agreement(blank, answer, wrong, because) {
    return q(
        "agreement",
        `Which word completes "${blank}"?`,
        answer,
        wrong,
        AGREEMENT_HINT,
        because,
    );
}

export const grade5 = [
    modal(
        "Which sentence shows the trip is possible but not certain?",
        "We might visit the museum.",
        ["We will visit the museum.", "We must visit the museum.", "We visited the museum."],
        "We might visit the museum. Might means it is possible, not promised. Will is certain, must is a rule, and visited already happened.",
    ),
    modal(
        "Which sentence shows a rule that has to be followed?",
        "You must wear a coat.",
        ["You might wear a coat.", "You could wear a coat.", "You wore a coat."],
        "You must wear a coat. Must means it has to happen. Might and could only show it is possible.",
    ),
    modal(
        'Which word is the modal verb in "You should drink some water"?',
        "should",
        ["drink", "some", "water"],
        "Should is the modal verb. It gives advice beside the main action drink. Some and water are not modal verbs.",
    ),
    modal(
        "Which sentence means the match is definitely happening tomorrow?",
        "We will play tomorrow.",
        ["We might play tomorrow.", "We could play tomorrow.", "We played yesterday."],
        "We will play tomorrow. Will means it is definite. Might and could leave it unsure, and played yesterday is already over.",
    ),
    modal(
        "Which sentence uses a modal verb to show she is able to swim?",
        "She can swim a length.",
        ["She swims every day.", "She might swim a length.", "She swam a length."],
        "She can swim a length. Can is the modal verb that shows ability. Swims and swam have no modal, and might shows possibility.",
    ),
    modal(
        "Which sentence gives gentle advice, not an order?",
        "You should rest now.",
        ["You must rest now.", "You might rest now.", "Rest now please."],
        "You should rest now. Should gives gentle advice. Must is an order, might is only possible, and Rest now please is a command.",
    ),
    modal(
        "Which sentence asks politely if opening the window is possible?",
        "Could we open the window?",
        ["Open the window.", "We open the window.", "We opened the window."],
        "Could we open the window? Could asks politely about a possibility. The others command or state it.",
    ),
    modal(
        'Which word shows the speaker is not sure in "____ the keys are in the bag"?',
        "Perhaps",
        ["Surely", "Definitely", "Certainly"],
        "Perhaps shows the speaker is not sure. Surely, definitely, and certainly all sound sure.",
    ),

    relativeSentence(
        "boy",
        "The boy who won the race smiled.",
        ["The boy won the race.", "The boy smiled after the race.", "Did the boy win the race?"],
        "The boy who won the race smiled. Who won the race is a relative clause about the boy. The other sentences have no relative clause.",
    ),
    relativeSentence(
        "tree",
        "The tree which lost its leaves is an oak.",
        ["The tree lost its leaves.", "Is the tree an oak?", "The tree is an oak and it lost its leaves."],
        "The tree which lost its leaves is an oak. Which lost its leaves is a relative clause about the tree.",
    ),
    relativeWord(
        "The book that I borrowed is long.",
        "that",
        ["book", "borrowed", "long"],
        "That starts the relative clause that I borrowed. It tells us which book. Book is the naming word, and long describes it.",
    ),
    relativeWord(
        "The town where I live is quiet.",
        "where",
        ["town", "live", "quiet"],
        "Where starts the relative clause where I live. It tells us about the town. Town is the naming word, and quiet describes it.",
    ),
    relativeWord(
        "The day when we met was sunny.",
        "when",
        ["day", "met", "sunny"],
        "When starts the relative clause when we met. It tells us about the day. Day is the naming word, and sunny describes it.",
    ),
    relativeWord(
        "The player whose boot came off laughed.",
        "whose",
        ["player", "boot", "laughed"],
        "Whose starts the relative clause whose boot came off. It tells us about the player. Boot is a naming word, and laughed is the action.",
    ),

    brackets(
        "brother",
        "My brother (the tall one) plays football.",
        [
            "My brother the tall one) plays football.",
            "My brother (the tall one plays football.",
            "My brother the (tall one plays football.",
        ],
        "My brother (the tall one) plays football. The brackets are a pair around only the extra words. My brother plays football still makes sense without them.",
    ),
    brackets(
        "cat",
        "Our cat (the grey one) sleeps all day.",
        [
            "Our cat the grey one) sleeps all day.",
            "Our cat (the grey one sleeps all day.",
            "Our cat the (grey one sleeps all day.",
        ],
        "Our cat (the grey one) sleeps all day. The brackets are a pair around only the extra words.",
    ),
    commas(
        "river",
        "The river, which was cold, looked blue.",
        [
            "The river which was cold looked blue.",
            "The river, which was cold looked blue.",
            "The river which was cold, looked blue.",
        ],
        "The river, which was cold, looked blue. A pair of commas holds the extra information. The river looked blue still makes sense without it.",
    ),
    commas(
        "cake",
        "The cake, which we baked, was gooey.",
        [
            "The cake which we baked was gooey.",
            "The cake, which we baked was gooey.",
            "The cake which we baked, was gooey.",
        ],
        "The cake, which we baked, was gooey. A pair of commas holds the extra information.",
    ),
    dashes(
        "answer",
        "The answer — I checked twice — is twelve.",
        [
            "The answer I checked twice — is twelve.",
            "The answer — I checked twice is twelve.",
            "The answer I checked twice is twelve.",
        ],
        "The answer — I checked twice — is twelve. A pair of dashes holds the extra information. The answer is twelve still makes sense without it.",
    ),
    dashes(
        "uncle",
        "My uncle — a keen gardener — grows beans.",
        [
            "My uncle a keen gardener — grows beans.",
            "My uncle — a keen gardener grows beans.",
            "My uncle a keen gardener grows beans.",
        ],
        "My uncle — a keen gardener — grows beans. A pair of dashes holds the extra information.",
    ),

    clarity(
        "smiling children got a sticker",
        "The children who were smiling got a sticker.",
        "The children, who were smiling, got a sticker.",
        "The children got a sticker.",
        "Smiling, the children got a sticker.",
    ),
    clarity(
        "muddy dogs came inside",
        "The dogs that were muddy came inside.",
        "The dogs, that were muddy, came inside.",
        "The dogs came inside.",
        "Muddy, the dogs came inside.",
    ),
    clarity(
        "cakes with cherries were sold",
        "The cakes which had cherries were sold.",
        "The cakes, which had cherries, were sold.",
        "The cakes were sold.",
        "With cherries, the cakes were sold.",
    ),
    clarity(
        "pupils who finished early left",
        "The pupils who finished early left.",
        "The pupils, who finished early, left.",
        "The pupils left.",
        "Early, the pupils left.",
    ),

    prefixed("to write something again", "rewrite", ["writing", "written", "writes"], "Rewrite means to write something again. The prefix re- means again."),
    prefixed("to read something wrongly", "misread", ["reread", "reading", "unread"], "Misread means to read something wrongly. The prefix mis- means wrongly. Reread would mean to read again."),
    prefixed("to go out of sight, the opposite of appear", "disappear", ["reappear", "appearance", "appearing"], "Disappear means to go out of sight. The prefix dis- makes the opposite. Reappear would mean to appear again."),
    prefixed("to hold the opposite view", "disagree", ["reagree", "agreeing", "agreement"], "Disagree means to hold the opposite view. The prefix dis- makes the opposite."),
    prefixed("to use something again", "reuse", ["misuse", "useful", "using"], "Reuse means to use something again. The prefix re- means again. Misuse would mean to use it wrongly."),
    prefixed("to cook something for too long", "overcook", ["uncook", "recook", "cooking"], "Overcook means to cook something for too long. The prefix over- means too much."),
    prefixed("to put something in the wrong place", "misplace", ["replace", "placing", "places"], "Misplace means to put something in the wrong place. The prefix mis- means wrongly."),
    prefixed("to build something again", "rebuild", ["unbuild", "building", "builds"], "Rebuild means to build something again. The prefix re- means again."),

    suffixed("to make something simple", "simplify", ["simply", "simple", "simplest"], "Simplify means to make something simple. The ending ify makes it a doing word."),
    suffixed("to make something pure", "purify", ["purely", "pure", "purer"], "Purify means to make something pure. The ending ify makes it a doing word."),
    suffixed("to make something solid", "solidify", ["solidly", "solid", "solider"], "Solidify means to make something solid. The ending ify makes it a doing word."),
    suffixed("to make something active", "activate", ["active", "actively", "action"], "Activate means to make something active. The ending ate makes it a doing word."),
    suffixed("to make something modern", "modernise", ["modern", "modernly", "moderns"], "Modernise means to make something modern. The ending ise makes it a doing word."),
    suffixed("to tell people about a product", "advertise", ["advert", "adventure", "adverb"], "Advertise means to tell people about a product. Adventure and adverb are different words."),

    synonym("begin", "start", ["end", "stop", "finish"]),
    synonym("brave", "courageous", ["scared", "timid", "afraid"]),
    synonym("quiet", "silent", ["loud", "noisy", "rowdy"]),
    synonym("difficult", "hard", ["easy", "simple", "clear"]),
    synonym("repair", "mend", ["break", "drop", "lose"]),
    synonym("brief", "short", ["long", "endless", "late"]),
    synonym("assist", "help", ["hinder", "block", "halt"]),
    synonym("ancient", "old", ["modern", "new", "recent"]),

    antonym("ancient", "modern", ["old", "historic", "aged"]),
    antonym("arrival", "departure", ["coming", "entrance", "approach"]),
    antonym("victory", "defeat", ["win", "triumph", "success"]),
    antonym("scarce", "plentiful", ["rare", "few", "limited"]),
    antonym("generous", "selfish", ["kind", "giving", "helpful"]),
    antonym("expand", "shrink", ["grow", "stretch", "swell"]),
    antonym("permanent", "temporary", ["lasting", "endless", "fixed"]),
    antonym("conceal", "reveal", ["hide", "cover", "bury"]),

    agreement(
        "The pile of books ____ on the desk right now",
        "is",
        ["are", "were", "be"],
        "The head word is pile, one thing, so right now we say is. Are would match books, but books is not the head word. Were is the past, and be does not finish the sentence.",
    ),
    agreement(
        "Everyone ____ a pencil right now",
        "needs",
        ["need", "needing", "needed"],
        "Everyone means each person, one at a time, so right now we say needs. Need would match they. Needing is not a full doing word here, and needed is the past.",
    ),
    agreement(
        "The dogs in the kennel ____ hungry right now",
        "are",
        ["is", "am", "be"],
        "The head word is dogs, more than one, so right now we say are. Is would match kennel, but kennel is not the head word.",
    ),
    agreement(
        "The bunch of flowers ____ fresh right now",
        "is",
        ["are", "were", "be"],
        "The head word is bunch, one thing, so right now we say is. Are would match flowers, but flowers is not the head word.",
    ),
    agreement(
        "Each of the players ____ a bib right now",
        "wears",
        ["wear", "wearing", "wore"],
        "Each means every single player, one at a time, so right now we say wears. Wear would match they. Wearing needs a helper, and wore is the past.",
    ),
    agreement(
        "The children in the photo ____ smiling right now",
        "are",
        ["is", "am", "be"],
        "The head word is children, more than one, so right now we say are. Is would not match children.",
    ),
];
