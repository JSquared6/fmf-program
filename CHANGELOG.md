# Changelog

Live at https://jsquared6.github.io/fmf-program/ (GitHub Pages, `main` branch, root folder).
Each release raises `APP_VERSION` in `js/core.js` and `VERSION` in `sw.js` together, so installed phones see "New version available".

## v1.5.3 (2026-12-04): Fuzz-Tested Hardening

Changed files: `js/core.js`, `js/clock.js`, `js/timer.js`, `js/session.js`, `js/progress.js`, `js/fuel.js`, `js/results.js`, `js/routines.js`, `js/settings.js`, `sw.js`.

Found by a property-based and stateful fuzzing suite (fast-check). It covers 100,000+ runs per unit property, 500,000+ hostile payloads through the forms, the number parsers and the backup importer, and 10,000 random 50–200-step workout sequences, with invariants checked after every step.

- **A custom workout can't freeze the phone.** Timer text like "EMOM 999999999" used to build a billion timer segments. The new `cleanCfg()` checks every timer setup (from the book, a custom workout, the editor or a backup): a known mode, durations of 0 s to 24 h, and 1–999 rounds. It is idempotent, so a saved timer reads back unchanged.
- **The rest timer refuses absurd values.** `Rest.parse("60000 s")` gave a 16-hour rest. Anything over 4 hours now means no rest timer.
- **No more crashes from exercise names.** A lift the user named `toString` or `constructor` crashed Results (`prTable` used a plain object; it now uses a Map). Book-exercise lookups use own keys only (`exIndex()`). Ids that are built-in object names are replaced on import.
- **No scientific notation or NaN on screen.**
  - `mmss()` shows "—" for non-finite or huge values.
  - Reps are stored as whole numbers (set rows and Log a Lift).
  - Calories are stored as whole numbers and grams to 1 decimal.
  - Test results are rounded the same way on entry and on import (`testValue()`).
  - `fromW`/`showW`/`fromLen`/`showLen` never return "Infinity".
  - `e1rm()` ignores loads over 2,000 lb.
  - Combine totals are recomputed from their scores on import.
- **Timers stay sane when the phone's clock is set back.** Elapsed and paused time never go negative.
- **Forms refuse non-dates.** Log a Test, Log a Lift and Weigh-in use `formDay()`, and `#food/<day>` ignores bad days. `isDay()` is now a shared helper.
- **Maintenance calories** are validated (0–20,000, whole number) when typed and on import.
- **Stricter `hydrate()`.**
  - Rest timer: a finite end, a total and a text label.
  - The workout timer is rebuilt from its setup (`cleanBt()`). A timer that fills in a set can never point at `__proto__`.
  - Combine clock: finite values only.
  - Each `done` entry must be a date.
  - `settings.lastBackup` must be a date or blank.
  - Goals must be 0–2,000. Notes must be text.
  - In session logs, `_date` must be a date, `_names` must hold text, and anything that isn't a list of sets is dropped.
  - Food values must be inside their limits. Combine `fields` must be an object.
  - Custom workout items must have text fields, with `sets` from 1 to 10.
  - Extra-lift names must be text.
  - `toString`/`valueOf` keys are dropped like `__proto__`.
- **Import:** a crafted `schemaVersion` can no longer throw an uncaught error (`schemaOf()`).
- `fmtDate()` returns blank for anything that isn't a date string, where it used to crash Settings.

## v1.5.2 (2026-12-04): Safer Backup Import

Changed files: `js/core.js`, `js/settings.js`, `sw.js`.

- **Import can be undone.** The phone's data from before the import is kept (IndexedDB key `preimport`, or `localStorage['fmf-preimport']` when IndexedDB isn't available). Settings then shows **"Undo the import from <date>"**, which takes two taps like every destructive action. "Erase everything" also removes the kept copy.
- **Newer-version backups are refused** instead of being imported with unknown fields dropped. The user is told to update the app first.
- **"Backup restored" only shows once the data is saved.** If neither store can save it, nothing changes and the user is told so. `DB.set()` and `flush()` now return a Promise that resolves `true` once at least one store holds the data.
- **Stricter checks on imported and saved data** (`hydrate()`):
  - `settings.bracket` must be `M` or `F`, and `settings.theme` must be `system`, `dark` or `light`. Each combine entry's `br` is checked too.
  - Test types must be real tests: inherited names like `toString` no longer pass.
  - Dates must be real `YYYY-MM-DD` days, no more than a year ahead, for food, body, tests, runs, extra lifts and combine.
  - Logged sets (`w`, `r`, `t`) must be finite and inside the same `LIMITS` as typing them in (new `cleanSet()`). Food macros reject `Infinity`.
  - Strings are capped: names and labels at 200 characters, everything else at 5000. Lists are capped at 20,000 entries, keeping the newest.
- **The file picker is cleared straight away**, so choosing the same file again works, including after a file is refused as too big.

## v1.5.1 (2026-12-04): Security Fix

Changed files: `index.html`, `js/core.js`, `js/fuel.js`, `js/results.js`, `js/routines.js`, `js/session.js`, `sw.js`.

- **Fixed stored XSS through an imported backup.** Ids, dates and reps from saved data were written into the page unescaped, so a crafted backup could run code. They now go through `esc()` everywhere.
- **Import hardening:** `__proto__`, `constructor` and `prototype` keys are dropped at any depth. Ids that aren't plain tokens (`A-Z a-z 0-9 _ -`) get a fresh `uid()`.
- **A Content-Security-Policy meta tag** (no inline or remote scripts, no other sites) and `referrer: no-referrer`.

## v1.5.0 (2026-12-04)

Adds `js/clock.js` (the workout timer) and updates the app shell, styles and several modules.

## v1.4.0

First release on GitHub Pages.

## Rules for Future Changes

1. Every `${…}` in an HTML template that can come from saved or imported data goes through `esc()`. That includes ids, dates and numbers kept as strings.
2. No inline `<script>`, `onclick=`, `eval` or `new Function`: the CSP blocks them.
3. Anything loaded from another site has to be added to the CSP in `index.html` on purpose. Today there is nothing from other sites.
4. New saved fields get checked in `hydrate()` (`js/core.js`), because it runs on every launch and on every import.
5. Raise `APP_VERSION` and `sw.js` `VERSION` together on every release. Rename `BOOK` in `sw.js` whenever `book/` changes.
