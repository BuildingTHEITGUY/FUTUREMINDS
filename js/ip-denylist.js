// Borrowed names and phrases that must not appear in FutureMinds.
// Add a lowercase phrase to bannedTerms. tests/unit/ip-denylist.test.js
// scans the repository, skips this file, and fails if any phrase returns.
// Matching is case-insensitive and stops at letters and digits, so a shorter
// word inside a longer one (a slogan inside a curriculum word) does not count.

export const bannedTerms = [
    // Anime and game characters that used to stand in for mentors.
    "naruto",
    "sasuke",
    "sakura",
    "kakashi",
    "hinata",
    "itachi",
    "dattebayo",
    "believe it!",
    "hokage",
    "genin",
    "chunin",
    "jonin",
    "sharingan",
    "rasengan",
    "chakra",
    "jutsu",
    "shadow clone",
    "hand sign",
    "konoha",
    "ninja",
    "goku",
    "vegeta",
    "piccolo",
    "frieza",
    "kakarot",
    "kamehameha",
    "saiyan",
    "over 9000",
    "9000",
    "power level",
    "dragon ball",
    // Influencers and other people's franchises.
    "mrbeast",
    "mr beast",
    "mr. beast",
    "mr.beast",
    "ishowspeed",
    "showspeed",
    "pewdiepie",
    "logan paul",
    "what's up guys",
    "10,000 points",
    "pokemon",
    "pikachu",
    "minecraft",
    "fortnite",
    "roblox",
    "disney",
    "elsa",
    "spiderman",
    "spider-man",
    "harry potter",
    "mario",
    "luigi",
    "sonic",
    "peppa",
    "barbie",
    "spongebob",
    "sponge bob",
    "bluey",
    "among us",
    "luffy",
    "youtube",
    "tiktok",
    "ginja",
    // Slang and meme lines that are not a fit for this age range.
    "sheesh",
    "rizz",
    "rizzler",
    "sigma",
    "grindset",
    "skibidi",
    "gyat",
    "gyatt",
    "mewing",
    "fanum",
    "yeet",
    "bussin",
    "no cap",
    "brainrot",
    "let him cook",
    "gonna",
    "wanna",
    "bro",
    "lol",
];

function compile(term) {
    const parts = term.trim().split(/\s+/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return new RegExp(`(?:^|[^A-Za-z0-9])${parts.join("\\s+")}(?![A-Za-z0-9])`, "i");
}

const compiled = bannedTerms.map((term) => ({ term, pattern: compile(term) }));

export function violationsIn(text) {
    const found = [];
    for (const entry of compiled) {
        if (entry.pattern.test(text)) found.push(entry.term);
    }
    return found;
}
