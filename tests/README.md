# Tests

Everything runs from the main folder, after `npm ci`. Phones never load anything from here.

## On every change

`npm test` runs the unit suites in `suites/` (about a minute), and `npm run check` runs them with the other checks. All of them must pass.

The suites load the real `index.html` and the real scripts in a pretend browser (jsdom) with a pretend database, and use the app the way a person does. `harness.js` starts the app, and `app.w.eval('state.logs')` looks inside it by name.

| Suites | Cover |
|---|---|
| 1 to 6, 12 | Backups: hostile and damaged files, limits, failed saves, moving old data to the new layout, merging two phones |
| 7 | No inline styles or scripts, so the Content-Security-Policy can stay strict |
| 8, 9 | Sound, vibration, the screen lock, interruptions during a workout |
| 10 to 34 | One suite per release, named after it: what that release added or fixed |
| 20 | Nothing is saved until the saved data has been read |
| 30 | The welcome page, and that its copies of the program match the app |
| 31 | The Hypertrophy cycle, line by line against `plans/hypertrophy-cycle/hypertrophy-cycle-final.json` |
| 35 | The weight in a workout's text and in its boxes are the same |
| 36 | The structure of the code, and that the documents name files that exist |

Run one suite with `npm test -- 31-v1270`, and one test with `npm test -- -t "part of its name"`. A new suite gets the next number. Say in its first line what it covers.

## After a change to saved data or to forms

`npm run fuzz` runs the suites in `suites/fuzz/`: thousands of random inputs, backups and whole workouts. It takes long. One file: `npm run fuzz -- units`. When a test fails, it prints the smallest input that breaks it.

## After a change that should not be visible

`npm run compare` opens every screen and taps around in the working copy and in `main`, and shows the first steps that differ. The files are in `tools/`.

## In a real browser

Some things need a real one: the phone's Back, the service worker, layout and speed. These scripts print PASS or FAIL per check.

These start their own server:

| Command | Covers |
|---|---|
| `node tests/suites/e2e-offline/offline.cjs` | Every screen in airplane mode |
| `node tests/suites/e2e-offline/harden.cjs` | Saving, trouble with saving, and updating to a new version |
| `node tests/suites/e2e-chaos/chaos.cjs` | Random taps, hostile text and links, on six screen sizes. Slow |

For these, run `npm start` in another window first:

| Command | Covers |
|---|---|
| `node tests/playwright/everyday-use.js` | The first visit, a workout in airplane mode, own workouts, timers, the Combine, button sizes |
| `node tests/playwright/nav.js` | Back, on every way through the app |
| `node tests/playwright/speed.js` | The speed budget, on a slowed-down phone with a year of logs |
| `node tests/playwright/screenshots.js <folder>` | Pictures of every main screen on nine devices, and nothing too wide |
| `node tests/playwright/audit-movements.js <file>` | Not a test: lists what every movement logs, for a person to read |

The browser is the one Playwright installs with `npx playwright-core install chromium`. To use another one, set its path: `CHROME=/usr/bin/google-chrome node …`.
