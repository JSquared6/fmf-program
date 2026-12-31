# Working on the App

Everything you need to change the app, by hand, without knowing it yet. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how it is put together, and [docs/CODEBASE-MAP.md](docs/CODEBASE-MAP.md) says what is where.

- [Set up](#set-up)
- [Commands](#commands)
- [How to…](#how-to): training rules, screens, settings, exercises, workouts, and more
- [How the code is written](#how-the-code-is-written)
- [Release a version](#release-a-version)
- [When something is wrong](#when-something-is-wrong)

## Set up

You need [Node](https://nodejs.org) 22 or newer, and Python 3 for the small web server.

```
git clone https://github.com/JSquared6/fmf-program.git
cd fmf-program
npm ci
npm start          # then open http://localhost:8765/?app
```

There is nothing to build: change a file and reload. If the old version stays, the service worker still has it. In Chrome: **DevTools → Application → Service workers → Update on reload**.

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Everything below that must pass before a change goes in: layout, code rules, types, file lists, tests. GitHub runs the same on every push |
| `npm test` | The unit tests (about a minute). One file: `npm test -- 31-v1270` |
| `npm run format` | Lays the code out (Prettier), so nobody has to think about it |
| `npm run lint` | The code rules (ESLint). `eslint.config.js` says what they are |
| `npm run typecheck` | Checks the code against the types in its JSDoc comments (TypeScript, only as a checker) |
| `npm run lists` | Writes the lists of files in `sw.js` and `index.html` again. Run it after adding, renaming or deleting a file in `js/` |
| `npm run docs` | Makes the code reference in `docs/api/` from the comments (TypeDoc). Open `docs/api/index.html` |
| `npm run compare` | Compares every screen with the `main` branch and shows what differs. For changes that should not be visible |
| `npm run fuzz` | Thousands of random inputs. Slow: run it after changes to `js/storage/` or to forms |

[tests/README.md](tests/README.md) has the tests that need a real browser.

## How to…

### Change how a load, a rest or a set works

| To change… | Edit |
|---|---|
| How a written rule becomes a weight ("80% of 1RM", "at least 50% of your bodyweight") | `js/training/loads.js`. `RULES` makes the number in the text and `loadsFor()` the number in the box. Both use `liftLoads()`, `ladderMax()` and `bodyweightLoad()`, so a sum is changed once, there |
| The steps loads are rounded to (5 lb, 2.5 kg) | `LB_STEP` and `KG_STEP` in `js/store/units.js` |
| The Strength Ladder's weekly percentages | `LADDER` in `js/training/loads.js` |
| Where the grey number in a box comes from when the program names no weight (the last workout) | `plannedSet()` in `js/screens/session/set-cells.js` |
| The weight carried from one set to the next | `carrier()` in the same file |
| The number of sets when the program doesn't say, and the most that are shown | `USUAL_SETS` and `MOST_SETS` in `js/screens/session/exercise-item.js` |
| How a written rest ("90 s", "2 min") becomes seconds | `Rest.parse()` in `js/timers/rest-timer.js` |
| The rest between intervals when the program doesn't say | `USUAL_INTERVAL_REST` in `js/training/timer-text.js` |
| How long one exercise rests | The workout itself, see [below](#change-a-workout) |
| How a workout gets shorter on a tired day | `js/training/lighter-block.js` |

**A weight suggestion is wrong?** Find the workout's rule (tap the exercise in the app, or search `js/program/`), then check in this order: `liftOf()` (which lift is it about), `maxFor()` in `js/training/results.js` (which max does it use), `loadsFor()` (the sum), `roundLoad()` (the rounding). `tests/suites/35-text-and-box-weights.test.js` compares the text and the box in every workout. Add your case there first.

### Add a screen

1. Write it in `js/screens/`, in the folder of its area. `js/screens/progress/height.js` is a small example. A screen is two functions:

   ```js
   /** #water: how much to drink today. */
   export const viewWater = () => `<div class="cyc-head"><h2>Water</h2></div>
     <button class="btn primary" id="addCup">Add a cup</button>`;

   /** Makes #water work. */
   export function wireWater() {
     $('#addCup').addEventListener('click', () => {
       // change `state`, then:
       save();
       render();
     });
   }
   ```

2. Add it to `SCREENS` in `js/app/screens.js`, with its name and its tab. The comment on `Screen` in `js/ui/router.js` says what each property does. Its address is its key: `#water`.
3. Link to it: `<a href="#water">`, or `go('#water')` from code. The row in More is in `js/screens/more/more.js`.
4. Run `npm run lists`.
5. Styles go in `styles.css`. Read [DESIGN.md](DESIGN.md) first: sizes, colours, and no inline styles.

Text from the user, or from a saved file, always goes through `esc()` before it is put in HTML.

### Add a saved setting

1. Give it a default in `NEW_SETTINGS` in `js/store/defaults.js`.
2. Say which values are allowed in `js/storage/clean-settings.js`. A yes or no is one line in `YES_NO_SETTINGS`, a choice one line in `CHOICE_SETTINGS`. Without this, a damaged backup could put anything in it.
3. Show it on the Settings screen: the HTML in `js/screens/settings/settings-html.js`, the tap in `wirePreferences()` in `js/screens/settings/settings.js`. For a switch, that is one `wireCheckbox()` line.
4. Read it anywhere as `state.settings.yourSetting`.

Saving, backups and importing then work by themselves. An old backup without the setting gets the default, so `SCHEMA_VERSION` stays the same.

**Something else that is saved,** such as a new kind of log? Add it to `BLANK()` in `js/store/defaults.js`, clean it in `js/storage/clean-records.js`, and if its records have a date, add it to `DATED_LISTS` in `js/storage/months.js`. Merging two phones is in `js/storage/merge.js`, and the marks it needs in `js/storage/stamps.js`.

**Changing something that is already saved?** Raise `SCHEMA_VERSION` in `js/config.js` and add a step to `MIGRATIONS` in `js/storage/migrations.js`. Never rename a saved field without one.

### Add an exercise with its picture

1. **The page.** Add it to `PAGES` in `js/program/movement-pages.js`: title, muscles, equipment, how to do it. (Pages from the book are in `data.js`, and come with the next book.)
2. **The picture.** Drawings are a few numbers, not image files. Open the file in `js/program/figures/` that fits, copy the closest entry, and give it the page's title. `js/program/figures/poses.js` explains the numbers. Open the exercise in the app and adjust until it looks right.
3. **The picker** of My Workouts: add the name to its group in `EX_PICK` in `js/training/exercises.js`.
4. If a workout writes the name differently, add that to `SAME_MOVEMENT` in `js/program/movement-pages.js`.

`tests/suites/25-v1190-clear-start.test.js` fails when an exercise in the program has no picture. Which boxes its sets get follows from its name, reps and load: `logKind()` in `js/training/logging-kinds.js`. The rule is that a movement gets boxes only when Progress tracks the result, and one ✓ per set otherwise.

### Change a workout

The program comes from `data.js`, which is made from the book. **Never edit `data.js` by hand:** the next book would undo it. Change the program in `js/program/` instead.

- **The Hypertrophy cycle** (Cycle 1): `js/program/hypertrophy/`, one file per day, one list per week. They read like the workout:

  ```js
  superset('Quads & Glutes', { rounds: 6, rest: '60 s' }, [
    lift('Back Squat', { reps: 8, load: '65% of 1RM' }),
    lift('Leg Press', { reps: '10–12', load: '95% of your back squat 1RM' }),
  ])
  ```

  `js/program/blocks.js` has every building block, with an example.
- **Any other day:** use `changeDay()` from `js/program/edit-program.js`, as `js/program/deadlift.js` does, and call your function from `js/program/prepare.js`.
- **A word or a line of the book:** add it to `BOOK_TEXT` in `js/program/book.js`.

`changeDay()` keeps the old day, so a workout that was already logged still shows what was done. That is also why the files named `before-v1.27` are there: don't change them.

Then update the copies outside the app, when the change touches them: Week 1 on the welcome page (`welcome/js/program-copy.js`, a test tells you what differs), `plans/hypertrophy-cycle/hypertrophy-cycle-final.json` (a test compares it with the app), the book and the gym manuals.

### Change the standards or the Combine

The tiers (Ready, Proven, Force Multiplier) and the limits of each test are in `js/program/standards.js`, and the Combine's events and points in `js/program/combine.js`. The welcome page has copies in `welcome/js/standards.js` and `welcome/js/combine-score.js`.

### Replace the book or a gym manual

1. Put the new file over the old one in `book/` or `manuals/`.
2. In `sw.js`, raise the number in `BOOK` or `MANUALS`, so phones fetch it. For the manuals, also raise `MANUAL_CACHE` in `js/screens/more/manuals.js`, and update the pages and size there.
3. Release a version, see below.

### Add or change a tip

Tips that show the first time someone opens a screen are in `js/screens/welcome/tour-steps.js`.

## How the code is written

`npm run check` catches most of this. The reasons are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

- **Plain words.** Names say what a thing is: `hasOpenSets`, not `chk2`. Yes or no names start with `is`, `has` or `can`. The saved data has short names (`w`, `r`, `t`): they can't change any more, and `js/store/state.js` explains them.
- **No unexplained numbers.** A number gets a name at the top of its file, with its unit: `const REDRAW_MS = 250;`. 0, 1, 2, 10 and 100 may stay as they are, and tables of data too.
- **Small functions,** at most 50 lines. Small files, at most 400.
- **Comments say why,** or what a caller must know. Every function with a name has a `/** … */` comment, internal ones too, with its types where they aren't obvious. `npm run lint` refuses one without it, and `npm run typecheck` checks the types. A function passed straight to another, as in `list.map(…)`, needs none.
- **Tables over code.** When something comes in kinds, it is a list or an object that a new kind can be added to.
- **One place for each rule.** Before you write a helper, look in `js/lib/` and `js/store/units.js`.
- **Older iPhones** (iOS 14) run this. ESLint refuses the newer functions we met so far. When in doubt, look it up on [caniuse.com](https://caniuse.com).

A new test goes in `tests/suites/`. A fix starts with a test that fails.

## Release a version

`main` is the live site: GitHub Pages publishes it within minutes of a merge. So work on a branch, and merge only what may go live.

1. Raise `APP_VERSION` in `js/config.js` and `VERSION` in `sw.js` together, to the same number. Phones notice a new version only when `sw.js` changes.
2. Add the release to the top of `js/screens/more/release-notes.js` (what users read) and `CHANGELOG.md` (what developers read).
3. `npm run check`.
4. For a visible change, run the browser tests in [tests/README.md](tests/README.md), and try it on a phone with `PHONE-TEST-PLAN.md`.
5. Push the branch and open a pull request. Merge it when the check is green and the person who owns the app says go.
6. Open the live app. It should offer "New version available" within a minute or two. **More → Settings → About** shows the version.

**To go back,** revert the merge on GitHub, and raise the version once more. Phones only move to a version they haven't had.

## When something is wrong

- **The app doesn't start.** Open the console. `js/app/crash-card.js` shows the error on the screen, with a button to save a backup. Saved data is safe: nothing is saved until it has been read.
- **It works on your computer but not on a phone.** Look for a file missing from `ASSETS` in `sw.js` (`npm run lists:check`), or a function the phone doesn't have.
- **A phone keeps the old version.** `VERSION` in `sw.js` wasn't raised. On that phone: **More → Settings → About → Reset app files**.
- **A number is wrong.** See [the first section](#change-how-a-load-a-rest-or-a-set-works).
- **Something looks different and you don't know why.** `npm run compare` shows the first screens that differ from `main`.
- **A log shows an old workout.** That is on purpose: `loggedDay()` in `js/program/sessions.js` picks the version of the day it was logged with.
