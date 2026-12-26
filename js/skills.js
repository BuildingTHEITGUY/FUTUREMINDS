// Skill graph for Future Minds, Year 1 to Year 8.
//
// How to add a skill:
// 1. Add the questions. An existing English topic is already a bank. A new
//    generator or a list of items can live under js/questions/.
// 2. Append one object to `skills`: id, subject, strand, year, kid-friendly
//    name, prerequisites (ids of earlier skills), a curriculum note, and a
//    source that points at the questions.
// 3. Run npm test. The graph tests reject a cycle, a missing prerequisite,
//    a skill with no questions, and a Year 1–5 question that is not in
//    exactly one skill.

import { itemProblem } from "./items/registry.js";
import { bankPool } from "./questions/banks.js";
import { isTyped, typedProblem } from "./typed-answer.js";
import { migrateQuestionBags } from "./mastery.js";
import { upperEnglish } from "./questions/english/upper.js";
import { handsOnSkills } from "./questions/hands-on/catalog.js";
import { handsOnPool } from "./questions/hands-on/pools.js";
import { poolFor } from "./questions/index.js";
import { literacyBanks } from "./questions/literacy.js";
import { upperMathsPool } from "./questions/upper-maths.js";

export const STRANDS = {
    numeracy: [
        ["number", "Number and place value"],
        ["calculate", "Addition, subtraction, multiplication and division"],
        ["fractions", "Fractions, decimals and percentages"],
        ["ratio", "Ratio and proportion"],
        ["algebra", "Algebra"],
        ["geometry", "Geometry"],
        ["measure", "Measurement"],
        ["money", "Money and time"],
        ["data", "Data and statistics"],
    ],
    literacy: [
        ["word", "Word"],
        ["sentence", "Sentence"],
        ["punctuation", "Punctuation"],
        ["text", "Text"],
    ],
};

const STRAND_IDS = {
    numeracy: new Set(STRANDS.numeracy.map(([id]) => id)),
    literacy: new Set(STRANDS.literacy.map(([id]) => id)),
};

function numeracy(id, year, strand, name, prerequisites, note, source) {
    return { id, subject: "numeracy", strand, year, name, prerequisites, note, source };
}

function literacy(id, year, strand, topic, name, prerequisites, note) {
    return {
        id,
        subject: "literacy",
        strand,
        year,
        name,
        prerequisites,
        note,
        source: { kind: "literacy", year, topic },
    };
}

function upperLiteracy(id, year, strand, topic, name, prerequisites, note) {
    return {
        id,
        subject: "literacy",
        strand,
        year,
        name,
        prerequisites,
        note,
        source: { kind: "english-upper", topic },
    };
}

const CCSS = "Common Core";

export const skills = [
    numeracy(
        "num-y1-take-away",
        1,
        "calculate",
        "Take away",
        [],
        `UK Year 1 Number: subtract one-digit numbers, including a word problem. Close to ${CCSS} 1.OA.A.1 and the first subtraction step in Singapore Primary 1.`,
        { kind: "numeracy", year: 1 },
    ),
    numeracy(
        "num-y2-steps",
        2,
        "number",
        "Count in steps",
        ["num-y1-take-away"],
        `UK Year 2: count in steps of 2, 3 and 5. This bank uses steps of 2, 3 and 4. Related to skip-counting in ${CCSS} 2.NBT.A.2.`,
        { kind: "numeracy", year: 2 },
    ),
    numeracy(
        "num-y3-signs",
        3,
        "calculate",
        "Choose the sign",
        ["num-y2-steps"],
        `UK Year 3: add, subtract, multiply and divide. Close to ${CCSS} 3.OA.A.`,
        { kind: "numeracy", year: 3, extra: "signs-variety" },
    ),
    numeracy(
        "num-y4-share",
        4,
        "calculate",
        "Share the work",
        ["num-y3-signs"],
        `UK Year 4: solve a problem that needs multiplication or division. Close to ${CCSS} 4.OA.A.2.`,
        { kind: "numeracy", year: 4, extra: "share-variety" },
    ),
    numeracy(
        "num-y5-order",
        5,
        "calculate",
        "Multiply before you add",
        ["num-y4-share"],
        `${CCSS} 5.OA.A.1 asks pupils to evaluate expressions. The UK programmes of study place the order of operations in Year 6. This existing bank stays at Year 5.`,
        { kind: "numeracy", year: 5, extra: "order-variety" },
    ),
    numeracy(
        "num-y6-fraction-of",
        6,
        "fractions",
        "Fractions of an amount",
        ["num-y4-share"],
        `UK Years 4 to 6: find a fraction of a quantity. Close to ${CCSS} 5.NF.B.4.`,
        { kind: "upper-maths", pool: "fraction-of" },
    ),
    numeracy(
        "num-y6-equivalent",
        6,
        "fractions",
        "Equivalent fractions",
        ["num-y6-fraction-of"],
        `UK Years 5 to 6: recognise equivalent fractions and simplify. Close to ${CCSS} 4.NF.A.1.`,
        { kind: "upper-maths", pool: "equivalent" },
    ),
    numeracy(
        "num-y6-decimals",
        6,
        "fractions",
        "Tenths and hundredths",
        ["num-y6-equivalent"],
        `UK Years 5 to 6: identify decimal digits, compare decimals, and add tenths. Close to ${CCSS} 5.NBT.A.3 and 5.NBT.B.7.`,
        { kind: "upper-maths", pool: "decimals" },
    ),
    numeracy(
        "num-y6-percent",
        6,
        "fractions",
        "Percentages of an amount",
        ["num-y6-decimals"],
        `UK Year 6: find a simple percentage of an amount. Close to ${CCSS} 6.RP.A.3.c.`,
        { kind: "upper-maths", pool: "percent" },
    ),
    numeracy(
        "num-y6-ratio",
        6,
        "ratio",
        "Simple ratio",
        ["num-y4-share"],
        `UK Year 6 Ratio and proportion: relative sizes of two quantities. Close to ${CCSS} 6.RP.A.1.`,
        { kind: "upper-maths", pool: "ratio" },
    ),
    numeracy(
        "num-y6-negative",
        6,
        "number",
        "Negative numbers",
        ["num-y2-steps"],
        `UK Year 6: use negative numbers in context and calculate across zero. Close to ${CCSS} 6.NS.C.5.`,
        { kind: "upper-maths", pool: "negative" },
    ),
    numeracy(
        "num-y6-algebra",
        6,
        "algebra",
        "Find the value",
        ["num-y5-order"],
        `UK Year 6 Algebra: substitute into a simple formula. Close to ${CCSS} 6.EE.A.2.`,
        { kind: "upper-maths", pool: "algebra" },
    ),
    numeracy(
        "num-y7-add-fractions",
        7,
        "fractions",
        "Add fractions",
        ["num-y6-equivalent"],
        `UK Year 6 adds fractions with different denominators. This Year 7 set consolidates that. Close to ${CCSS} 5.NF.A.1.`,
        { kind: "upper-maths", pool: "add-fractions" },
    ),
    numeracy(
        "num-y7-percent-change",
        7,
        "fractions",
        "Percentage change",
        ["num-y6-percent"],
        `UK Year 6 percentages, extended in key stage 3 to a price that goes up or down. Close to ${CCSS} 7.RP.A.3.`,
        { kind: "upper-maths", pool: "percent-change" },
    ),
    numeracy(
        "num-y7-brackets",
        7,
        "algebra",
        "Brackets first",
        ["num-y6-algebra"],
        `UK Year 6 order of operations and formulae, with brackets made explicit in Year 7. Close to ${CCSS} 6.EE.A.2.`,
        { kind: "upper-maths", pool: "brackets" },
    ),
    numeracy(
        "num-y7-across-zero",
        7,
        "number",
        "Across zero",
        ["num-y6-negative"],
        `UK Year 6 negative numbers, with more subtracting across zero in key stage 3. Close to ${CCSS} 7.NS.A.1.`,
        { kind: "upper-maths", pool: "across-zero" },
    ),
    numeracy(
        "num-y8-multiply-fractions",
        8,
        "fractions",
        "Multiply fractions",
        ["num-y7-add-fractions"],
        `UK Year 6 multiplies proper fractions. Year 8 keeps that fluent. Close to ${CCSS} 5.NF.B.4.`,
        { kind: "upper-maths", pool: "multiply-fractions" },
    ),
    numeracy(
        "num-y8-simplify-ratio",
        8,
        "ratio",
        "Simplify a ratio",
        ["num-y6-ratio"],
        `UK Year 6 ratio, simplified further in key stage 3. Close to ${CCSS} 6.RP.A.3.`,
        { kind: "upper-maths", pool: "simplify-ratio" },
    ),
    numeracy(
        "num-y8-equations",
        8,
        "algebra",
        "Two-step equations",
        ["num-y7-brackets"],
        `Key stage 3: solve a linear equation with two steps. Close to ${CCSS} 7.EE.B.4.`,
        { kind: "upper-maths", pool: "equations" },
    ),
    numeracy(
        "num-y8-percent-share",
        8,
        "fractions",
        "A share as a percentage",
        ["num-y7-percent-change"],
        `UK Year 6 and key stage 3: express one quantity as a percentage of another. Close to ${CCSS} 6.RP.A.3.c.`,
        { kind: "upper-maths", pool: "percent-share" },
    ),

    literacy("lit-y1-noun", 1, "word", "noun", "Naming words", [], "UK Appendix 2, Year 1: nouns. Close to Common Core L.1.1."),
    literacy("lit-y1-verb", 1, "sentence", "verb", "Doing words", [], "UK Appendix 2, Year 1: verbs. Close to Common Core L.1.1."),
    literacy("lit-y1-sentence", 1, "punctuation", "sentence-boundary", "Capital letters and full stops", [], "UK Appendix 2, Year 1: capital letters and full stops to demarcate sentences. Close to Common Core L.1.2."),
    literacy("lit-y1-un", 1, "word", "prefix-un", "The prefix un", [], "UK Appendix 2, Year 1: how the prefix un- changes a verb or an adjective. Close to Common Core L.1.4.b."),
    literacy("lit-y1-plural-s", 1, "word", "plural-s", "Add s", ["lit-y1-noun"], "UK Appendix 2, Year 1: regular plural noun suffixes -s. Close to Common Core L.1.1.c."),
    literacy("lit-y1-plural-es", 1, "word", "plural-es", "Add es", ["lit-y1-plural-s"], "UK Appendix 2, Year 1: regular plural noun suffixes -es. Close to Common Core L.1.1.c."),
    literacy("lit-y1-plural-irregular", 1, "word", "plural-irregular", "Special plurals", ["lit-y1-plural-s"], "UK Appendix 2, Year 1, alongside regular plurals: a few nouns change their spelling. Close to Common Core L.2.1.b, which names irregular plurals."),
    literacy("lit-y1-capital-i", 1, "punctuation", "capital-i", "Capital I", ["lit-y1-sentence"], "UK Appendix 2, Year 1: capital letters for the personal pronoun I. Close to Common Core L.1.2.a and L.K.2.a."),
    literacy("lit-y1-question", 1, "punctuation", "question-mark", "Question marks", ["lit-y1-sentence"], "UK Appendix 2, Year 1: question marks. Close to Common Core L.1.2."),
    literacy("lit-y1-exclamation", 1, "punctuation", "exclamation", "Exclamation marks", ["lit-y1-sentence"], "UK Appendix 2, Year 1: exclamation marks. Close to Common Core L.1.2."),
    literacy("lit-y1-and", 1, "sentence", "conjunction-spot", "Joining with and", ["lit-y1-noun"], "UK Appendix 2, Year 1: joining words and clauses with and. Close to Common Core L.1.1.g."),

    literacy("lit-y2-adjective", 2, "word", "adjective", "Describing words", ["lit-y1-noun"], "UK Appendix 2, Year 2: adjectives. Close to Common Core L.2.1."),
    literacy("lit-y2-adverb", 2, "word", "adverb", "How it is done", ["lit-y1-verb"], "UK Appendix 2, Year 2: -ly adverbs. Close to Common Core L.2.1.e."),
    literacy("lit-y2-superlative", 2, "word", "superlative", "The most", ["lit-y2-adjective"], "UK Appendix 2, Year 2: suffixes -er and -est. Close to Common Core L.3.1.g, which compares with -er and -est."),
    literacy("lit-y2-past", 2, "sentence", "past-tense", "Yesterday", ["lit-y1-verb"], "UK Appendix 2, Year 2: past tense. Close to Common Core L.2.1.d."),
    literacy("lit-y2-present", 2, "sentence", "present-tense", "Right now", ["lit-y1-verb"], "UK Appendix 2, Year 2: present tense. Close to Common Core L.1.1.e and L.3.1.e."),
    literacy("lit-y2-sentence-type", 2, "sentence", "sentence-type", "Four kinds of sentence", ["lit-y1-question", "lit-y1-exclamation"], "UK Appendix 2, Year 2: statements, questions, exclamations and commands. Close to Common Core L.1.1.j."),
    literacy("lit-y2-comma-list", 2, "punctuation", "comma-list", "Commas in a list", ["lit-y1-and"], "UK Appendix 2, Year 2: commas to separate items in a list. Common Core introduces commas in a series earlier, at L.1.2.c."),
    literacy("lit-y2-contraction", 2, "punctuation", "contraction", "Short forms", ["lit-y1-sentence"], "UK Appendix 2, Year 2: apostrophes to mark missing letters. Close to Common Core L.2.2.c."),
    literacy("lit-y2-possession", 2, "punctuation", "possession", "Belongs to one", ["lit-y1-noun"], "UK Appendix 2, Year 2: apostrophes to mark singular possession. Close to Common Core L.2.2.c."),
    literacy("lit-y2-conjunction", 2, "sentence", "conjunction", "Because, when, if, or, but", ["lit-y1-and"], "UK Appendix 2, Year 2: subordination (when, if, that, because) and coordination (or, and, but). Close to Common Core L.3.1.h."),
    literacy("lit-y2-agreement", 2, "sentence", "agreement", "Match the doing word", ["lit-y2-present", "lit-y1-noun"], "UK Appendix 2, Year 2: subject and verb agreement in simple present. Close to Common Core L.1.1.c and L.3.1.f."),
    literacy("lit-y2-suffix", 2, "word", "suffix", "ful and less", ["lit-y2-adjective"], "UK Appendix 2, Year 2: suffixes -ful and -less. Close to Common Core L.1.4 and L.2.4."),
    literacy("lit-y2-antonym", 2, "word", "antonym", "Opposites", ["lit-y2-adjective"], "UK Appendix 2, Year 2: vocabulary, practised here as opposites. Close to Common Core L.4.5.c, which names antonyms."),
    literacy("lit-y2-synonym", 2, "word", "synonym", "Words that match", ["lit-y2-adjective"], "UK Appendix 2, Year 2: vocabulary, practised here as near-synonyms. Close to Common Core L.4.5.c."),

    literacy("lit-y3-article", 3, "sentence", "article", "A and an", ["lit-y1-noun"], "UK Appendix 2, Year 3: a or an according to whether the next word begins with a consonant or a vowel sound. Close to Common Core L.1.1, articles as determiners."),
    literacy("lit-y3-prefix", 3, "word", "prefix", "super, anti, and auto", ["lit-y1-un"], "UK Appendix 2, Year 3: prefixes super-, anti- and auto-. Close to Common Core L.2.4.b and L.3.4.b."),
    literacy("lit-y3-preposition", 3, "sentence", "preposition", "Where, when, and how", ["lit-y1-noun"], "UK Appendix 2, Year 3: prepositions. Close to Common Core L.1.1.i and L.4.1.e."),
    literacy("lit-y3-conjunction", 3, "sentence", "conjunction-spot", "Spot the joining word", ["lit-y2-conjunction"], "UK Appendix 2, Year 3: expressing time, place and cause with conjunctions. Close to Common Core L.3.1.h."),
    literacy("lit-y3-perfect", 3, "sentence", "present-perfect", "Has and have", ["lit-y2-past"], "UK Appendix 2, Year 3: the present perfect. Close to Common Core L.5.1.b, which expands perfect verb tenses."),
    literacy("lit-y3-speech", 3, "punctuation", "speech", "Speech marks", ["lit-y1-sentence"], "UK Appendix 2, Year 3: inverted commas for direct speech. Close to Common Core L.3.2.c and L.4.2.b."),
    literacy("lit-y3-family", 3, "word", "word-family", "Word families", ["lit-y2-suffix"], "UK Appendix 2, Year 3: word families based on common words. Close to Common Core L.2.4.c and L.3.4.d."),
    literacy("lit-y3-adverb", 3, "sentence", "adverb", "When and why", ["lit-y2-adverb"], "UK Appendix 2, Year 3: adverbs of time and cause. Close to Common Core L.3.1.a."),

    literacy("lit-y4-possessive", 4, "punctuation", "possessive", "Apostrophe for one owner", ["lit-y2-possession"], "UK Appendix 2, Year 4: apostrophes for singular possession. Close to Common Core L.2.2.c and L.3.2.d."),
    literacy("lit-y4-possessive-plural", 4, "punctuation", "possessive-plural", "Apostrophe for many owners", ["lit-y4-possessive"], "UK Appendix 2, Year 4: apostrophes for plural possession. Close to Common Core L.3.2.d."),
    literacy("lit-y4-determiner", 4, "sentence", "determiner", "Determiners", ["lit-y3-article"], "UK Appendix 2, Year 4: determiners. Close to Common Core L.1.1, where articles introduce the determiner idea."),
    literacy("lit-y4-pronoun", 4, "sentence", "pronoun", "Pronouns", ["lit-y1-noun"], "UK Appendix 2, Year 4: pronouns. Close to Common Core L.1.1.d and L.4.1.a."),
    literacy("lit-y4-fronted", 4, "sentence", "fronted-adverbial", "Fronted adverbials", ["lit-y3-adverb"], "UK Appendix 2, Year 4: fronted adverbials, with a comma after them. A related idea in Common Core is introductory elements, L.4.2.c and L.5.2.b."),
    literacy("lit-y4-noun-phrase", 4, "sentence", "noun-phrase", "Expanded noun phrases", ["lit-y2-adjective"], "UK Appendix 2, Year 4: expanded noun phrases. Close to Common Core L.1.1.f and L.2.1.e."),
    literacy("lit-y4-speech", 4, "punctuation", "speech", "Punctuating speech", ["lit-y3-speech"], "UK Appendix 2, Year 4: punctuation of direct speech. Close to Common Core L.4.2.b."),
    literacy("lit-y4-standard", 4, "sentence", "standard-english", "Standard English", ["lit-y2-agreement"], "UK Appendix 2, Year 4: Standard English forms for verb inflections. Close to Common Core L.1.1 and L.4.1.g."),
    literacy("lit-y4-cohesion", 4, "text", "cohesion", "Pronouns that tie a sentence", ["lit-y4-pronoun"], "UK Appendix 2, Year 4: nouns and pronouns chosen for cohesion and to avoid repetition. Close to Common Core L.3.1.f and L.4.1."),

    literacy("lit-y5-modal", 5, "sentence", "modal", "Modal verbs", ["lit-y1-verb"], "UK Appendix 2, Year 5: modal verbs. Close to Common Core L.4.1.c."),
    literacy("lit-y5-relative", 5, "sentence", "relative-clause", "Relative clauses", ["lit-y4-pronoun"], "UK Appendix 2, Year 5: relative clauses. Close to Common Core L.4.1.a."),
    literacy("lit-y5-parenthesis", 5, "punctuation", "parenthesis", "Brackets, dashes, and pairs of commas", ["lit-y2-comma-list"], "UK Appendix 2, Year 5: brackets, dashes or commas for parenthesis. Close to Common Core L.5.2, which uses commas, and to later dash punctuation."),
    literacy("lit-y5-comma", 5, "punctuation", "comma-clarity", "Commas that change the meaning", ["lit-y5-parenthesis"], "UK Appendix 2, Year 5: commas to clarify meaning or avoid ambiguity. Close to Common Core L.5.2.a."),
    literacy("lit-y5-prefix", 5, "word", "prefix", "Prefixes that change a verb", ["lit-y3-prefix"], "UK Appendix 2, Year 5: verb prefixes such as dis-, de-, mis-, over- and re-. Close to Common Core L.4.4.b."),
    literacy("lit-y5-suffix", 5, "word", "suffix", "Endings that make verbs", ["lit-y2-suffix"], "UK Appendix 2, Year 5: converting nouns or adjectives into verbs with suffixes. Close to Common Core L.3.1 and L.4.4."),
    literacy("lit-y5-synonym", 5, "word", "synonym", "Closer synonyms", ["lit-y2-synonym"], "UK Appendix 2, Year 5: vocabulary, with synonyms used for precision. Close to Common Core L.4.5.c and L.5.5.c."),
    literacy("lit-y5-antonym", 5, "word", "antonym", "Sharper opposites", ["lit-y2-antonym"], "UK Appendix 2, Year 5: vocabulary, with antonyms. Close to Common Core L.4.5.c."),
    literacy("lit-y5-agreement", 5, "sentence", "agreement", "Agreement in a longer phrase", ["lit-y2-agreement", "lit-y4-noun-phrase"], "UK Appendix 2, Year 5, building on Year 2 agreement: the verb matches the head noun, not a noun tucked in a phrase. Close to Common Core L.3.1.f."),

    upperLiteracy(
        "lit-y6-passive",
        6,
        "sentence",
        "passive",
        "Active and passive",
        ["lit-y2-past"],
        "UK Appendix 2, Year 6: the passive voice. Often met again in middle-school language standards.",
    ),
    upperLiteracy(
        "lit-y6-colon",
        6,
        "punctuation",
        "colon",
        "Colons",
        ["lit-y2-comma-list"],
        "UK Appendix 2, Year 6: a colon to introduce a list or an explanation. Common Core teaches this mark later, around L.9-10.2, so this is an early guided start.",
    ),
    upperLiteracy(
        "lit-y7-semicolon",
        7,
        "punctuation",
        "semicolon",
        "Semicolons",
        ["lit-y6-colon"],
        "UK Appendix 2, Year 6 introduces the semicolon. Year 7 practises it to join related sentences. Common Core places it around L.9-10.2.",
    ),
    upperLiteracy(
        "lit-y7-hyphen",
        7,
        "word",
        "hyphen",
        "Hyphens that clarify",
        ["lit-y2-adjective"],
        "UK Appendix 2, Year 6: hyphens to avoid ambiguity. Practised here in Year 7 with compound describing words. Related to Common Core L.4 and later hyphen rules.",
    ),
    upperLiteracy(
        "lit-y8-subjunctive",
        8,
        "sentence",
        "subjunctive",
        "The subjunctive",
        ["lit-y5-modal", "lit-y4-standard"],
        "UK Appendix 2, Year 6: recognising subjunctive forms in formal writing. Year 8 practises wishes and requests. Common Core does not name the subjunctive as its own standard.",
    ),

    numeracy("num-y5-decimals", 5, "fractions", "Decimals and place value", ["num-y4-line-tenth"], `UK Year 5: read, compare and add decimals with tenths and hundredths. Close to ${CCSS} 5.NBT.A.3.`, { kind: "bank", pool: "y5-decimals" }),
    numeracy("num-y5-percent", 5, "fractions", "Percentages of an amount", ["num-y5-decimals"], `UK Year 5 introduction to percentages as a fraction of 100. Close to ${CCSS} 6.RP.A.3.c, started here with halves, quarters and tenths.`, { kind: "bank", pool: "y5-percent" }),
    numeracy("num-y5-factors", 5, "number", "Factors, multiples and primes", ["num-y4-share"], `UK Year 5: factors, multiples and prime numbers. Close to ${CCSS} 4.OA.B.4.`, { kind: "bank", pool: "y5-factors" }),
    numeracy("num-y5-word", 5, "calculate", "Multi-step problems", ["num-y5-order"], `UK Year 5: solve problems that need more than one step. Close to ${CCSS} 5.OA.A.2.`, { kind: "bank", pool: "y5-word" }),
    numeracy("num-y5-area", 5, "measure", "Area and perimeter", ["num-y4-area"], `UK Year 5: measure and calculate the perimeter and area of rectangles. Close to ${CCSS} 4.MD.A.3.`, { kind: "bank", pool: "y5-area" }),

    numeracy("num-y1-shapes", 1, "geometry", "Flat shapes", [], `UK Year 1 geometry: recognise 2D shapes. Close to ${CCSS} 1.G.A.1.`, { kind: "bank", pool: "y1-shapes" }),
    numeracy("num-y2-shapes3d", 2, "geometry", "Solid shapes", ["num-y1-shapes"], `UK Year 2 geometry: recognise 3D shapes. Close to ${CCSS} 1.G.A.2.`, { kind: "bank", pool: "y2-shapes3d" }),
    numeracy("num-y3-symmetry", 3, "geometry", "Lines of symmetry", ["num-y2-shapes3d"], `UK Year 3? symmetry is named in Year 4, practised here with folding. Close to ${CCSS} 4.G.A.3.`, { kind: "bank", pool: "y3-symmetry" }),
    numeracy("num-y4-angles", 4, "geometry", "Right angles and turns", ["num-y3-symmetry"], `UK Year 4 geometry: identify acute and obtuse angles and right angles. Close to ${CCSS} 4.MD.C.5.`, { kind: "bank", pool: "y4-angles" }),
    numeracy("num-y5-coords", 5, "geometry", "Points on a grid", ["num-y4-angles"], `UK Year 5? coordinates are named in Year 6, started here with across and up. Close to ${CCSS} 5.G.A.1.`, { kind: "bank", pool: "y5-coords" }),
    numeracy("num-y6-angles", 6, "geometry", "Angles in shapes", ["num-y4-angles"], `UK Year 6 geometry: angles on a straight line and in a triangle. Close to ${CCSS} 7.G.B.5.`, { kind: "bank", pool: "y6-angles" }),
    numeracy("num-y7-coords", 7, "geometry", "Midpoints and reflections", ["num-y5-coords"], `Key stage 3 coordinates: midpoints and simple reflections. Close to ${CCSS} 6.G.A.3.`, { kind: "bank", pool: "y7-coords" }),
    numeracy("num-y8-geometry", 8, "geometry", "Shape properties", ["num-y6-angles"], `Key stage 3 geometry: angle sums and regular polygons. Close to ${CCSS} 7.G.B.`, { kind: "bank", pool: "y8-geometry" }),

    numeracy("num-y1-length", 1, "measure", "Longer and shorter", [], `UK Year 1 measurement: compare lengths. Close to ${CCSS} 1.MD.A.1.`, { kind: "bank", pool: "y1-length" }),
    numeracy("num-y2-units", 2, "measure", "Centimetres and metres", ["num-y1-length"], `UK Year 2 measurement: use centimetres and metres. Close to ${CCSS} 2.MD.A.1.`, { kind: "bank", pool: "y2-units" }),
    numeracy("num-y3-perimeter", 3, "measure", "Perimeter", ["num-y2-units"], `UK Year 3 measurement: measure the perimeter of simple shapes. Close to ${CCSS} 3.MD.D.8.`, { kind: "bank", pool: "y3-perimeter" }),
    numeracy("num-y4-area", 4, "measure", "Area of rectangles", ["num-y3-perimeter"], `UK Year 4? area is formalised in Year 5, started here with counting squares. Close to ${CCSS} 3.MD.C.7.`, { kind: "bank", pool: "y4-area" }),
    numeracy("num-y6-volume", 6, "measure", "Volume of cuboids", ["num-y5-area"], `UK Year 6? volume is met in key stage 3, started here with cuboids. Close to ${CCSS} 5.MD.C.5.`, { kind: "bank", pool: "y6-volume" }),
    numeracy("num-y7-convert", 7, "measure", "Unit conversions", ["num-y6-volume"], `Key stage 3 measurement: convert metric units. Close to ${CCSS} 5.MD.A.1.`, { kind: "bank", pool: "y7-convert" }),
    numeracy("num-y8-volume", 8, "measure", "Volume problems", ["num-y6-volume"], `Key stage 3: solve volume problems with cubes and cuboids. Close to ${CCSS} 6.G.A.2.`, { kind: "bank", pool: "y8-volume" }),

    numeracy("num-y1-clock", 1, "money", "O'clock and half past", [], `UK Year 1: tell the time to the hour and half past. Close to ${CCSS} 1.MD.B.3.`, { kind: "bank", pool: "y1-clock" }),
    numeracy("num-y2-coins", 2, "money", "Coins and change", ["num-y1-clock"], `UK Year 2: recognise coins and find simple change. Close to ${CCSS} 2.MD.C.8.`, { kind: "bank", pool: "y2-coins" }),
    numeracy("num-y3-time", 3, "money", "Minutes past the hour", ["num-y1-clock"], `UK Year 3: tell the time to the minute. Close to ${CCSS} 2.MD.C.7.`, { kind: "bank", pool: "y3-time" }),
    numeracy("num-y4-change", 4, "money", "Making change", ["num-y2-coins"], `UK Year 4: solve money problems and give change. Close to ${CCSS} 2.MD.C.8 extended.`, { kind: "bank", pool: "y4-change" }),
    numeracy("num-y5-elapsed", 5, "money", "Elapsed time", ["num-y3-time"], `UK Year 5? duration problems with minutes past the hour. Close to ${CCSS} 3.MD.A.1.`, { kind: "bank", pool: "y5-elapsed" }),
    numeracy("num-y6-budget", 6, "money", "Simple budgets", ["num-y4-change"], `UK Year 6: solve money problems with more than one step. Close to ${CCSS} 4.MD.A.2.`, { kind: "bank", pool: "y6-budget" }),
    numeracy("num-y7-time", 7, "money", "24-hour time", ["num-y5-elapsed"], `Key stage 3: use 24-hour time and longer durations. Close to ${CCSS} 4.MD.A.2.`, { kind: "bank", pool: "y7-time" }),
    numeracy("num-y8-budget", 8, "money", "Budgets and percentages", ["num-y6-budget"], `Key stage 3: plan a simple budget, including a percentage spend. Close to ${CCSS} 7.RP.A.3.`, { kind: "bank", pool: "y8-budget" }),

    numeracy("num-y1-tables", 1, "data", "Simple tables", [], `UK Year 1? tables and pictograms start in Year 2, with a first look here. Close to ${CCSS} 1.MD.C.4.`, { kind: "bank", pool: "y1-tables" }),
    numeracy("num-y2-tally", 2, "data", "Tallies and pictograms", ["num-y1-tables"], `UK Year 2 statistics: interpret pictograms and tallies. Close to ${CCSS} 2.MD.D.10.`, { kind: "bank", pool: "y2-tally" }),
    numeracy("num-y3-charts", 3, "data", "Bar charts", ["num-y2-tally"], `UK Year 3 statistics: interpret bar charts. Close to ${CCSS} 3.MD.B.3.`, { kind: "bank", pool: "y3-charts" }),
    numeracy("num-y4-charts", 4, "data", "Tables and line graphs", ["num-y3-charts"], `UK Year 4 statistics: interpret tables and simple graphs. Close to ${CCSS} 3.MD.B.3.`, { kind: "bank", pool: "y4-charts" }),
    numeracy("num-y5-average", 5, "data", "Mean, median and range", ["num-y4-charts"], `UK Year 5? averages are formalised later, started here with small sets. Close to ${CCSS} 6.SP.B.5.`, { kind: "bank", pool: "y5-average" }),
    numeracy("num-y6-stats", 6, "data", "Averages and range", ["num-y5-average"], `UK Year 6 statistics: calculate mean, median, mode and range. Close to ${CCSS} 6.SP.B.5.`, { kind: "bank", pool: "y6-stats" }),
    numeracy("num-y7-chance", 7, "data", "Simple probability", ["num-y6-stats"], `Key stage 3: find a simple probability as a fraction. Close to ${CCSS} 7.SP.C.5.`, { kind: "bank", pool: "y7-chance" }),
    numeracy("num-y8-stats", 8, "data", "Compare data sets", ["num-y6-stats"], `Key stage 3: compare sets with averages, range and simple chance. Close to ${CCSS} 7.SP.B.3.`, { kind: "bank", pool: "y8-stats" }),

    upperLiteracy("lit-y6-clauses", 6, "sentence", "clauses", "Clauses and combining", ["lit-y5-relative"], "UK Appendix 2, Year 6? combining clauses with joining words. Close to Common Core L.5.1."),
    upperLiteracy("lit-y6-dash", 6, "punctuation", "dash", "Hyphens and dashes", ["lit-y5-parenthesis"], "UK Appendix 2, Year 5 and Year 6: hyphens and dashes to clarify meaning."),
    upperLiteracy("lit-y6-cohesion", 6, "text", "y6-cohesion", "Paragraph links", ["lit-y4-cohesion"], "UK Appendix 2, Year 6 text: cohesive devices and paragraph links. Close to Common Core L.6.1."),
    upperLiteracy("lit-y6-register", 6, "text", "y6-register", "Formal and informal", ["lit-y4-standard"], "UK Appendix 2: formal and informal register, practised from Year 6. Close to Common Core L.6.3."),
    upperLiteracy("lit-y6-edit", 6, "text", "y6-edit", "Concise editing", ["lit-y6-cohesion"], "UK writing aims: edit for concision and clarity. Close to Common Core W.6.5."),

    upperLiteracy("lit-y7-combine", 7, "sentence", "combine", "Sentence combining", ["lit-y6-clauses"], "Key stage 3: combine clauses with although, who and clear stops."),
    upperLiteracy("lit-y7-dash", 7, "punctuation", "y7-dash", "Dashes for asides", ["lit-y6-dash"], "UK Appendix 2: dashes for parenthesis, practised further in Year 7."),
    upperLiteracy("lit-y7-ambiguity", 7, "text", "ambiguity", "Ambiguity and precision", ["lit-y5-comma"], "UK Appendix 2, Year 5 commas for ambiguity, extended in Year 7 to precise word choice."),
    upperLiteracy("lit-y7-cohesion", 7, "text", "y7-cohesion", "Linking paragraphs", ["lit-y6-cohesion"], "Key stage 3 text craft: linkers that show result, example and contrast."),
    upperLiteracy("lit-y7-register", 7, "text", "y7-register", "Register for purpose", ["lit-y6-register"], "Key stage 3: choose formal or informal register for the reader."),

    upperLiteracy("lit-y8-passive", 8, "sentence", "y8-passive", "Active and passive review", ["lit-y6-passive"], "UK Appendix 2, Year 6 passive voice, kept fluent in Year 8."),
    upperLiteracy("lit-y8-stops", 8, "punctuation", "y8-stops", "Colons and semicolons", ["lit-y7-semicolon"], "UK Appendix 2, Year 6 colons and semicolons, practised again in Year 8."),
    upperLiteracy("lit-y8-precision", 8, "text", "y8-precision", "Precise wording", ["lit-y7-ambiguity"], "Key stage 3: choose precise words and remove ambiguity."),
    upperLiteracy("lit-y8-edit", 8, "text", "y8-edit", "Edit for concision", ["lit-y6-edit"], "Key stage 3 writing: edit for concision without losing meaning."),
    upperLiteracy("lit-y8-register", 8, "text", "y8-register", "Formal register", ["lit-y7-register"], "Key stage 3: sustain a formal register in letters and speeches."),
    upperLiteracy("lit-y8-cohesion", 8, "text", "y8-cohesion", "Cohesion across a text", ["lit-y7-cohesion"], "Key stage 3: topic sentences, reference and linkers across a text."),
];

skills.push(...handsOnSkills);

const byId = new Map(skills.map((skill) => [skill.id, skill]));

export function skillById(id) {
    const skill = byId.get(id);
    if (!skill) throw new Error(`Unknown skill: ${id}`);
    return skill;
}

export function strandLabel(subject, strand) {
    const row = STRANDS[subject]?.find(([id]) => id === strand);
    return row ? row[1] : strand;
}

function asPlayable(item) {
    if (item && typeof item.type === "string" && item.type !== "multiple-choice") return { ...item };
    const playable = {
        text: item.text,
        correct: item.correct ?? item.answer,
        options: item.options,
        hint: item.hint,
        explanation: item.explanation,
    };
    if (item?.visual) playable.visual = item.visual;
    return playable;
}

let stemIndex = null;

function stemMap() {
    if (stemIndex) return stemIndex;
    stemIndex = new Map();
    for (const skill of skills) {
        for (const item of poolForSkill(skill)) {
            const key = `${skill.subject}:${item.text}`;
            if (!stemIndex.has(key)) stemIndex.set(key, skill);
        }
    }
    return stemIndex;
}

// The skill a played question should update. Topic and year win, so a stem
// that also lives in an earlier year still counts for the year being played.
export function skillForQuestion(subject, year, spec) {
    if (spec?.topic) {
        const topical = skills.find((skill) => skill.subject === subject && skill.year === year && skill.source.topic === spec.topic);
        if (topical) return topical;
    }
    return stemMap().get(`${subject}:${spec?.text}`) || null;
}

function distinctHints(pool) {
    const seen = new Map();
    return pool.map((item) => {
        const base = typeof item.hint === "string" ? item.hint.trim() : "";
        const count = seen.get(base) || 0;
        seen.set(base, count + 1);
        if (!base || count === 0) return item;
        const answer = String(item.correct ?? item.answer ?? "").trim();
        const snippet = String(item.text || "").replace(/\s+/g, " ").trim().slice(0, 48);
        let hint = `${base} Stay with this question: ${snippet}`;
        if (answer.length >= 3 && hint.toLowerCase().includes(answer.toLowerCase())) {
            hint = `${base} Stay with the wording of this question only.`;
        }
        return { ...item, hint };
    }).map((item) => {
        if ((item.explanation || "").trim().length >= 24) return item;
        return { ...item, explanation: `${item.explanation} Check the working once more.`.trim() };
    });
}

export function poolForSkill(skill) {
    const source = skill.source;
    let pool = [];
    if (source.kind === "numeracy") {
        const base = poolFor("numeracy", source.year);
        const extra = source.extra ? bankPool(source.extra) : [];
        pool = [...base, ...extra].map(asPlayable);
    } else if (source.kind === "literacy") {
        const bank = literacyBanks[source.year] || [];
        // Year 2 and Year 5 both ask the synonym of "begin". It belongs to
        // the earlier skill so the stem has one home.
        const items = bank.filter((item) => item.topic === source.topic && !(skill.id === "lit-y5-synonym" && item.text === 'Which word means the same as "begin"?'));
        pool = items.map(asPlayable);
    } else if (source.kind === "english-upper") {
        pool = upperEnglish.filter((item) => item.topic === source.topic).map(asPlayable);
    } else if (source.kind === "upper-maths") {
        pool = upperMathsPool(source.pool).map(asPlayable);
    } else if (source.kind === "hands-on") {
        pool = handsOnPool(source.activity).map(asPlayable);
    } else if (source.kind === "bank") {
        pool = bankPool(source.pool).map(asPlayable);
    } else {
        throw new Error(`Unknown source for ${skill.id}`);
    }
    return distinctHints(pool);
}

export function bagGroupsForSlot(slot) {
    const match = /^(numeracy|literacy):([1-5])$/.exec(slot);
    if (!match) return null;
    const subject = match[1];
    const year = Number(match[2]);
    return skills
        .filter((skill) => skill.subject === subject && skill.year === year && (skill.source.kind === "literacy" || skill.source.kind === "numeracy"))
        .map((skill) => ({
            id: skill.id,
            stems: poolForSkill(skill).filter((item) => !item.type || item.type === "multiple-choice").map((item) => item.text),
        }));
}

export function migrateStoredBags(storage) {
    migrateQuestionBags(storage, bagGroupsForSlot);
}

function fairProblem(skill, item) {
    if (isTyped(item)) {
        const problem = typedProblem(item);
        return problem ? `${skill.id} ${problem}: ${item.text}` : null;
    }
    if (item?.type && item.type !== "multiple-choice") {
        const problem = itemProblem(item);
        return problem ? `${skill.id} ${problem}: ${item.text}` : null;
    }
    const options = (item.options || []).map(String);
    if (options.length !== 4 || new Set(options).size !== 4) return `${skill.id} needs 4 different choices: ${item.text}`;
    if (!options.includes(String(item.correct))) return `${skill.id} key is missing: ${item.text}`;
    if (typeof item.hint !== "string" || !item.hint.trim()) return `${skill.id} needs a hint: ${item.text}`;
    if (typeof item.explanation !== "string" || !item.explanation.trim()) return `${skill.id} needs an explanation: ${item.text}`;
    return null;
}

export function graphProblems() {
    const problems = [];
    const seenIds = new Set();
    for (const skill of skills) {
        if (seenIds.has(skill.id)) problems.push(`duplicate id ${skill.id}`);
        seenIds.add(skill.id);
        if (skill.subject !== "numeracy" && skill.subject !== "literacy") problems.push(`bad subject ${skill.id}`);
        if (!STRAND_IDS[skill.subject]?.has(skill.strand)) problems.push(`bad strand ${skill.id}`);
        if (!Number.isInteger(skill.year) || skill.year < 1 || skill.year > 8) problems.push(`bad year ${skill.id}`);
        if (typeof skill.name !== "string" || !skill.name.trim()) problems.push(`missing name ${skill.id}`);
        if (typeof skill.note !== "string" || skill.note.trim().length < 20) problems.push(`thin note ${skill.id}`);
        if (!Array.isArray(skill.prerequisites)) problems.push(`prerequisites not a list ${skill.id}`);
    }

    for (const skill of skills) {
        for (const pre of skill.prerequisites || []) {
            if (pre === skill.id) problems.push(`self prerequisite ${skill.id}`);
            const earlier = byId.get(pre);
            if (!earlier) problems.push(`missing prerequisite ${pre} for ${skill.id}`);
            else if (earlier.year > skill.year) problems.push(`later prerequisite ${pre} for ${skill.id}`);
        }
    }

    const colour = new Map();
    function visit(id, stack) {
        const mark = colour.get(id);
        if (mark === "grey") {
            problems.push(`cycle ${[...stack, id].join(" -> ")}`);
            return;
        }
        if (mark === "black") return;
        const skill = byId.get(id);
        if (!skill) return;
        colour.set(id, "grey");
        for (const pre of skill.prerequisites) visit(pre, [...stack, id]);
        colour.set(id, "black");
    }
    for (const skill of skills) visit(skill.id, []);

    const owners = new Map();
    for (const skill of skills) {
        let pool = [];
        try {
            pool = poolForSkill(skill);
        } catch (error) {
            problems.push(`${skill.id} pool failed: ${error.message}`);
            continue;
        }
        if (pool.length === 0) problems.push(`no questions ${skill.id}`);
        const texts = new Set();
        for (const item of pool) {
            if (texts.has(item.text)) problems.push(`duplicate stem in ${skill.id}: ${item.text}`);
            texts.add(item.text);
            const fair = fairProblem(skill, item);
            if (fair) problems.push(fair);
            const key = `${skill.subject}:${item.text}`;
            if (!owners.has(key)) owners.set(key, []);
            owners.get(key).push(skill.id);
        }
    }
    for (const [key, ids] of owners) {
        if (ids.length > 1) problems.push(`shared question ${key} -> ${ids.join(", ")}`);
    }
    for (const subject of ["numeracy", "literacy"]) {
        for (const year of [1, 2, 3, 4, 5]) {
            for (const item of poolFor(subject, year)) {
                const key = `${subject}:${item.text}`;
                if (!owners.has(key)) problems.push(`unmapped ${key}`);
            }
        }
    }
    for (const year of [1, 2, 3, 4, 5, 6, 7, 8]) {
        for (const subject of ["numeracy", "literacy"]) {
            if (!skills.some((skill) => skill.subject === subject && skill.year === year)) {
                problems.push(`no ${subject} skill in year ${year}`);
            }
        }
    }
    return problems;
}

export function countsByYearAndStrand() {
    const rows = [];
    for (const year of [1, 2, 3, 4, 5, 6, 7, 8]) {
        for (const subject of ["numeracy", "literacy"]) {
            for (const [strand] of STRANDS[subject]) {
                const count = skills.filter((skill) => skill.year === year && skill.subject === subject && skill.strand === strand).length;
                if (count > 0) rows.push({ year, subject, strand, count });
            }
        }
    }
    return rows;
}
