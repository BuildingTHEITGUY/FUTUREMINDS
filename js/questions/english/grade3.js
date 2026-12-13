import { q } from "./item.js";

// Year 3 (Appendix 2): a/an by sound, prefixes super-/anti-/auto-,
// prepositions, conjunctions, present perfect, inverted commas,
// word families, and adverbs of time or cause.

const ARTICLE_HINT = "Use an before a vowel sound and a before a consonant sound. Listen, do not only look at the letter.";
const PREFIX_HINT = "A prefix is a group of letters added to the start of a word to change its meaning.";
const PREPOSITION_HINT = "A preposition shows where, when, or how something is related to a naming word.";
const CONJUNCTION_HINT = "A conjunction joins two parts of a sentence.";
const PERFECT_HINT = "The present perfect uses has or have with the third form of the doing word.";
const SPEECH_HINT = "Spoken words sit inside speech marks. Put a comma before them, and keep the stop inside the closing mark.";
const FAMILY_HINT = "Words in a family share a root and a meaning, even when an ending is added.";
const ADVERB_HINT = "An adverb can tell us when something happens, or why it follows.";

function article(phrase) {
    const sound = phrase.toLowerCase();
    const useAn = sound.startsWith("hour") || (!sound.startsWith("uni") && /^[aeiou]/.test(sound));
    const answer = useAn ? "an" : "a";
    const why = useAn
        ? `${phrase} starts with a vowel sound, so the word is an.`
        : `${phrase} starts with a consonant sound, so the word is a.`;
    return q(
        "article",
        `Which word completes "I can see ____ ${phrase}"?`,
        answer,
        answer === "an" ? ["a", "and", "at"] : ["an", "and", "at"],
        ARTICLE_HINT,
        why,
    );
}

function prefixMeaning(stem, answer, wrong, because) {
    return q("prefix", stem, answer, wrong, PREFIX_HINT, because);
}

function spot(topic, hint, sentence, answer, wrong, because) {
    const label = topic === "preposition" ? "preposition" : topic === "conjunction-spot" ? "conjunction" : "adverb";
    return q(
        topic,
        `Which word is the ${label} in "${sentence}"?`,
        answer,
        wrong,
        hint,
        because,
    );
}

function perfect(answer, simplePast, simplePresent, continuous, verb) {
    return q(
        "present-perfect",
        `Which verb form is the present perfect of ${verb}?`,
        answer,
        [simplePast, simplePresent, continuous],
        PERFECT_HINT,
        `${answer} is the present perfect of ${verb}. ${simplePast} is the simple past, ${simplePresent} is the simple present, and ${continuous} is happening now.`,
    );
}

function speech(name, words) {
    const correct = `${name} said, "${words}."`;
    return q(
        "speech",
        `Which sentence shows ${name}'s spoken words correctly?`,
        correct,
        [
            `${name} said, ${words}.`,
            `"${name} said, ${words}."`,
            `${name} said, "${words}.`,
        ],
        SPEECH_HINT,
        `The words ${name} says are inside the marks: ${correct}`,
    );
}

function family(root, answer, wrong) {
    return q(
        "word-family",
        `Which word is built from the root "${root}"?`,
        answer,
        wrong,
        FAMILY_HINT,
        `${answer} is built from the root ${root}. The other words only look a little alike.`,
    );
}

export const grade3 = [
    ...["apple", "egg", "umbrella", "orange", "owl", "hour", "ice cream"].map(article),
    ...["dog", "book", "house", "yellow bag", "university", "union"].map(article),

    prefixMeaning('Which prefix means "against"?', "anti", ["super", "auto", "sub"], "Anti means against, as in anticlockwise. Super means more than usual, and auto means self."),
    prefixMeaning('Which prefix means "by itself" or "one\'s own"?', "auto", ["anti", "super", "sub"], "Auto means by itself or one's own, as in autobiography. Anti means against."),
    prefixMeaning('Which prefix means "above" or "more than usual"?', "super", ["anti", "auto", "sub"], "Super means above or more than usual, as in supermarket. Anti means against."),
    prefixMeaning("Which word means the opposite way to the hands of a clock?", "anticlockwise", ["clockwise", "superclockwise", "autoclockwise"], "Anticlockwise means the opposite way to the hands of a clock. The prefix anti means against."),
    prefixMeaning("Which word means a life story written by the person who lived it?", "autobiography", ["biography", "superbiography", "antibography"], "An autobiography is a life story written by the person who lived it. Auto means one's own."),
    prefixMeaning("Which word means a large shop that sells many kinds of goods?", "supermarket", ["minimarket", "antimarket", "automarket"], "A supermarket is a large shop. Super means more than usual, so it is bigger than a minimarket."),
    prefixMeaning("Which word means your own name written by you?", "autograph", ["photograph", "paragraph", "telegraph"], "An autograph is your own name written by you. Auto means one's own."),
    prefixMeaning("Which word means something that works against germs on a cut?", "antiseptic", ["septic", "superseptic", "autoseptic"], "Antiseptic works against germs. Anti means against."),

    spot("preposition", PREPOSITION_HINT, "The cat sat on the mat.", "on", ["cat", "sat", "mat"], "On is the preposition. It shows where the cat sat. Cat and mat are naming words, and sat is the action."),
    spot("preposition", PREPOSITION_HINT, "The keys are under the chair.", "under", ["keys", "are", "chair"], "Under is the preposition. It shows where the keys are. Keys and chair are naming words."),
    spot("preposition", PREPOSITION_HINT, "We hid behind the shed.", "behind", ["hid", "We", "shed"], "Behind is the preposition. It shows where we hid. Shed is a naming word, and hid is the action."),
    spot("preposition", PREPOSITION_HINT, "The pencil fell between the desks.", "between", ["pencil", "fell", "desks"], "Between is the preposition. It shows where the pencil fell. Pencil and desks are naming words."),
    spot("preposition", PREPOSITION_HINT, "She read during the lesson.", "during", ["read", "She", "lesson"], "During is the preposition. It shows when she read. Lesson is a naming word, and read is the action."),
    spot("preposition", PREPOSITION_HINT, "They walked across the bridge.", "across", ["walked", "They", "bridge"], "Across is the preposition. It shows where they walked. Bridge is a naming word, and walked is the action."),
    spot("preposition", PREPOSITION_HINT, "The bird flew over the lake.", "over", ["flew", "bird", "lake"], "Over is the preposition. It shows where the bird flew. Bird and lake are naming words."),
    spot("preposition", PREPOSITION_HINT, "He put the milk in the fridge.", "in", ["put", "milk", "fridge"], "In is the preposition. It shows where the milk went. Milk and fridge are naming words."),

    spot("conjunction-spot", CONJUNCTION_HINT, "We stayed inside because the rain was heavy.", "because", ["stayed", "rain", "heavy"], "Because is the conjunction. It joins the staying to the reason. Rain is a naming word, and heavy describes it."),
    spot("conjunction-spot", CONJUNCTION_HINT, "I brush my teeth before I go to bed.", "before", ["brush", "teeth", "bed"], "Before is the conjunction. It joins the two actions in time. Teeth and bed are naming words."),
    spot("conjunction-spot", CONJUNCTION_HINT, "We played outside after the rain stopped.", "after", ["played", "outside", "rain"], "After is the conjunction. It joins the two actions in time. Rain is a naming word, and played is the action."),
    spot("conjunction-spot", CONJUNCTION_HINT, "The dog waited while we packed the bags.", "while", ["waited", "dog", "bags"], "While is the conjunction. It joins two actions happening at the same time. Dog and bags are naming words."),
    spot("conjunction-spot", CONJUNCTION_HINT, "It was late, so we walked home.", "so", ["late", "walked", "home"], "So is the conjunction. It joins the lateness to what we did next. Home is a naming word."),
    spot("conjunction-spot", CONJUNCTION_HINT, "She takes a coat when the sky looks grey.", "when", ["takes", "coat", "sky"], "When is the conjunction. It joins the coat to the time the sky looks grey. Coat and sky are naming words."),

    perfect("has eaten", "ate", "eats", "is eating", "eat"),
    perfect("has walked", "walked", "walks", "is walking", "walk"),
    perfect("has seen", "saw", "sees", "is seeing", "see"),
    perfect("has gone", "went", "goes", "is going", "go"),
    perfect("has written", "wrote", "writes", "is writing", "write"),
    perfect("has taken", "took", "takes", "is taking", "take"),

    speech("Sam", "I am here"),
    speech("Amina", "The bus is late"),
    speech("Leo", "I can help"),
    speech("Priya", "This book is funny"),
    speech("Omar", "It is raining"),
    speech("Maya", "We can start"),

    family("help", "helper", ["heap", "heel", "hero"]),
    family("play", "playful", ["plate", "plain", "plan"]),
    family("care", "careful", ["card", "cart", "case"]),
    family("build", "builder", ["bulb", "bull", "bulk"]),
    family("friend", "friendly", ["fresh", "frost", "front"]),
    family("teach", "teacher", ["tea", "team", "tear"]),

    spot("adverb", ADVERB_HINT, "We ate lunch and then we played.", "then", ["ate", "lunch", "played"], "Then is the adverb. It tells us the playing came next. Lunch is a naming word, and ate and played are actions."),
    spot("adverb", ADVERB_HINT, "We finished the sum and next we started the story.", "next", ["finished", "sum", "story"], "Next is the adverb. It tells us the story came after the sum. Sum and story are naming words."),
    spot("adverb", ADVERB_HINT, "The bus will arrive soon at the stop.", "soon", ["arrive", "bus", "stop"], "Soon is the adverb. It tells us when the bus will arrive. Bus and stop are naming words."),
    spot("adverb", ADVERB_HINT, "The gate was locked, therefore we used the side door.", "therefore", ["locked", "gate", "door"], "Therefore is the adverb. It means 'so' or 'because of that'. Gate and door are naming words."),
];
