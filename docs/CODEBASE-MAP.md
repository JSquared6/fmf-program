# Codebase map

What is where, how the main things work, and where to be careful. Mapped from the source at v1.33.0. Line numbers move: when one is off, search for the name next to it.

Each claim is marked:

- `[EXTRACTED]`: read directly in the code named there
- `[INFERRED]`: a conclusion from several places in the code
- `[AMBIGUOUS]`: the code alone doesn't settle it

`Codebase mapped: fmf-program`
`Scope: js/, sw.js, welcome/, tests/, tools/ (left out: data.js and the PDFs and EPUB, which are made by a script elsewhere, and vendor/)`
`Tech stack: HTML, CSS, JavaScript modules, IndexedDB, service worker`
`Layers identified: 11` `Key flows traced: 3` `Hotspots flagged: 9`
`Next: a real-phone check, then the recommendations at the end`

## Architecture Overview

[ARCHITECTURE.md](ARCHITECTURE.md) explains the design and its rules. This is the short version.

### Tech stack

- Plain HTML, CSS and JavaScript modules, with no framework and no build step `[EXTRACTED: index.html, package.json]`
- Saved data in IndexedDB, with a spare copy of the recent part in `localStorage` `[EXTRACTED: js/storage/database.js, js/storage/save.js]`
- Offline through a service worker `[EXTRACTED: sw.js]`
- One bundled library, a QR code maker `[EXTRACTED: vendor/qrcode.js]`
- For development only: Vitest with jsdom, fast-check, Playwright, ESLint, Prettier, TypeScript as a checker of the comments, TypeDoc `[EXTRACTED: package.json]`

### Entry points

| Entry | What starts there |
|---|---|
| `index.html` | The page. Loads `js/gate.js`, `data.js` and `js/app.js` `[EXTRACTED]` |
| `js/gate.js` | Runs first, as a classic script, and sends new visitors to the welcome page `[EXTRACTED]` |
| `js/app.js` | Starts the app, through `start()` in `js/app/start.js:64` `[EXTRACTED]` |
| `sw.js` | The service worker. `answer()` at line 320 decides what comes from the phone and what from the network `[EXTRACTED]` |
| `welcome/index.html` | The welcome page, with its own scripts `[EXTRACTED]` |

### Layers

A folder imports only from itself and from folders lower in this list. ESLint checks that `[EXTRACTED: eslint.config.js]`.

| Layer | Files | Lines | What it knows |
|---|---|---|---|
| `js/app/`, `js/app.js` | 9 | 610 | Start-up, the list of screens, updates |
| `js/screens/` | 89 | 9,340 | What the user sees, one folder per area |
| `js/timers/` | 6 | 680 | The rest timer and the workout timer |
| `js/ui/` | 6 | 580 | Router, sheet, number boxes |
| `js/device/` | 3 | 330 | Sound, vibration, keeping the screen on |
| `js/training/` | 18 | 2,910 | The rules: loads, records, calories, timers in text |
| `js/storage/` | 17 | 1,610 | Load, check, merge, save |
| `js/program/` | 45 | 5,420 | The training program, mostly tables |
| `js/store/` | 5 | 230 | The state, its defaults, units |
| `js/lib/` | 10 | 640 | Dates, numbers, HTML helpers, charts |
| `js/config.js` | 1 | 10 | Versions and addresses |

## Key Flows

### 1. The app opens

```mermaid
flowchart LR
  gate["gate.js"] --> start["start()"] --> prepare["prepareProgram()"] --> read["readSavedData()"] --> screens["setUpScreens()"] --> render["render()"] --> rest["timers, service worker, splash, what's new"]
```

1. `js/gate.js` lets the app open, or shows the welcome page to a new visitor in a browser `[EXTRACTED: js/gate.js]`.
2. `prepareProgram()` turns the book's data into the program: words, flows, replaced days, how-to pages, the list of sessions `[EXTRACTED: js/program/prepare.js:13]`.
3. `readSavedData()` loads the saved months and sends them through `hydrate()`, which migrates old layouts and drops anything damaged `[EXTRACTED: js/app/start.js:38, js/storage/hydrate.js:39, js/storage/migrations.js:173]`.
4. Only then does `allowSaving()` let `flush()` write. Before that a save does nothing, so a slow start can't write an empty log over a full one `[EXTRACTED: js/app/start.js:38, js/storage/save.js:84]`.
5. `render()` reads the address and draws the screen `[EXTRACTED: js/ui/router.js:123, js/ui/router.js:155]`. An error in a screen ends in the crash card, which can still save a backup `[EXTRACTED: js/app/crash-card.js]`.

### 2. A set is checked off

1. One listener on the workout hears the tap and calls `tapSetCheck()`, which first asks for a missing weight or a test result `[EXTRACTED: js/screens/session/session-clicks.js]`.
2. `checkSet()` gives the sound and the vibration, marks the set, and starts the rest `[EXTRACTED: js/screens/session/check-set.js:96]`.
3. `storeSet()` reads the boxes, checks the limits, converts kilograms to pounds, changes `state.logs`, calls `save()`, and announces a record `[EXTRACTED: js/screens/session/check-set.js:165, js/training/records.js:193]`.
4. `save()` waits a moment and calls `flush()`. That marks what changed, splits the state into `meta` and one part per month, and writes the parts that differ from last time `[EXTRACTED: js/storage/save.js:28, js/storage/save.js:84, js/storage/stamps.js:45, js/storage/months.js:36]`.
5. `afterCheck()` folds a finished block and brings up the next one, or points out the next set `[EXTRACTED: js/screens/session/session-clicks.js:34]`.

### 3. A written rule becomes a weight

1. A workout says "80% of 1RM". `annotate()` finds the rule in the text and adds the user's number to it. `loadsFor()` gives the number for the box of each set `[EXTRACTED: js/training/loads.js:259, js/training/loads.js:278]`.
2. Both use the same sums and the same rounding, 5 lb or 2.5 kg, and a test compares the two in every workout `[EXTRACTED: js/store/units.js, tests/suites/35-text-and-box-weights.test.js]`.
3. When a number is missing, such as a max, the rule is noted and the workout shows a button that asks for it `[EXTRACTED: js/training/loads.js:98, js/screens/session/ask-numbers.js]`.
4. `logKind()` decides which boxes a set gets, from the movement, the reps and the load `[EXTRACTED: js/training/logging-kinds.js:58]`.

## Component Map

| Component | Path | Responsibility | Dependencies |
|---|---|---|---|
| Start-up | `js/app/start.js` | Runs the steps of flow 1 in order | Nearly every layer |
| Screen list | `js/app/screens.js` | Names every screen, its address and its tab | All screens |
| Updates | `js/app/updates.js` | Offers a new version, and switches only when tapped | Service worker |
| Other tabs | `js/app/other-tabs.js` | Takes over what another open tab saved | storage |
| Router | `js/ui/router.js` | Address to screen, and Back to the screen before | `js/ui/nav-trail.js`, store |
| Workout | `js/screens/session/` | The workout: blocks, sets, big button, finishing | training, timers, storage |
| Train | `js/screens/train/` | Today's workout, this week, the program map | program, training |
| Progress | `js/screens/progress/` | Tiles, charts, records, body, tests | training, `js/lib/charts.js` |
| Combine | `js/screens/combine/` | The Combine's clock and score | `js/program/combine.js` |
| My Workouts | `js/screens/my-workouts/` | Builds and runs the user's own workouts | training, session parts |
| More | `js/screens/more/` | Library, how-to pages, manuals, what's new | program |
| Settings | `js/screens/settings/` | Settings, profile, backup and import | storage |
| Welcome screens | `js/screens/welcome/` | First run, the guide, the tips | store |
| Rest timer | `js/timers/rest-timer.js` | The rest after a set | device, storage |
| Workout timer | `js/timers/clock.js` | Stopwatch, countdown, intervals | device, ui |
| Loads | `js/training/loads.js` | Rules in text to weights and paces | results, units |
| Records | `js/training/records.js` | Best sets and new records | store |
| Calories | `js/training/calories.js` | What a workout burned, estimated | program, store |
| Timer finder | `js/training/timer-text.js` | Finds the timer in a block's words | `js/program/timer-config.js` |
| Program | `js/program/` | The book's program and what the app changes in it | `data.js`, lib |
| Saving | `js/storage/save.js` | When and what to write | `js/storage/months.js`, `js/storage/database.js` |
| Checking | `js/storage/hydrate.js`, `js/storage/clean-*.js` | Makes anything from outside safe to use | program, store |
| Merging | `js/storage/merge.js` | Two phones' data into one, the newest entry wins | `js/storage/stamps.js` |
| State | `js/store/state.js` | The one object with everything the user did | defaults |
| Units | `js/store/units.js` | Pounds and kilograms, inches and centimeters | state |

The files that the most others import, so a change there reaches furthest: `js/lib/dom.js` (87), `js/store/state.js` (83), `js/lib/objects.js` (51), `js/storage/save.js` (50), `js/lib/dates.js` (49) `[EXTRACTED: import statements]`.

## Hotspots

Places where a change needs more care than its size suggests.

- `[js/storage/save.js:84]`: `flush()` is the only way data is written. The check on its first line protects years of logs `[EXTRACTED]`
- `[js/storage/migrations.js:173]`: runs on every launch and on every import. A mistake here reaches everyone's data `[EXTRACTED]`
- `[js/storage/merge.js:80]`: decides which of two entries survives. Its rules also depend on the marks made in `js/storage/stamps.js` `[EXTRACTED]`
- `[js/ui/router.js:96]`: `go()` keeps the app's own trail in step with the browser's history, and the browser answers later. Test every change by hand with the phone's Back `[INFERRED]`
- `[js/screens/session/session-clicks.js:34]`: `afterCheck()` ties together folding, scrolling, the rest timer and the big button. That file imports more modules than any other, 26 `[EXTRACTED]`
- `[js/training/loads.js:149]` and `[js/training/timer-text.js:163]`: tables of patterns that read the book's words, in order. A new pattern can catch text that another one used to `[INFERRED]`
- `[js/program/sessions.js:113]`: `loggedDay()` picks the version of a workout that was logged. Old days must stay in the code for as long as people have them in their logs `[INFERRED]`
- `[sw.js:320]`: a mistake can keep phones on an old version. Try updating from the live version before a release `[INFERRED]`
- `[styles.css]`: 4,800 lines in one file. Later rules override earlier ones, so look for a class in the whole file first `[EXTRACTED]`

Not settled by the code:

- `data.js` is made by `_build/export_pwa.py`, which is not in this repository. Whether it still gives exactly this file can't be checked here `[AMBIGUOUS]`

## Recommendations

In the order we would do them:

1. **Split `styles.css`** by area, the way `js/screens/` is split, and remove rules that are overridden further down. Take pictures of every screen before and after with `tests/playwright/screenshots.js`.
2. **Make `data.js` again from the current book.** Then most of `js/program/` that replaces days and words can go, except the old versions that logs need.
3. **Bring the book's export script into a repository**, so that `data.js` can be made and checked by anyone.
4. **Make the strip above a workout fit** on phones 320 pixels wide, where it is 4 pixels too wide.
