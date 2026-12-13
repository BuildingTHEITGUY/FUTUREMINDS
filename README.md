# Future Minds

Future Minds is a gamified maths and English grammar game for kids, from Grade 1 through Grade 5. Pick a path, pick a rank, and answer questions:

- **Numeracy** — word problems, patterns, operators, and order of operations
- **Literacy** — letters, rhyme, analogies, vocabulary, and short reading

The live site is [kids.buildingtheitguy.com](https://kids.buildingtheitguy.com/).

The game is static files: `index.html`, `style.css`, and the modules under `js/`. There is no build step. Serve the folder as-is. The browser loads `js/main.js` as a native module, which needs that server. The Node tooling in this repo is for tests only and is not part of the deployed site.

Question generators live in `js/questions/` (one file per subject). `js/game.js` holds the round, including the rule that a question is not repeated within the last five. `js/scoring.js` decides what a right or wrong answer does, which is the seam for explain-and-retry feedback. Mentors and win lines live in `js/content.js`. A new grade is a generator plus a pool, registered in `js/questions/index.js`. Each grade needs at least six different questions so the recent-question rule can be kept.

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

Every question has four different choices and one keyed answer. The other three are plausible misses: an off-by-one, the left-to-right total, a near-synonym.

- **Grade 2** still counts in steps of 2, 3, and 4. When the step is 2, the extra choice is the other off-by-one (`2, 4, 6, 8, ?` offers 10, 9, 12, and 11).
- **Grade 3** deals `+`, `-`, `x`, and `÷` about equally often, and skips equations that two of those solve (`2 [ ? ] 2 = 4`, `4 [ ? ] 2 = 2`).
- **Grade 5** keeps the left-to-right mistake as a choice, and does not ask triples where the designed choices are not four different numbers (`2 + 2 x 2`).
- Option order is an unbiased shuffle. A round will not repeat a question from the last five.

### Accessibility

The axe scan prints its findings and saves them under `a11y-report/`. Existing violations do not fail `npm test` or CI. When they are fixed, turn the scan into a gate:

```bash
A11Y_ENFORCE=1 npm run test:e2e
```

GitHub Actions runs `npm test` on pull requests and on pushes to `main`, and uploads the axe report plus the Playwright report as artifacts.
