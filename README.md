# Future Minds

Future Minds is a gamified maths and English grammar game for kids, from Grade 1 through Grade 5. Pick a path, pick a rank, and answer questions:

- **Numeracy** — word problems, patterns, operators, and order of operations
- **Literacy** — letters, rhyme, analogies, vocabulary, and short reading

The live site is [kids.buildingtheitguy.com](https://kids.buildingtheitguy.com/).

The game is three static files: `index.html`, `app.js`, and `style.css`. There is no build step. Opening those files, or serving the folder as-is, is the whole app. The Node tooling in this repo is for tests only and is not part of the deployed site.

## Run it locally

Open `index.html` in a browser, or start a small static server:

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

- **Vitest** checks every question the generators can roll, in `tests/unit/questions.test.js`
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

### Known question bugs

Four tests in `tests/unit/questions.test.js` are skipped on purpose. They describe bugs in the generators. `createQuestionObj()` hides some of them by deleting duplicate choices and inserting a random number near the answer, so the passing tests can stay green while the bugs are still there. Unskip those tests in the fix and keep their assertions as the behavior the game should have.

- **Grade 3 always keys `x`.** The equation is always a multiplication, so the missing operator never changes.
- **Grade 3 can have two true answers.** `2 [ ? ] 2 = 4` is true for both `+` and `x`, and choosing `+` is marked wrong.
- **Grade 2 duplicates a choice when the step is 2.** `2, 4, 6, 8, ?` builds the list `10, 9, 12, 12`. One `12` is replaced by a random nearby integer. This is 5 of the 15 rolls.
- **Grade 5 duplicates a choice on 15 of 60 rolls.** The designed list is the true total, the left-to-right total, the true total plus `c`, and the left-to-right total minus `b`. Sometimes two of those match, and sometimes a distractor equals the true total (`2 + 2 x 2` builds `6, 8, 8, 6`).

### Accessibility

The axe scan prints its findings and saves them under `a11y-report/`. Existing violations do not fail `npm test` or CI. When they are fixed, turn the scan into a gate:

```bash
A11Y_ENFORCE=1 npm run test:e2e
```

GitHub Actions runs `npm test` on pull requests and on pushes to `main`, and uploads the axe report plus the Playwright report as artifacts.
