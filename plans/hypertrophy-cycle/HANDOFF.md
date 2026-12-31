# Handoff: app status and the Hypertrophy cycle (updated 2026-12-31)

## Where the app stands
- **Live: v1.33.2** (`main` is the live site). Saved data is still schema 6. Every release branch up to v1.33.2 is merged.
- Released 2026-12-29, details in `CHANGELOG.md`:
  - v1.27.0: the new Hypertrophy cycle
  - v1.28.0: the book (502 pages) and all eight gym manuals rebuilt to match it
  - v1.29.0: the manuals sit beside the book at the bottom of More
  - v1.30.0: Fuel removed, because food logging has its own app, the FMF Calorie Counter; Body is under Progress
  - v1.31.0: a plain Log tab and a simpler Log pop-up
- Released 2026-12-30: v1.32.0 (typed sets are asked about, the big button stays during rest, the Combine clock is pinned) and v1.32.1 (the next set stays above the big button during rest)
- Released 2026-12-31: v1.33.0, the code split into modules, documented and checked on every push, plus a kilogram rounding fix; v1.33.1, a comment on every function; and v1.33.2, a name for every number. Start with `CONTRIBUTING.md`

## What is left
- Try v1.27.0 to v1.33.2 on a real phone (`PHONE-TEST-PLAN.md`). No real-phone check of these releases is on record.
- Rebuild `data.js` from the updated book, as its own release with tests. Then most of `js/program/` that replaces days and words can go. Never edit `data.js` by hand.

## The Hypertrophy cycle

Weeks 1 to 7 of the new cycle are final. The program is in `hypertrophy-cycle-final.md`, and `hypertrophy-cycle-final.json` has the same content for scripts.

**Built in the app as v1.27.0 (2026-12-29)**, in `js/program/hypertrophy/`. `tests/suites/31-v1270-hypertrophy.test.js` compares the app with the json file line by line. The book and the manuals have carried it since v1.28.0.

In the app: percentages of a 5RM or 3RM are left out (the 1RM share is the same weight), "at least" loads round up, the how-to pages for new movements are in `js/program/movement-pages.js`, and Week 4 is no longer a Lighter Week.

### Rules the cycle follows
- "At least X% of BW" is a minimum share of bodyweight. Pairs of dumbbells or bells count together.
- Percentages for back squat, leg press, hack squat and lunges come from the back squat max. RDL percentages come from the deadlift max.
- 5RM is taken as about 86% of 1RM and 3RM as about 91%, rounded to 5%. Both numbers are shown.
- Pull-ups are a share of the pull-up max, never a fixed number.
- Wednesday is the key run day. The optional 15 min easy run is on the other four days, every week.
- Side planks: 30 s in Weeks 1 and 2, 45 s in 3 and 4, 60 s in 5 and 6, 75 s in 7.
- Close grip bench: Weeks 1 and 2 are 8 reps at 60% of bench 1RM, Week 6 is 6 reps at 65%, Week 7 is 3 x 12 at 60%.
- Week 5: the 5, 3, 3, 3 sets take the place of 8 x 8 on Monday squats and Tuesday bench.
- Weeks 6 and 7 Thursday: the close grip bench and chin-up superset, then a 45 min circuit (triceps in Week 6, biceps in Week 7).

### App update: how it was built (done)
1. Start from current `main`, with a version above the live one (v1.26.0 on 2026-12-28).
2. Check session lengths first. Rough guesses so far: Week 6 Thursday about 60 min, Week 7 Thursday about 60 to 65 min.
3. Replace Monday, Tuesday, Thursday and Friday of Cycle 1, Weeks 1 to 7, in the app's program changes (now `js/program/`), and check Wednesday against the app (runs, planks). `data.js` stays untouched. `changeDay()` keeps the old day as `day.was`, so workouts already logged still show what was done; check that a day changed twice (book, v1.16.0, this) still does that.
4. About 60 names in the new cycle are written differently from the app's exercise library (for example "BB Pushpress", "Tricep Pressdown w/ Rope"). Match them to the library name where it is the same exercise. Truly new ones need a how-to page, such as Smith Bicep Curl, Sandbag Snatch, Behind Head Cable Bicep Curl and Deficit Push-Up on dumbbells.
5. New things the app must handle: circuits of 30 s on and 30 s off for 30 or 45 min, blocks of as many rounds as possible, reps that change each set, loads given as a share of bodyweight, and the optional easy run on Monday, Tuesday, Thursday and Friday.
6. Logging rule: boxes only where Progress tracks the result, otherwise one check per set (`logKind()` in `js/training/logging-kinds.js`).
7. Refresh the sample weeks on the welcome page (`welcome/js/program-copy.js`).
8. Raise `APP_VERSION` in `js/config.js` and `VERSION` in `sw.js` together, add to `CHANGELOG.md` and `js/screens/more/release-notes.js`, and run the tests in `tests/`.
9. Push the branch and open a pull request. It is tested on a phone and approved before it is merged, because `main` is the live site.

The book and the manuals got the same changes in v1.28.0.
