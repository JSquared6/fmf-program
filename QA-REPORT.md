# FMF Program App: QA Audit Report

Version 1.3.1 · data schema 2 · December 3, 2026

## Result

63 automated checks pass in 4 suites. Every screen was checked on 9 screen sizes for sideways overflow and script errors:

- a 280px folding-phone outer screen
- iPhone SE, 13 and 15 Pro Max
- Pixel 7, Galaxy S9+
- iPhone and Pixel in landscape
- iPad Mini

The suites live in `_build/app-tests/` and can be rerun after any change.

## Bugs Found and Fixed

### Critical

| # | Bug | Fix |
|---|---|---|
| 1 | Tap handlers stacked up each time you changed screens, so after a few screens one tap fired twice. A Log button would open and close, or a set would check and uncheck. | Every screen now starts from a fresh container, so old handlers can't pile up. |
| 2 | Closing the app within a fraction of a second after typing could lose the last entry, because saves were batched. | Saves flush right away when the app is hidden, switched away from, or closed. On start-up the app loads whichever copy (IndexedDB or the backup copy) was saved last. |
| 3 | The floating rest timer covered the Mark Complete and Finish buttons. | While a timer runs, the bottom buttons move up above it. |
| 4 | A broken link such as `#my/run/xyz` created an empty workout record. | Links to sessions, workouts or library items that don't exist go to Train. Empty, unfinished workout runs from earlier days are cleaned up. |
| 5 | A set logged with weight and 0 reps could count as a PR. | Weight, estimated 1RM, rep and volume PRs all need at least 1 rep. |

### Moderate

| # | Issue | Fix |
|---|---|---|
| 6 | If IndexedDB failed to open (private browsing, locked-down phones), start-up could hang. | The open gives up after 2.5 s, and every read and write is guarded. The app runs on the backup copy, and the user is told once if nothing can be saved. |
| 7 | A damaged or odd backup file could load bad values. | Imports are checked and cleaned field by field. Bad tests, negative food numbers and broken timers are dropped. Files that aren't backups, or are over 20 MB, are refused with a message. Current data is never touched by a failed import. |
| 8 | An open info sheet stayed open over the next screen when you pressed Back. | Sheets close whenever the screen changes. |
| 9 | A double tap on Combine Save stored the result twice. | A 3-second guard stops it. |
| 10 | Negative Combine reps could be typed in. | They score as 0. Weights, reps, food and weigh-ins all refuse negative numbers. |
| 11 | Small links (exercise names, toggles, Delete) were under 40px tall. | Every control is now 40px or more. The main ones are 44px+. |
| 12 | The number pad could cover the set row you were typing in. | The row scrolls to the middle of the visible screen. The tab bar and floating buttons step aside while you type. |
| 13 | The service worker swapped in new versions on its own, which could change the app in the middle of a workout. | A new version downloads quietly and waits. A "New version available · Tap to update" banner appears. Nothing changes until it's tapped, and the tap saves first. |
| 14 | Updates could pick up old files from the browser's HTTP cache. | The service worker downloads every file fresh when it installs. |

### Polish

| # | Item | Fix |
|---|---|---|
| 15 | Placeholder text was too faint on dark backgrounds. | Placeholders now use the readable muted color. |
| 16 | Buttons didn't react to a press. | Added press-down feedback, smooth progress fills, a pop on set check-off and a glow on a PR set. All of it turns off when the phone is set to reduce motion. |
| 17 | Double-tapping a button could zoom the page on iOS. | Double-tap zoom is turned off on all controls. |
| 18 | Empty screens were plain text. | Added the crosshair mark and a next step to every empty state. |
| 19 | Some screens had no top-level heading for screen readers. | Every screen now has one. The page title changes with each screen. Every icon-only button has a label. |
| 20 | The browser bar color didn't follow light mode. | It now follows the phone's light or dark setting. |
| 21 | Book pointers like "(Chapter 17)" and "Appendix F" showed up in the app. | All removed. Where the book said to "record it", the app now names its own tab (Fuel, Results, Combine). |
| 22 | Fuel tracked only calories, protein and carbs. | Added fat. Every box is optional: a blank shows a dash, not a 0. Averages count only the days you logged that number. Bodyweight and waist log separately or together. |

## Checked and Already Correct

- **Rest timer:** it stores an end time and works out time left from the clock. Throttled timers, a locked screen, a switched app or a refresh can't make it drift. It catches up the moment the app is back in front.
- **Combine clock:** works the same way, and survives a refresh.
- **Units:** everything is stored in pounds and inches, the book's units. kg mode converts for display and entry only, and rounds worked-out loads to 2.5 kg. Switching back and forth changes nothing stored.
- **Decimal weights:** 2.5, 27.5 and similar work in logging, PRs and charts.
- **Estimated 1RM:** Epley, only for sets of 1–12 reps with a weight. 0 reps or 0 weight gives 0, never an error.
- **Inputs:** every one is 16px or larger, so iOS never zooms. Weight, reps and time boxes open the number pad.
- **Screen fit:** layouts use `100dvh` with an `env(safe-area-inset-*)` fallback, so the home bar and notch never cover the tab bar.
- **Offline:** the app boots in airplane mode on any screen and logs a full workout.

## Design Decisions Worth Knowing

- **RPE:** shown as the book's target and never logged. Each set stores weight, reps, time and the moment it was checked.
- **Time box:** a bare number means seconds (45 → 0:45). Three or four digits read as minutes and seconds (130 → 1:30), because phone number pads have no colon key.
- **Keep Screen On:** works on Android Chrome and current iPhones. Where the phone doesn't support it, the app says to set Auto-Lock to Never while training.

## Monte Carlo Stress Test (v1.3.1)

Random real-user sessions on 9 screen sizes, in dark and light mode. Each session started from a random state and did a long chain of random actions:
- tapping, typing good and bad numbers, checking sets, finishing and resetting sessions and cycles
- switching cycles, Fuel entries and weigh-ins, tests, Combine scoring and its clock
- building and running workouts, the library and exercise filters
- switching units and theme, rotating the phone, airplane mode on and off, the Back button
- refreshing mid-workout, importing broken backups, and export-then-import round trips

After **every** action, the app had to pass 5 checks:
- no script error
- no NaN, "undefined" or blank values on screen
- no sideways scrolling
- data that survives a save-and-load round trip
- a tab bar still on screen

Every refresh had to bring back exactly the same data.

| Pass | Sessions | Actions | Refreshes | Failures |
|---|---|---|---|---|
| Pilots (3) | 48 | 1,920 | 53 | 2 real bugs, then 0 |
| Full run 1 | 200 | 15,000 | 423 | 2 real bugs |
| Full run 2 (after fixes, new seeds) | 250 | 20,000 | 514 | **0** |

**Math and data fuzzing:** 21 properties × 5,000 random cases = **105,000 cases, 0 failures**. They cover:
- rounding in lb and kg, and lb ↔ kg round trips
- estimated 1RM limits and monotonicity
- time parsing, and the Combine points and totals
- every load rule with and without data, Ladder progression, pace ordering, the ruck pace floor
- PR rules, Fuel totals with blanks
- loading 5,000 random garbage backups, the v1 → v2 migration
- drawing every screen with random data

**Heavy user:** a simulated 1 and 2 years of everything logged:
- every session with 4 sets per exercise
- 4 meals a day
- weekly weigh-ins
- 9 rounds of tests
- 20 custom workouts

On a phone CPU slowed 4x: 0.85 MB of data after 2 years, start-up in about 0.5 s, every screen drawn in under 0.3 s, saves in under 0.1 s.

### Bugs the Monte Carlo found (all fixed)

| # | Bug | Fix |
|---|---|---|
| 23 | Logging set 3 before set 2 left a gap that crashed the session screen after a refresh. | Gaps are filled with empty sets when you log, and old saves are cleaned up on load. |
| 24 | A very long workout name pushed a small phone's screen sideways. | Long names wrap. |
| 25 | On the very first visit, the app could reload itself a few seconds after opening, when the offline files finished installing. | The app reloads only after the user taps "Tap to update". |
| 26 | A nonsense bodyweight like 0.0001 saved, then vanished on refresh. | Every number has sensible limits: weight 0–2,000 lb, reps 0–1,000, time up to 4 hours, bodyweight 50–700 lb, waist 15–80 in, calories up to 20,000 per entry, macros up to 2,000 g. Out-of-range entries get a clear message. |

Rerun any time from `_build/app-tests/`:
- `node monte-carlo.js <sessions> <actions> <parallel> <out.json> <seed>`
- `node math-fuzz.js 5000`
- `node year-sim.js`

## v1.5.0 (December 2026)

Changes from Jon's review:

1. First-open tip. A "Save it as an app" card shows once after the splash with steps for iPhone (Safari Share → Add to Home Screen), Android (Install app) and computers. It stays hidden once installed. More → "How to save it as an app" reopens it.
2. Log boxes match the movement. Every movement in the program was classified: weight + reps (218), reps only (81), time only (24, planks, holds, sprints), weight + time (6), weight only (5, carries) and check-off only (6, ladders and complexes). Custom My Workouts: a blank load box no longer means bodyweight. Moves the library tags as bodyweight-only get reps, everything else gets weight + reps.
3. Workout timer. One engine with five modes: stopwatch (with optional cap), countdown, every X (EMOM, "300m every 2:30 for 12 min"), work/rest, and laps (key runs with an auto rest countdown). It's detected from the workout text on 331 session blocks, every gut check and WOD part, and a ⏱ hold timer on every timed set that fills in the set when it ends. The timer is saved by timestamps, so it survives a locked screen, a closed app and a refresh. A timer bar stays on screen while the card is closed.
4. Phone test plan rewritten with navigation detail (33 steps).

Tests run:

- qa, qa2, qa3, qa4: 63/63 pass (updated for per-movement log boxes).
- qa5 (new, v1.5.0 features): 20/20 pass. Covers the tip (shows once, iPhone and Android wording, More row), plank logs time only, hold timer fills the set, every timer mode present, timer survives refresh, timer bar, library timers, EMOM math.
- Overflow sweep: all 388 session and library screens at 320 px wide, with every log section open. No sideways scroll, no script errors.
- Monte Carlo with new timer actions (open, start/pause/lap/skip/reset/close, fast-forward, hold timers, timer bar, tip): 2 × 48 runs, 6,720 actions, 179 reloads. The first pass found one bug (#27). The second pass after the fix: 0 failures.

Bug found and fixed:

27. Long timer labels in the library (for example "100 Sandbag Get-Ups · For Time · No RPE Cap") pushed the page 31 px sideways on 320 px phones. Fixed with min-width rules on the timer row.
