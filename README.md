# Future Minds

Future Minds is a gamified maths and English grammar game for kids, from Year 1 through Year 8. Home offers one start button and two lands, Number Wilds and Grammar Coast. Each land opens the adventure map for that subject:

- **Numeracy** — word problems, patterns, operators, and order of operations, then fractions, decimals, percentages, ratio, negative numbers, simple algebra, geometry, measurement, money and time, and data
- **Literacy** — English grammar and vocabulary, graded to follow UK National Curriculum Appendix 2 from Year 1 to Year 6, with clauses, cohesion, register and concise editing practised through Year 8

The live site is [kids.buildingtheitguy.com](https://kids.buildingtheitguy.com/).

The game is static files: `index.html`, `style.css`, and the modules under `js/`. There is no build step. Serve the folder as-is. The browser loads `js/main.js` as a native module, which needs that server. The Node tooling in this repo is for tests only and is not part of the deployed site.

Early readers can tap Listen to hear Noor's greeting, a question, a worked example, a hint, feedback, or a Leader Mission. Reading uses the browser's own speech, works offline, and is wrapped in `js/read-aloud.js`. Sound on or Muted is stored under `futureminds.audio.v1`. Years 1 and 2 also show a small picture cue beside the question, and the adventure map marks each strand with a simple icon.

Leader missions are short stories with the same mentors. A child answers a few real questions from the skill banks, then makes a values choice that often has more than one good answer. Finishing a mission earns a character badge. Mission progress is stored separately from skill progress.

Question generators live in `js/questions/` (one file per subject, with the English bank split by grade under `js/questions/english/`). Geometry, measurement, money and time, and data questions can carry a `visual` spec. `js/question-visuals.js` draws that spec as an inline SVG on the practice screen, with a text alternative that describes the diagram. Years 5 to 8 add decimals, percentages, factors, multi-step problems, geometry, measurement, money and time, data, and later grammar. Years 5 to 8 also include typed answers for concise values. The warm-up stays on multiple choice. `js/skills.js` is the skill graph: each skill has an id, a strand, a year, a kid-friendly name, its prerequisites, and the questions that practise it. `js/game.js` holds the round. `js/bag.js` walks a pool in a shuffled order and saves the place in `localStorage`, so a question is not repeated until every other question in that pool has been seen, including after the page is closed. Practising one skill from the map uses a bag for that skill. `js/mastery.js` stores per-skill evidence. `js/schedule.js` mixes frontier skills with spaced review. `js/scoring.js` decides what a right or wrong answer does. Mentors and celebration lines live in `js/cast.js`. Headings on a round say Year, matching the map.

## Mastery

A session is one page load. A correct first try adds at most one credit for that skill in that session. A second try does not, and a miss does not wipe credits. A hint on that first try still earns credit: a nudge keeps three quarters, and a strategy or a near-complete step keeps half. The credit is never blocked. A skill is mastered after credits that add up to 3, on at least 2 different days. Two full credits (nearly mastered) unlock the next skill. Reviews then fall due after 1, 3, 7, 14, 30, and 60 days. A first-try review moves to the next gap. A second-try review keeps the gap. A revealed answer sets the next review for tomorrow. Saved question bags from before this schema are split into per-skill bags so unseen questions still come first. Progress lives in `localStorage` under `futureminds.progress.v1`.

## Worked examples and hints

Opening a skill from the map, or starting the skill the warm-up suggests, begins with one worked example when that skill is new or the last example was a long gap (14 days, or a review that has been due for a week). A mentor from the cast shows the solution one step at a time. The child taps Next. This follows the worked-example effect (Sweller) and backward fading (Renkl, Atkinson): the next practice item leaves the last step for the child, the one after that leaves the last two, and then the child works alone. A missed faded step restores one step on the next item.

Any practice question has an "I need a hint" button. The ladder has three rungs: a nudge that points attention, a strategy, and a near-complete step that is never just the answer. A wrong answer or a long pause offers the button in growth-mindset wording. Hint use for each skill (how many, and the deepest rung) is stored in `localStorage` under `futureminds.hints.v1`, separate from skill progress and from missions. Steps and hint text are built from the question, with hand-written steps for the core number skills, fractions, early grammar, and the hands-on models.

To add a skill, add its questions, append one object to `skills` in `js/skills.js`, and run `npm test`. The graph tests check cycles, prerequisites, and that every skill has questions.

## Adventure map, your look, and what you've grown

The skill map opens on an adventure map. Each place is one strand in one year, so the whole skill graph is still the map. Paths join a place to the places its skills grow from. A place shows not started, learning, mastered, or review due, and a good next step from the warm-up wears a marker. Your look stands on that place.

The adventure map never blocks a skill. Locked and unlocked are a guide. Open any place and choose any skill inside it. The skill list is the same map written out, for a screen reader or for less motion, and it still waits for earlier skills before it starts them. On a phone, the subject switch and the Adventure map / Skill list toggle sit at the top, then the map. Mentors, character badges, and the map key fold away until they are opened. Arrow keys move between places. Enter opens a place. Escape returns to the map. Keyboard hints show for a fine pointer, and stay available to a screen reader. `prefers-reduced-motion` opens the skill list first. The map can still be chosen, and it does not animate. A child who taps a locked skill sees the skill name, the year, and a short line such as “Finish the skills before this one to open it.” Curriculum notes stay on the grown-up page.

Your look is built from original art: skin tone, hair, a head covering (including hijab), glasses, a wheelchair or another mobility aid, and clothes. Those choices are there from the start. The look stands on the map and beside the mentors. It is stored under `futureminds.avatar.v1`.

Pins, a cape, a backpack, and map decorations grow from five kinds of effort: skills mastered, reviews finished, worked examples finished, times you kept trying with the hint ladder, and Leader Mission badges. This follows white-hat Octalysis and self-determination theory: the child chooses the look and which decorations stay up (autonomy), the unlocks mark real progress (competence), and mission badges travel with the mentors (relatedness). There are no loot boxes, random prizes, timers, countdowns, streak loss, leaderboards, or purchases. Wording praises effort and strategy. Unlocks are stored under `futureminds.rewards.v1`. They are derived from progress, hints, and badges when those already exist, so a returning player is backfilled, and an unlock is never removed.

## Find your starting point

The home button starts a short warm-up on a first visit. It is separate for numeracy and for English grammar. A mentor asks 8 to 15 questions from the skill banks already in the graph. A correct answer steps up a year or two, and a miss steps down. The steps get smaller as the warm-up goes on, and it stops early once the year settles. There is no score and no hint. "I'm not sure yet" counts the same as a miss, with no penalty words.

The result says where the adventure starts and marks those skills on the map as a good next step. Skills from earlier years are saved as mastered, with a review due the next day. That is the short end of the normal review ladder, so spaced review still checks them, and the first session can begin at the new year instead of a pile of catch-up. Skills in the placed year stay ready to learn. A later warm-up never removes credit a child has already earned. It can move the suggested start up or down.

The latest start for each subject is also kept on the progress record as `placementYears`, so the map does not open much later years until the child has a real first try at the placed year. The warm-up itself is stored under `futureminds.placement.v1`. Older `futureminds.progress.v1` saves still load. A grown-up sets a year from For grown-ups, after answering 12 × 8, then Set a starting year. A child who already has a next skill sees Continue on the home button. Number Wilds and Grammar Coast open the adventure map.

## For grown-ups

The header has a small "For grown-ups" link. It asks the same 12 × 8 question as the starting-year check. The parent page also says: no ads, no accounts, progress stays on this device. The dedication lives there too. That question is not a security lock. Anyone who can answer it can open the page. Say so on the page.

The page reads what this browser already stored. It does not add an account, a server, or analytics. A session count goes up by one each time the page loads, kept per day under `futureminds.visits.v1`. Nothing else is timed.

The notes are strengths first. They say what is going well, name up to three skills to practise next (a review that is due comes before a skill that leans on hints), and offer two or three conversation starters from the Leader Missions. Those starters follow the Jubilee Centre virtues and CASEL's social and emotional skills. The wording praises effort and strategy. It does not give a grade, and it does not compare a child with anyone else. Mission choices are shown as the child made them. There is no single right answer.

A last-7-days card can be printed, or saved as a PDF from the browser's print dialog. The bars have a table with the same numbers.

The sound setting lives under `futureminds.audio.v1`. Export copies every `futureminds.` key into a JSON file on the device. Import reads a file you choose, checks it, and combines it. Mastery does not go backwards: credits are kept, a lighter hint weight does not replace a fuller one, and a badge or a reward already earned is not removed. Erase asks for a clear confirmation, then removes the Future Minds keys from this browser only.

## Cast

The mentors are original characters for children about 5 to 13, including classrooms in the UAE and elsewhere. Each one has a name, a short personality, and a leadership value: curiosity, kindness, courage, perseverance, honesty, responsibility, and teamwork. Portraits are original SVG drawn in `js/cast.js`. Add a mentor by adding one object to `cast`. Grade titles run Spark, Helper, Builder, Guide, and Beacon. Celebration lines praise effort and strategy.

`js/ip-denylist.js` is the list of borrowed names and phrases that must not come back. Add a lowercase phrase to `bannedTerms` to extend it. `npm test` scans the repository and fails if any phrase shows up outside that file. Rank titles Spark, Helper, Builder, Guide, and Beacon stay in the cast module. The child-facing screens say Year.

## Leader missions

Once a child has started, the home screen shows Leader missions. That opens one story for each mentor. Each story has 3 to 5 steps across Years 1 to 8. A question step practises a skill from `js/skills.js`, using that skill's existing questions, the hint-and-retry flow, and the same first-try mastery rule. A choice step asks what the child would do. Those choices are not marked right or wrong. A short note then talks through the choice. Points still show during the mission. A careful first try scores more than a second try, just as in a normal round.

Finishing a mission earns one character badge for that mentor's virtue: curiosity, kindness, courage, perseverance, honesty, responsibility, or teamwork. The badge text praises effort, a strategy, or a kind choice. Earned badges show on the mission screen and on the skill map. Playing the mission again does not take the badge away.

The design follows CASEL's five social and emotional competencies (self-awareness, self-management, social awareness, relationship skills, and responsible decision-making) and the Jubilee Centre's character virtues (intellectual, moral, civic, and performance). The mentors are the model. The questions are the practice. The choice is the child deciding.

Skill progress stays in `localStorage` under `futureminds.progress.v1`. Missions and badges use a different key, `futureminds.missions.v1`. Saving a badge does not rewrite skill progress.

To add a mission, open `js/mission-catalog.js` and copy one object:

1. Give it a new id of lowercase letters and hyphens.
2. Set `mentorId` to a mentor from `js/cast.js`. Set `virtue` to that mentor's value in lowercase.
3. Add 3 to 5 steps. At least one is `type: "question"`. At least one is `type: "reflect"`.
4. A question step only needs a `skillId` and a short `lead`. The question is drawn from that skill's bank. Write the lead so it still fits every question in the bank.
5. A reflect step needs a `skillId`, a `lead`, a `prompt`, and 2 to 4 choices. Do not mark a correct choice. Give each choice its own debrief.
6. Set `year` to the earliest question-step year. Set `sel` to one CASEL competency and `family` to `intellectual`, `moral`, `civic`, or `performance`.
7. Keep the language warm and concrete. Run `npm test`.

The badge sentences live in `badges` in `js/missions.js`. The first finished mission for a virtue awards that badge. A later mission for the same virtue does not award a second one.

## Hands-on questions

Some skills ask the child to build the answer, not only to pick it. The idea follows Jerome Bruner's move from action, to picture, to symbol, which Singapore maths teaches as concrete, pictorial, then abstract (CPA). A number line, base-ten blocks, a bar model, and a fraction bar are the concrete and pictorial steps. The usual four-choice question is still there in the same skill, for the abstract step.

The same idea is in Universal Design for Learning: offer more than one way to answer. A child can drag, tap, or use the keyboard. Arrow keys move. Enter or Space picks up, drops, or selects. A Check button marks the answer. Nothing is drag-only.

The six types are:

- **Number line.** Move a marker to a whole number, a negative, a fraction, or a decimal.
- **Base-ten blocks.** Add, remove, and trade hundreds, tens, and ones.
- **Bar model.** Set the missing part of a part-whole or comparison bar.
- **Fraction bar.** Shade equal parts, match an equivalent fraction, or tap the larger bar.
- **Drag word.** Put words in sentence order, or drop a word into a gap.
- **Tap word.** Tap a noun, a verb, a mistake, or the place a punctuation mark is missing.

A wrong Check shows a hint and a small visual clue, such as a mark on the tens or one shaded part. A second try can still be right. Only a correct first try adds mastery credit, the same rule as every other question. The warm-up and the grade quick start stay on multiple choice, because a hands-on model takes longer than those short checks.

To add a hands-on question:

1. Open `js/questions/hands-on/pools.js` and add an item to a skill's list, or add a new list.
2. Set `type` to one of `number-line`, `base-ten`, `bar-model`, `fraction-bar`, `drag-word`, or `tap-word`.
3. Give it a unique question, a hint that does not give the whole answer, and an explanation. Copy a neighbour in the same list for the fields that type needs.
4. Keep at least one multiple-choice question in that skill's list.
5. If it is a new skill, add one object in `js/questions/hands-on/catalog.js` with the same id, a year, a strand, and a prerequisite that is not from a later year.
6. Run `npm test`.

## Run it locally

```bash
npm install
npm start
```

Then open http://localhost:3000.

## Tests

One command runs the unit tests, the browser smoke test, and the accessibility scan:

```bash
npm install
npm test
```

`npm test` downloads the Playwright Chromium build on first run, then:

- **Vitest** checks every question the generators can roll, in `tests/unit/`
- **Playwright** loads the real page and answers one question for each subject and grade, in `tests/e2e/smoke.spec.js`
- **axe** scans WCAG 2.2 Level A and AA and writes `a11y-report/violations.json`

Useful pieces:

```bash
npm run test:unit
npm run test:e2e
```

On a Linux machine that is missing Chromium's system libraries:

```bash
npx playwright install --with-deps chromium
```

### Question rules

Every multiple-choice question has four different choices and one keyed answer. The other three are plausible misses: an off-by-one, the left-to-right total, a near-synonym. Hands-on questions, described below, check the model the child built instead of a list of choices. A typed answer, used from Year 5, accepts extra spaces, letter case, thousands commas, and decimals such as `.5` for `0.5`. An `accept` list can name other valid forms.

- **Grade 2** still counts in steps of 2, 3, and 4. When the step is 2, the extra choice is the other off-by-one (`2, 4, 6, 8, ?` offers 10, 9, 12, and 11).
- **Grade 3** deals `+`, `-`, `x`, and `÷` about equally often, and skips equations that two of those solve (`2 [ ? ] 2 = 4`, `4 [ ? ] 2 = 2`).
- **Grade 5** keeps the left-to-right mistake as a choice, and does not ask triples where the designed choices are not four different numbers (`2 + 2 x 2`).
- Option order is an unbiased shuffle. A round walks the whole pool before it repeats a question, and that place is remembered on the device.
- Every question has a short hint and an explanation. A wrong answer shows the hint and leaves the other choices open for one retry. A second miss shows the explanation, marks the answer in words as well as colour, and waits for Next. A correct answer still celebrates and moves on. A first-try success scores 10 plus the streak bonus. A recovered second try scores 5 and keeps the streak. Only a second miss clears the streak.

### Accessibility

The page is built for WCAG 2.2 Level A and AA, including children who use a keyboard, a screen reader, or who need stronger contrast and less motion:

- A 3px gold focus ring stays visible on every keyboard stop, including the question and the reward dialog.
- Text and controls use solid colours that pass AA contrast. Right and wrong show ✓ or ✗ plus words, not colour alone.
- A new question is focused so it is announced. Hints and explanations stay in the polite live region, including the retry.
- The reward moment is a dialog: focus moves in, Tab stays inside, and Escape or Next Level returns focus to the next question.
- Keys 1 to 4 answer the current question. Buttons are at least 44px.
- The page language is English, with a skip link, landmarks, and one heading per screen.
- Mentor portraits are original SVG. Each portrait has a text alternative that names the mentor and the strength they stand for.
- Outfit is self-hosted under the SIL Open Font License (`fonts/`). Nothing asks a third party for a font.
- `prefers-reduced-motion` turns off the wrong-answer shake and other motion.

The axe scan prints its findings and saves them under `a11y-report/`. GitHub Actions sets `A11Y_ENFORCE=1`, so a WCAG violation fails the build. Run the same gate locally with:

```bash
A11Y_ENFORCE=1 npm run test:e2e
```

GitHub Actions runs `npm test` on pull requests and on pushes to `main`, and uploads the axe report plus the Playwright report as artifacts.
