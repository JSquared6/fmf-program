# Changelog

Live at https://jsquared6.github.io/fmf-program/ (GitHub Pages, `main` branch, root folder).
Each release raises `APP_VERSION` in `js/config.js` and `VERSION` in `sw.js` together, so installed phones see "New version available".
File names in older entries are the ones of that time. Since v1.33.0 the code is in folders: see `docs/CODEBASE-MAP.md`.

## v1.33.2 (2026-12-31): Every Number Has a Name

Nothing looks or works differently: all 268 drawings are the same to the last character.

- **The numbers left inside functions have names.** Most were places in the exercise drawings (`js/program/figures/`). A pose is now written with labels, `{ x: 46, y: 71, lean: 34, hands: [66, 84], feet: [27, 90] }`, in place of five numbers in a row.
- **Cycles are asked for by name,** `cycleOf('Strength')`, not by number.
- **`npm run lint` checks numbers in `js/program/` too,** and 10 needs a name as well. Only the sample data is left out.

## v1.33.1 (2026-12-31): Every Function Explained

Only comments changed in the app's code: nothing looks or works differently, and What's New says so.

- **Every function with a name has a doc comment,** also the ones used inside one file. About 600 were missing.
- **`npm run lint` refuses a new function without one.** A function passed straight to another, as in `list.map(…)`, needs none.

## v1.33.0 (2026-12-31): Code a Person Can Maintain

No change to the saved data layout (still schema 6), and the screens stay as they were.

**For users**

- **Kilograms always match.** With kilograms on, the weight written in a workout ("80% of 1RM → 87.5 kg") and the grey one in the set boxes could be rounded differently. They now come from one sum. `tests/suites/35-text-and-box-weights.test.js` compares them in every workout.
- **An emptied test box keeps its saved result** when the phone locks or the app goes to the background half-way through an edit. It used to be deleted. Emptying the box and leaving it still takes the result out.
- **A new timer that replaces a running one** no longer keeps the screen on before it starts.

**For developers**

- **The app is made of small modules.** About 25 scripts that shared one global scope are now 209 ES modules in layered folders under `js/`. A file imports only from its own layer or a lower one. There is still no build step (`docs/decisions/0001-native-modules-without-a-build.md`).
- **Names in place of bare numbers and short names,** functions of at most 50 lines, tables in place of repeated code, and code nothing used is gone.
- **Documents:** `CONTRIBUTING.md` (how to make the usual changes, and how to release), `docs/ARCHITECTURE.md`, `docs/CODEBASE-MAP.md`, and a code reference made from the comments (`npm run docs`).
- **One command, `npm run check`,** runs the formatter, the code rules, the type checks and the tests. GitHub runs it on every push.
- **Browser scripts:** `qa.js`, `qa2.js`, `qa3.js`, `qa5.js`, `tour.js`, `t2.js`, `monte-carlo.js`, `math-fuzz.js` and `year-sim.js` tested screens that are gone. `everyday-use.js` and `screenshots.js`, the fuzz suites and `speed.js` take their place.

**Small differences**

- Skipping the last stretch of a timer no longer adds the paused time to it.
- Your profile takes a height like 5'10, and checks it the way the height sheet does.
- The monthly records chart says "months" to a screen reader.

## v1.32.1 (2026-12-30): The Next Set Stays in Sight

No change to the saved data layout (still schema 6).

- **A new block opened during a rest shows its first set.** The page stopped at the block's title, so the big button and the rest timer could cover that set, mostly on small phones. It now scrolls just far enough to show the set above them. With no rest running, a new block still opens at its title.
- **A quick ✓ no longer scrolls the page back.** Typing a number and tapping ✓ right away moved on to the next set, and then the screen slid back to the box that was just left.

## v1.32.0 (2026-12-30): Three Audit Fixes

No change to the saved data layout (still schema 6).

- **Typed sets are not lost.** Only checked sets count. When numbers were typed without the ✓, **Next block**, **Finish workout** and **Finish early** now ask "Count these 7 sets?". Yes checks them off, No leaves them out and doesn't ask again, and closing the question stays in the block. Your own workouts ask too.
- **A barbell set with no weight asks for one.** Once per lift, and only when the app has no weight to suggest. A second tap on ✓ checks the set without it.
- **The big button stays during rest.** It sits above the rest timer instead of disappearing. Checking the last set of a workout starts no rest.
- **The Combine clock stays in view.** While the test runs, the time, the event and when it closes are pinned under the top bar above the score boxes. Start and Reset scroll away.

## v1.31.0 (2026-12-29): A Plain Log Tab

No change to the saved data layout (still schema 6), and nothing that could be logged before is gone.

- **Log matches the other tabs.** The ＋ was raised to sit in the middle of five tabs. With Fuel gone it stuck up off center, so it is now the same size and height as Train, Progress and More. The side menu on computers is unchanged.
- **A simpler pop-up.** Weigh in, Run or ruck and Test result come first. Stopwatch and Combine are two smaller buttons below them.
- The welcome page's two app pictures are retaken.

## v1.30.0 (2026-12-29): Food Has Its Own App

No change to the saved data layout (still schema 6). Meals logged before stay in the saved data and in every backup; no screen shows them.

- **Fuel is gone.** Meals, calorie and protein targets, the fuel reminder and the food charts, tiles and insights are removed. Use the FMF Calorie Counter instead: **More → Get the FMF Calorie Counter**, as before. The tab bar is now Train, ＋, Progress, More.
- **Body moved to Progress.** Weight, waist, height and their trends open from the first row of the Progress menu (`#body`). Old `#food/body` links go there; other `#food` links open Train.
- **Calories burned stay.** The estimate for workouts, runs and rucks is unchanged.
- **Week notes** that said to record weight and waist "on the Fuel tab" now say to log them with the ＋ button (fixed at load in `js/model.js`; `data.js` is untouched).
- `js/fuel.js` is deleted; `js/body.js` holds the Body screen. The welcome page's two app pictures are retaken.

## v1.29.0 (2026-12-29): Manuals Beside the Book

No change to the saved data layout (still schema 6).

- **Gym manuals sit next to the book.** The bottom of More is now "Book and Gym Manuals", with the PDF, EPUB and manuals together. Their row in the More menu is gone.

## v1.28.0 (2026-12-29): Book and Manuals for the New Hypertrophy Cycle

No change to the saved data layout (still schema 6), and no workout in the app changes. `data.js` is untouched.

- **The book** (PDF and EPUB) carries the seven new Hypertrophy weeks, with how to do the seven new exercises, timed circuits, bodyweight loads and the machine swaps. Still 502 pages.
- **Manual 1, Hypertrophy** has the new weeks, a fuller load table and a new page of loads by bodyweight. 46 pages, up from 44.
- **The other seven manuals** are rebuilt from the same source, with small wording changes and the same page counts.
- `BOOK` is `fmf-book-v3` and the manuals' cache is `fmf-manuals-v2`, so phones drop the old copies and fetch the new ones on the next download.

## v1.27.0 (2026-12-29): The New Hypertrophy Cycle

No change to the saved data layout (still schema 6). `data.js` is untouched: the seven weeks are in `js/hypertrophy.js`, which runs after `js/program.js`.

- **Weeks 1 to 7 of Hypertrophy are rebuilt**, from `plans/hypertrophy-cycle/hypertrophy-cycle-final.json`. Monday legs, Tuesday chest and shoulders, Wednesday the key run, Thursday arms, Friday deadlift and back. Week 4's key run is sprints, and the side planks grow from 30 to 75 seconds.
- **Timed work** (30 seconds on and off, or as many rounds as you can) is one block with its timer and one check. Nothing to type between stations.
- **Suggested weights** now also come from another lift's max ("95% of your back squat 1RM") and from bodyweight ("at least 35% of your bodyweight").
- **An optional 15 minute easy run** ends Monday, Tuesday, Thursday and Friday. The big button never waits for it, and it only counts toward calories when it is checked off.
- **Workouts already logged** keep the version they were logged with, whichever of the older versions that was.
- Up to 12 sets of one lift can be logged. Week 4 is no longer a Lighter Week, so it asks how you feel like the others. "Worn out" shortens the timed blocks by a third.
- Seven new how-to pages with drawings: Barbell RDL, Hanging Knee Raise with Twist, Reverse Sit-Up, Smith Machine Curl, Single-Arm Cable Extension, Deficit Push-Up and Sandbag Snatch.
- The welcome page shows the new Week 1.
- New suite: `tests/suites/31-v1270-hypertrophy.test.js` compares every line of the app's seven weeks with the plan.

## v1.26.0 (2026-12-25): Welcome Page

No change to the saved data layout (still schema 6), and nothing changes for anyone who already uses the app.

- **A welcome page for new visitors** (`welcome/`): what the program is, the seven cycles with their real Week 1, all 17 Gut Checks, the Combine with a scoring try-out, the three tiers, a look inside the book and manuals with downloads, and how to put the app on a phone.
- **Who sees it:** people who open the app's address in a browser with nothing saved. The home screen app, anyone with saved data and links into a screen open the app as before (`js/gate.js`, and `start()` in `js/main.js`). `?app` skips it.
- **Get the app** uses the browser's own install prompt where there is one (Chrome and Edge) and shows the steps everywhere else, iPhone included.
- The page has its own CSS, scripts, fonts and images under the same strict CSP. They are not part of the app's offline install.
- New suite: `tests/suites/30-v1260-welcome.test.js`. It fails when the page's workouts, tiers, scoring or manuals no longer match the app.

## v1.25.0 (2026-12-25): Rounded and See-Through

Looks only: no control moved and the saved data is untouched.

- **Rounded corners** from four sizes at the top of `styles.css`: `--r-s` 8 px (tags), `--r-m` 12 px (buttons, boxes, rows), `--r-l` 16 px (cards), `--r-xl` 22 px (pop-ups).
- **See-through header, workout strip, tab bar, rest timer, stopwatch bar and pop-ups**, with the screen behind blurred. They stay solid in browsers that can't blur, and when the phone asks for less transparency or more contrast.
- Text on the bars is now ink instead of grey, so it stays readable over whatever scrolls behind.

## v1.24.0 (2026-12-25): How You Feel, and Small Moments

No change to the saved data layout (still schema 6). `settings.feel` holds the answer per workout; older versions ignore it.

- **How do you feel today?** An optional question above each workout: Good, Worn out, Sick. Worn out keeps the weights and cuts about a third of the work, the book's rule after several short nights (Chapter 8). Sick adds the fever rule and marks hard runs to skip (Introduction). Warm-ups and sets that climb to a top set stay whole. One tap brings the full workout back, and logged sets are never hidden. Not asked on test days, Transition Weeks, Lighter Weeks, Entry Week or days with nothing to cut.
- The timers and the calorie estimate follow the lighter version. `data.js` is untouched (`js/ready.js` works it out on screen).
- **Moments:** a flash on a checked set and a finished block, a banner for a new record (once per lift or test per workout), and this week's marks on the finish summary. Rules in `DESIGN.md` §2.
- New suite: `tests/suites/29-v1240-ready.test.js`.

## v1.23.1 (2026-12-25): Icon and Opening Screen

- **Icon files renamed** (`-v2`). Installed Chrome apps treat an icon address as unchanging, so new artwork under the old name never reached the home screen or the Android opening screen. Rename the files whenever the artwork changes.
- The first screen no longer says "One year."

## v1.23.0 (2026-12-25): Tactical Look

Colours and shapes only. No change to the saved data layout (still schema 6), and no control moved. (v1.22.0 is kept for the hypertrophy update.)

- **Palette:** carbon and gunmetal in dark mode, bone and white in light mode, one accent (cyan `#00E5FF`, cobalt `#0052CC`). Colour marks only what is active (main button, next set, timers, progress), a record (amber) or a result against a standard (olive, crimson). Rules in `DESIGN.md` §2.
- **The 12 cycle colours are gone** (`COLORS`, `data-c`). Finished sessions and sets are grey with a tick.
- **Flat:** 4 px corners, 1 px borders, no shadows, gradients or blur. The Train card, Combine clock and timers follow light mode instead of staying dark.
- New home-screen icons, opening screen and status bar colour. A phone that already has the app may keep the old icon until it is added again.
- New suite: `tests/suites/28-v1230-tactical-look.test.js` (contrast in both themes, no loose colours).

## v1.21.0 (2026-12-25): Calorie Counter Button

No change to the saved data layout (still schema 6).

- **More → Get the FMF Calorie Counter** opens https://jsquared6.github.io/calorie-counter/ (`CALORIE_APP` in `js/core.js`) in a new window, where it can be added to the home screen. The two apps share no data.
- New suite: `tests/suites/27-v1210-calorie-link.test.js`.

## v1.20.0 (2026-12-25): Tests Logged Where You Do Them

No change to the saved data layout (still schema 6). A test result or Combine typed in a workout carries `sid` (its session) and, for a hard set of 3, `from3` (the weight lifted). Older versions ignore both.

- **Result boxes on every test** (`blockTests()`, `testBox()`, `testSave()` in `js/session.js`): push-ups, sit-ups, plank, pull-ups, runs, ruck, snatches, broad jump, 1RM tests and hard sets of 3, in Entry Week, On-Ramp and every test week. They save to the same place as Log a test. Typing over a result corrects it, emptying the box removes it, and leaving the box saves it too. Times take minutes and seconds, jumps feet and inches. "Record on the Progress tab" is gone from those blocks.
- **Combine day:** the big button opens the clock and score boxes, and **Save and finish** marks the workout done. Blank events are pointed out first.
- **Finishing:** a workout with nothing to check off asks only "Did you do this workout?". The summary lists the results saved.
- **Retyping a number:** tapping a number box selects what is in it, so typing replaces it. A weight or reps past the limit goes back to the last number when you leave the box. Before, 115 retyped as 120 could end up saved as 0.
- **The next set** (`nextSet()`, `drawNow()`): framed, brought into view and named in the strip ("Now: Hamstring Curl, set 1"). In a superset or circuit it is the other exercise. The rest timer names it too.
- Resetting a session or a cycle keeps its results in the history and empties its boxes.
- New suite: `tests/suites/26-v1200-log-tests.test.js`.

## v1.19.0 (2026-12-25): Clear Start, Big Numbers, Pictures

No change to the saved data layout (still schema 6). New setting `from` (the first session of someone who starts partway); older versions ignore it.

- **One question on first run:** "Can you do all three today?" Yes opens the Entry Week, Not yet opens On-Ramp, with pounds or kilograms and male or female above the buttons. Either answer goes straight to the first workout. "I'm partway through" picks a cycle and week. The two middle screens are gone; the full guide stays under More. The add-to-home-screen steps come after the choice and before the first set.
- **Readable from the bench:** weight and reps are 28 px and the rest timer 40 px on the open block. No workout text is under 13 px. Toasts moved to the top.
- **No blanks:** a typed weight shows in grey on the sets after it, unless they have their own planned weight. A percentage the app can't work out shows a button that asks for the number (`need()` in `js/calc.js`, `numSheet()` in `js/session.js`).
- **No false finishes:** finishing with nothing checked off asks first. The summary shows the time since Start, and no calories under a minute.
- **Exercise pictures** (`js/figures.js`): a drawing of each movement at the top of its page, drawn from a table of poses. No image files, works offline.
- **Fixed:** Back between two screens with the same address could leave the app on a blank page. "Reset app files" without a signal now says so and changes nothing.
- "Load sample data" moved from the first screen to Settings, shown only while the log is empty.
- New suite: `tests/suites/25-v1190-clear-start.test.js`.

## v1.18.0 (2026-12-25): Gym Manuals to Print, Updated Book

New files: `js/manuals.js`, `manuals/` (eight PDFs, 7.0 MB in all), `tests/suites/24-manuals.test.js`. No change to saved data (still schema 6).

- **More → Gym Manuals** (`#more/manuals`): On-Ramp and the seven cycles, each with its pages, file size and a **Download** button. Letter size, landscape, with steps for printing two-sided and binding.
- **Not part of the install.** Like the book, each PDF is saved on the phone the first time it is downloaded, in its own cache (`MANUALS` in `sw.js`), so app updates don't fetch it again. Raise `MANUALS` and `MANUAL_CACHE` (`js/manuals.js`) together when a PDF changes.
- **Offline:** a saved manual downloads again with no signal, and one that was never downloaded says so instead of failing. So does a failed download or a missing file.
- **iPhone home-screen app:** Download opens the share sheet, with Print and Save to Files.
- **The book** (PDF and EPUB) now matches the app: the reworked Hypertrophy cycle, the deadlift, the 16 mobility flows and the prone start. `BOOK` is `fmf-book-v2`, so phones drop the old copy and save the new one the next time the book is opened with a signal.
- The app link is public, so anyone with the link can download the manuals.

## v1.17.0 (2026-12-24): Easier for First-Time Users

No change to the saved data layout (still schema 6). New settings: `est` (a 5-rep weight per lift) and `ui.sess` (the workout under way and its open block). Older versions ignore both.

- **On-Ramp is remembered.** Train follows `settings.start` from the first tap, and counts On-Ramp sessions while On-Ramp is under way.
- **On-Ramp's bodyweight test** (Weeks 1, 4 and 8) lists the four tests with their rules, a 2-minute timer and one box each (`js/program.js`). The Grind turns "30% of your test max" into reps, rounded up, and shows one check per round.
- **One big session button:** Start workout, Next block, Finish workout (`nextAct()` in `js/session.js`). The button works on the block that is open, and a double tap moves one step. A block that finished by its last set leads to the next one and ticks nothing else. Finish early asks first. The page then shows Completed. Reset this session also clears its block ticks. A reload or a trip to another tab comes back to the open block.
- **Effort in words:** RPE reads "Hard: 2 reps left" for sets, "Hard: a few words at a time" for runs and circuits, and "Hard" for sprints, holds and carries (`effort()` in `js/calc.js`). `data.js` and the glossary keep RPE.
- **Suggested weights without a test:** a lift written as a share of the 1RM asks for a weight they can lift for 5 reps (max = weight x 1 + 5/30). A tested 1RM always wins. Loads written as a share of bodyweight ask for bodyweight and now fill the boxes too.
- **Fixed:** "10% BW M / 7.5% BW F" was read as 5% of bodyweight for everyone.
- **Settings** no longer mentions IndexedDB, .json.gz or the data version. Combine times use the number pad (320 becomes 3:20).
- New suite: `tests/suites/23-v1170-first-time.test.js`.

## v1.16.0 (2026-12-24): Hypertrophy Rework, Deadlift First

No change to the saved data layout (still schema 6). New test type `dead` and new goal `goals.dead`; `goals.hex` is kept.

- **`js/program.js`** (new) holds every program change made since the book was printed, applied once as the app loads. `data.js` is untouched. Delete the file when the book has the changes and `data.js` is rebuilt.
- **Hypertrophy, Mondays:** the heavy squat is supersetted with hamstring curls. Leg press, hack squat (1.5 reps, then no lockout) and barbell walking lunges replace the split squat, floor hinge, kettlebell lunge and leg extension. Core work sits inside the leg supersets.
- **Tuesdays:** the incline press alternates barbell and dumbbell, with a triangle bar row. The shoulder press changes every week. The last superset stays lateral raises and rear delt flies.
- **Thursdays:** triangle bar pulldown and incline cable lat sweep. Long Arm Superset in Weeks 2, 4 and 6 (28, 20 and 40 min, 30 s on and 30 s off, with a timer).
- **Fridays:** the deadlift (hex bar in Week 4) with pull-ups at 25% of the Combine max, then deficit RDLs or front squats.
- **Strength:** the Friday Strength Ladder and the Week 7 1RM use the deadlift.
- **Tests:** the Entry Week and Transition Week 2 test the deadlift, Transition Week 1 the hex bar. Speed & Peak says what to do without a recent hex bar 1RM.
- **Deadlift 1RM** is a test, a Strength Ladder goal, a first-run number and a line in Strength vs bodyweight. It has no Ready, Proven or Force Multiplier tiers yet, because the book has none.
- **Six new how-to pages** and a "No Leg Press or Hack Squat" swap table.
- **Logged workouts keep their old version:** a session with sets logged for a movement that has since changed shows the workout as it was (`loggedOld()` in `js/model.js`).
- New suite: `tests/suites/22-v1160-hypertrophy.test.js`.
## v1.15.0 (2026-12-24): Simpler Fuel, a Body Screen, a Target That Follows You

No change to saved data (still schema 6).

- **Fuel** leads with calories and protein left. Meals are one list. Each row shows calories and protein, and the rest shows when the meal is opened.
- **Recent meals:** the meal sheet offers the last 3 different ones for that meal, read from the log. One tap logs it. This replaces Same as yesterday. With all three grams filled in, calories add up by themselves.
- **Body** (`#food/body`, new file `js/body.js`): weight trend, waist, waist-to-height ratio, height and weigh-ins. Tap a weigh-in to edit or delete it. Fuel History is now Past Days and holds food only.
- **Weight trend:** each weigh-in pulls the line by 1 - e^(-days since the last / 14).
- **Calorie target:** after a weigh-in, at most once a week, the app offers a target when its estimate is 100 or more off the saved maintenance. It is only saved when accepted, and it is never offered under 1,500 (men) or 1,200 (women) a day.
- **Maintenance estimate** (also on Insights): today and days under half of a usual day no longer count, and the 3 weigh-ins must span 2 weeks.
- New suite: `tests/suites/21-v1150-fuel-body.test.js`.

## v1.14.1 (2026-12-24): Nothing Is Saved Before Your Log Is Read

No change to saved data (still schema 6).

- **Fixed: a bad launch could empty the log.** Closing the app while it was still opening, or a launch where a file failed to load, saved the blank starting state over the real log. `flush()` in `js/core.js` now does nothing until `start()` has read the saved data (`dataRead`).
- New suite: `tests/suites/20-never-save-before-load.test.js`, and a missing-file check in `tests/suites/e2e-offline/harden.cjs`, which now exits non-zero when a check fails.

## v1.14.0 (2026-12-24): A Simpler Train Screen, Predictable Back, a Shorter Progress

No change to saved data (still schema 6).

- **Train** shows today's session, this week, and at most one reminder (assessment, backup, weigh-in or fuel, then the install tip). Hiding one keeps the next quiet for 3 hours. The Next test line moved to Program map. The Combine day card is gone: a Combine session has **Open the Combine clock and scorer** at the top. Hotel WODs, the WOD Library and Gut Checks are in More → Additional Workouts, as before.
- **Back** (`js/main.js`): the ← button and the phone's back both go to the screen you were just on, and ← names it. Going to a screen already behind you steps back to it, so Back never bounces between two screens. Next, Previous and Skip between sessions, and day changes on Fuel, don't pile up behind Back. Back with a sheet open closes the sheet. Any screen keeps its scroll position when you come back to it. The Combine screen has a ← button.
- **Progress** shows the focus tiles, with the rest under **All numbers**. Tests, Phantoms Combine, Runs and Rucks, and Lift PRs are one row each and open their own screens, with a Log button at the top (the Combine opens on its clock and scorer).
- **Design pass:** the session's back arrow, the block ticks, the Progress range chips, the Male and Female switch and the folded cards all have a 48px tap area. Day labels went from 10px to 12px. More has a title like the other tabs. Opening a screen moves keyboard and screen reader focus to it.
- New tests: `tests/suites/19-v1140-simple.test.js` and `tests/playwright/nav.js` (real browser history).

## v1.13.0 (2026-12-24): Varied Mobility Flows

No change to saved data (still schema 6). New file: `js/flows.js`.

- **16 flows** replace the three: five hip, five upper, three run, and three deep stretch flows for weekends. `js/flows.js` puts them in place as the app loads; `data.js` is untouched, and the book and manuals still show the old flows.
- **Rotation** (`programFlows()`): each kind runs 1, 2, 3 and starts over, from Week 1 of Hypertrophy to the Final Week. The On-Ramp has its own count, and Entry Week is set by hand. A session's block reads "Hip Flow 2 (5 min)"; tapping it opens that flow. Movements are listed inside a workout only in Entry Week, as before.
- **T-Spine Rotation** on its own is gone. The Kneeling T-Spine Rotation is in Upper 1 and Thread the Needle in Upper 3, which never fall in the same week.
- **"Hip Flow" with no number** (Hotel WODs, your own workouts) opens a list to pick from.
- **Weekend Mobility Routine:** one deep flow (about 10 minutes) plus any 5-minute flow.
- **Chest-Supported Rear Delt Fly** replaces the weighted face pull in every workout. The banded face pull stays in Upper Flow 1. Old face pull logs keep their name, in their session and in Progress.
- New suite: `tests/suites/18-v1130-flows.test.js`.

## v1.9.2 (2026-12-24): Less to Log

No change to saved data (still schema 6).

- **Boxes only where the result is tracked** (`logKind()` in `js/session.js`). Loaded lifts log weight and reps. Pull-ups, chin-ups, push-ups, sit-ups and Combine deadlift and push press sets log reps. The plank, for-time work and runs of 400m or more log time. The farmer carry logs weight.
- **Everything else is one ✓ per set**, side by side: jumps, sprints, shuttles, throws, sandbag work, bodyweight legs and core, side planks and other holds, warm-up drills. Timed holds keep their ⏱, which checks the set when it ends.
- **Nothing logged is lost.** Reps and times typed before stay saved when a set is checked again, and show as "Logged" under the checks in that session.
- **Lift PRs** lists only movements the app logs, plus anything added with Log a lift. Old jump and drill reps stay in their sessions.
- **Last time** also shows times, and only for what the movement still logs.
- **Prone Start** replaces "Ground Start" everywhere. The change is made as `data.js` loads (`js/model.js`), so a rebuilt `data.js` stays right. Saved workouts with the old name still open the how-to page.
- New suite: `tests/suites/17-v192-simpler-logging.test.js`.

## v1.9.1 (2026-12-24): Fixes From Jon's Phone Screenshots

No change to saved data (still schema 6).

- **Folded blocks:** a long rest note ("walk back to the start (about 60–90 s)") no longer squeezes the title to one letter per line. The rest reads on its own: "Walk back to the start", "Start a set every 2 min", "No rest".
- **Blocks with the same name:** supersets are named for the muscles they hit, so a day can have two "Chest & Lats". Folded supersets and circuits now name their exercises under the title.
- **PRs:** a set is a PR only when it beats an earlier workout. The first time a lift is logged, its ramp sets are no longer PRs, in the session or on Progress.
- **Names in a list line** wrap with the text around them (a button can't, a span can), so the bullet and the reps stay in place.
- **Book text** (`fixBookText()` in `js/model.js`, so a rebuilt `data.js` stays right): "Each movement is." and "Standards and test days are." had lost their ends; "Results tab" is now "Progress tab" and "Combine tab" is "Combine screen"; flow doses say "reps".
- **Dumbbell Thruster, Push Press, Swing and Snatch** open the how-to page of the barbell or kettlebell version, as the book says.
- **T-Spine Rotation:** a flow opened from a session says which version is this week's.
- **Cool-Down (2 min)** says what to do. Set rows and pills no longer touch the divider lines. The library stopwatch no longer says "Stopwatch" twice.
- New suite: `tests/suites/15-v191-screenshot-fixes.test.js`.

## v1.9.0 (2026-12-06): Progress Dashboard, New Train and Session, Insights

New files: `js/charts.js`, `js/dash.js`, `js/insights.js`, `tests/suites/14-v190-progress.test.js`. Changed: `js/core.js`, `js/main.js`, `js/results.js`, `js/train.js`, `js/session.js`, `js/quicklog.js`, `js/library.js`, `js/routines.js`, `js/settings.js`, `js/tour.js`, `js/whatsnew.js`, `index.html`, `styles.css`, `sw.js`, `PHONE-TEST-PLAN.md`, and the tests whose controls moved.
Saved data moves to schema 6 (`settings.dash` and `settings.ui`, plus `logs[id]._bd` for ticked blocks). The IndexedDB database version is unchanged (1). Older backups still import.

**Progress** (`js/dash.js`, `js/charts.js`)
- **Range chips:** Week, 4 wk, 12 wk, Cycle, Year, All. Cycle falls back to 4 weeks, and says so, before the first cycle starts.
- **Tiles:** Sessions, Training time, Burned (est.), Bodyweight 7-day average, Waist and ratio, Calories eaten, Protein, PRs, Strength vs bodyweight. Each tile opens its chart on its own screen (`#progress/chart/<metric>`) with a back button and a working phone back gesture.
- **Charts:** Daily, Weekly or Monthly, a one-line summary, a target band (calories, protein), a reference line (5 planned sessions a week, waist ratio 0.50), and small dots for days with nothing logged (never zero bars). The Calories chart has the macro split ring. Plain SVG, no library. Every number goes through one `safeNum()` path, so NaN, Infinity and "undefined" can't reach the screen.
- **The app says what it changed:** a range over 92 days shows weekly, over 2 years monthly, and the Week range is always daily, with a short note each time.
- **Edit:** star up to 4 tiles to show large at the top with a mini chart, reorder with ▲ ▼ or by dragging ≡, and Reset to default. Saved as `settings.dash = { focus, order }`. hydrate() drops unknown ids, repeats and extra stars.
- **Remembered:** the range, each chart's Daily/Weekly/Monthly choice and the Exercise Guide's filters are saved in `settings.ui`. Scroll position on Progress, its lists, the libraries and Program map is kept for the visit. A backup import keeps this phone's `ui`.
- Below the tiles: Tests (each opens its history), the latest Combine, Runs and Rucks (5, then See all), Lift PRs (top 5 by date, then See all), and Training Paces and Strength Ladder Goals folded. Delete moves into the test and run detail sheets.
- Empty states: first time, and everything deleted.
- Strength vs bodyweight uses each lift's Proven tier as the target.

**Insights** (`js/insights.js`)
- Bodyweight vs waist (12 weeks, stacked charts on one time axis, the four-way chips), strength vs bodyweight, estimated maintenance calories (14 days of calories and 3 weigh-ins in 3 weeks), protein per lb, ruck load vs bodyweight, and 2-mile vs bodyweight. Each one shows only with enough data, says what it needs until then, and is never saved.

**Train and Program map**
- Train: a Program map button, the Today card (session N of M, planned length and kcal, Start or Continue), This week in one row, the Next test card, and the Hotel and Extra shortcuts. The Combine card still shows when a Combine is next.
- Program map (`#map`): the cycle tabs, the full session grid, week notes and resets. Old `#train/<cycle>` links still work. The book links are on More.

**Session**
- A sticky strip with the session name, Block X of Y, time since the first checked set, a bar per block, ⏱ and ⋯ (Screen stays on, Auto rest timer, Previous, Skip).
- No Log buttons. The current block is open with its set rows. A block is done when every set is checked, or when its round tick is tapped (saved in `logs[id]._bd`). Done blocks fold to one line. Any block opens with a tap on its name.
- **Finish workout** hides while the rest timer runs. It opens the finish summary: time, kcal (est.), sets, new PRs with the PR label, volume against the same day last week, a notes box, Next and Back to Train. It is a sheet, so the page stays on the session.

**What's new and tours**
- What's new 1.9.0 is a major release with a tour (range chips, a tile, Edit, the Insights card, Train). The Train, Session and Progress tips point at the new controls.

**Tests**
- New suite 14: every chart in every range and grouping on an empty install, the sample, 2 years of logging and 30, 60 and 90% of days missing, with no NaN, Infinity or "undefined"; averages against a plain count; Edit through a reload and a backup; Insights thresholds; Train, Program map, the strip, block ticks and the finish summary.
- Suites 6, 10, 11, 12 and 13, harden.cjs and the chaos routes follow the moved controls.

## v1.8.0 (2026-12-06): Meals on Fuel, Quick Log, Calories Burned, and the New Standards

New files: `js/calories.js`, `js/quicklog.js`. Changed: `data.js`, `js/core.js`, `js/model.js`, `js/fuel.js`, `js/results.js`, `js/train.js`, `js/session.js`, `js/main.js`, `js/settings.js`, `js/library.js`, `js/onboard.js`, `js/release.js`, `js/whatsnew.js`, `js/tour.js`, `js/routines.js`, `index.html`, `styles.css`, `sw.js`, `PHONE-TEST-PLAN.md`.
Saved data moves to schema 5. The IndexedDB database version is unchanged (1). v1.7 and older backups still import.

**Fuel**
- **One record per day.** `S.food` (a free list) becomes `S.fuel`: one record per day with four meals (`b`, `l`, `n`, `s`), an optional day total (`t`) and up to 12 named extras (`x`). Each meal is `[cal, p, c, f]`.
- **Migration 4 → 5** groups the old food entries by day. Each old entry becomes a named extra on its day (its label, or "Entry"), so every day's totals stay exactly the same. A bad entry is skipped, never the whole list. The day's id comes from its date, so importing the same old backup twice never doubles a day. Old days with more than 12 entries keep them all (the cap is for adding new ones).
- **The Fuel screen:** a ‹ day › switcher (tap the date to jump), calories and protein against the targets, carbs and fat as rough counts, Breakfast, Lunch, Dinner and Snack rows, **+ Add entry**, the weigh-in card and **See history and averages**.
- **Meal sheet:** four number boxes, **Same as yesterday**, Save, and Clear this meal (tap twice).
- **Settings → Fuel → Day total only:** one entry a day instead of meals. Switching never hides anything: each mode falls back to the other's numbers.
- **Weigh-in sheet** asks for height once, and shows the **waist-to-height ratio** (waist ÷ height, cut to 2 decimals, as the Air Force reads it) with its band: "Under 0.50 · top score", "0.50 to 0.54", "0.55 or more · Air Force high-risk line". No points are shown.
- The fuel-reminder nudge reads the new shape.

**Calories burned (estimated)** (`js/calories.js`)
- kcal = MET × bodyweight (kg) × hours, rounded to the nearest 10, always labeled as an estimate, never saved, and never subtracted from what you ate. Hidden until there is a weigh-in.
- MET values from the 2024 Adult Compendium of Physical Activities: heavy lifting 6.0 (02050), moderate lifting 3.5 (02054), circuits 7.5 (02040), sprints and shuttles 11.0 for work time only (02078), mobility and warm-ups 2.3 (02101), runs by pace (12010 to 12135). Rucks use the Pandolf load-carriage equation, kept between 4 and 8 MET.
- Time comes from the first to the last checked set of each block plus its rest, or the minutes in the block's title. A checked sprint rep with no time logged counts as 15 seconds of work. The workout timer's segments aren't kept as history, so they can't be used.
- Shown on Fuel ("Burned in training"), on a finished session, and in the Session done sheet ("About 540 kcal · 58 min, estimated"). Train's pick-up card shows the session's planned length and estimate.

**＋ Quick log and navigation**
- New tab bar: **Train · Fuel · ＋ · Progress · More**. On a computer, ＋ is the first item of the side menu.
- **＋** opens Quick Log from any screen: Log a meal (the next empty slot), Weigh in, Log a run or ruck, Log a test, Start stopwatch, Run the Combine. Each reaches its form in two taps.
- **Log a run or ruck** (new `S.cardio`): distance and time, a pack weight for a ruck, no GPS. Runs and rucks list under Progress with pace and estimate, and delete with two taps.
- **Results is now Progress.** It links to the Combine and lists Runs and Rucks. Old `#tests` and `#combine` links still work.
- **The Combine left the tab bar.** It's in ＋, under Progress, and Train shows a Combine card when one is next.
- **Share with a friend** moved from the top bar to a row under More.

**New standards** (from the book's standards update)
- Three tiers for every test: **Ready**, **Proven** and **Force Multiplier**, for men and women. Lifts scale with bodyweight, the broad jump with height (the multiple × height rounded UP to the next half inch). The ruck's Force Multiplier is under 44:00.
- **The plank** is a new test (a time where longer is better). A bare number is seconds ("150" is 2:30).
- `data.js` is rebuilt from the book: the plank goes after the sit-ups on the 8 test days (Entry Week Tuesday, every Transition Week, the Final Week). Every block from D on moved down a letter on those days, so migration 4 → 5 moves anything logged against them too.
- Height is saved in the profile (`profile.height`, inches) and asked at the first weigh-in or the first broad jump. Gender is asked at the first test when it isn't set.

**Shorter first run**
- The walkthrough is 3 screens: what the program is, On-Ramp or Entry Week, and where to start (with lb or kg). The full guide stays at More → How the program works. Existing users never see it again.
- Empty states: Fuel says what to do when nothing is logged, Progress when no run is logged.

**What's new** lists Quick log, Meals on Fuel, Calories burned (est.) and New standards, with a tour (the ＋ button, a meal, the weigh-in card, the Progress tab). The tips tours point at the moved controls.

**Fixes found by the new tests**
- A day record left with nothing in it is dropped instead of kept empty.
- A deleted Fuel or run record in an imported file never comes back.

**Tests**
- All suites updated for the new data shape. New `tests/suites/13-v180-fuel-calories-standards.test.js` (27 tests): migration totals, double import, the plank letter shift, Day total only, calories hidden without a weigh-in, the exact MET sum, two workouts plus a run, kg gives the same estimate, the ruck range, planned lengths, WHtR edges and never NaN, every tier line for both genders, the jump target for every height, the plank as seconds, the tab bar and old links, Share in More, every ＋ target, logging and deleting a run, and the 3-screen first run.
- Fuzzing covers the meal, extra, weigh-in (with height) and run or ruck sheets, and checks the new saved shapes.

## v1.7.0 (2026-12-06): Faster, Safer Saving, Smaller Backups, and What's New

New file: `js/whatsnew.js`. Changed: `js/core.js`, `js/main.js`, `js/settings.js`, `js/tour.js`, `js/library.js`, `index.html`, `styles.css`, `sw.js`, `PHONE-TEST-PLAN.md`.
Saved data moves to schema 4. The first launch moves the old single copy into the new layout by itself, and deletes the old copy only after the new one is written and read back. v1.6 and older backups still import. The IndexedDB database version is unchanged (1).

**Saving (storage groundwork)**
- **Saved by month.** Saved data now sits in a `meta` key (settings, profile, goals, tests, Combine scores, workouts, timers) plus one `m-YYYY-MM` key per month of dated entries (session logs and check marks, notes, food, weigh-ins, extra lifts, custom workout runs). A save writes `meta` and only the months that changed, in one IndexedDB transaction, still batched for 150 ms and flushed when the app is hidden.
- **Smaller spare copy.** localStorage keeps `meta` plus this month and last month (everything when IndexedDB isn't available). The newer copy of each key wins on load. If IndexedDB fails mid-save, the rest of the save goes to localStorage when there's room. Two open tabs still pick up each other's saves.
- **Sync-ready fields.** Every record has a permanent `id` and a last-changed time `u`, set automatically when it's created or edited. Logged set rows get an id when first saved. Old records without an id get one made from their contents, so the same old record always gets the same id.
- **Tombstones.** A deleted record leaves `{ id, del: true, u }` for 180 days, so a merge knows it was deleted. No screen shows them.
- Size on a heavy-use simulation: a year of training, four meals a day and weekly weigh-ins saves 0.55 MB (target under 1 MB). The localStorage spare copy is 16 KB (target under 500 KB). A save with two years of data takes about 40 ms on a 4x slower CPU.

**Backups**
- **Smaller backups.** Settings → Back up your data → **Export a smaller backup (.json.gz)**, where the browser can compress. Plain **Export backup** is unchanged.
- **Import reads both**, told apart by the file's first bytes. A phone that can't unpack a .gz says so in plain words.
- **Merge a backup with what's here** keeps both: records with the same id keep the newer one, newer deletions win, and settings stay as they are on this phone. **Import backup** still replaces everything, and both can be undone.
- Importing a backup no longer changes this phone's What's new and opening-animation state.

**Settings → Storage**
- Shows your data's size and how many months it covers, how much space the phone allows, and whether the data is protected from being cleared.

**What's new after an update**
- After an update, a sheet lists what changed: "Updated to version X", up to 4 items per version (merged across skipped versions, newest first, at most 6), and "Your logs, tests and settings are all still here." It shows once, never mid-workout (it waits for the next quiet launch), and not on a fresh install.
- Releases that move controls are marked major and add **Show me around (30 seconds)**: a tour of just those controls (at most 5 steps, run once, skipping any control not on screen). The tips-tour engine (`js/tour.js`) now runs these too.
- **More → Program Info → What's new** lists every version, with **Replay tour** for major ones.
- New saved settings: `lastSeenVersion`, `toursSeen`, `splashSeen` (checked in hydrate() and kept in backups). Phones updating from v1.6.x start from 1.6.3.

**Faster launch**
- The full opening animation plays on the first launch only. Later launches open straight to Train (about 0.3 s on a 4x slower CPU with a year of data). Phones set to reduce motion never see it.

**Tests** (now in this repo, in `tests/`)
- The test suites moved into the repo, in `tests/`. Unit suites are in `tests/suites/`, fuzzing in `tests/suites/fuzz/`, browser suites in `tests/suites/e2e-*`, and Playwright scripts in `tests/playwright/`. See `tests/README.md`.
- The chaos suite no longer counts a typed name such as "NaN" as broken text.
- New `tests/suites/12-v170-storage-and-whatsnew.test.js` (23 tests): the schema 3 → 4 move, month placement, a lost month recovered from the old copy, only changed months written, the spare copy's size, cut-off saves, ids, `u` and tombstones, merge import with undo, the storage meter, every What's new rule, and the faster launch.
- `playwright/speed.js`: the speed budget on a 4x slower CPU (first open, later launch, screen changes, tap response, save time).
- `playwright/year-sim.js`: size checks for the new layout, and the 2-year v1.6.3 save opened in v1.7.0 (same data, old copy deleted).
- The suites read the new layout, and the fuzz invariants cover the new fields.

## v1.6.3 (2026-12-04): Book Links Work on Android, and a Calmer Opening

Changed: `js/train.js`, `js/main.js`, `styles.css`, `js/core.js` and `sw.js` (version only). Saved data is unchanged (still schema 3). Removed the temporary `book/link-test*.pdf` files.

- **The book's contents links work on Android.** On an Android home-screen app, "Read the book (PDF)" opened the book in a light in-app viewer that shows the PDF but ignores the links inside it, so the blue "Chapter N" words did nothing. It now hands the book to Chrome itself, which follows them (tested on the user's phone). If Chrome isn't installed, Android opens the plain address. Offline, the saved book opens the same way. iPhones, computers and Android in a Chrome tab are unchanged; so is the EPUB download.
- **The opening animation runs about 25% slower**, every step stretched evenly: the app now appears after about 2.9 s instead of 2.3 s. Reduced-motion settings still skip it.

## v1.6.2 (2026-12-04): Tap Any Flow or Exercise Name to See How

Changed: `js/session.js`, `js/library.js`, `styles.css`, `js/core.js` and `sw.js` (version only). Saved data is unchanged (still schema 3).

- **Flows work like every other exercise.** The movement lists that v1.6.1 printed inside workouts are gone; they could look as if they belonged to the next item. Now "Hip Flow", "Upper Flow" and "Run Flow" can be tapped wherever they appear. The flow's page opens with each movement, its dose and how to do it.
- **Quick Flows** ("Quick Hip Flow" and the others) open a page with just their three movements.
- **Weekend Mobility Routine** can be tapped wherever it appears, and each flow named on its page opens that flow.
- **Every known exercise named in text can be tapped**, wherever it appears: mid-sentence ("Then the Dumbbell Complex, 3 rounds"), in plurals ("100 Strict Pull-Ups", "8 light Overhead Presses"), in session lines, notes, objectives and circuit titles, and in Hotel WODs, WODs and Gut Checks. Multi-movement pieces like the Dumbbell Complex open a page listing each movement.
- **Every tappable name has the same orange underline**, so a flow or exercise stands out even inside a bold heading like "A. Hip Flow + Warm-Up".

## v1.6.1 (2026-12-04): Flow Movements Where You Need Them, and an Exercise Picker

Changed: `js/session.js`, `js/library.js`, `js/calc.js`, `js/train.js`, `js/routines.js`, `styles.css`, `js/core.js` and `sw.js` (version only). No new files.
Saved data is unchanged (still schema 3), so every save and backup works as before.

**Flow movements, printed where a flow is named**
- Wherever a session, Hotel WOD, WOD or the Weekend Mobility Routine says "Hip Flow", "Upper Flow" or "Run Flow", the movements are now listed right there, with their reps or hold times. Quick Flows list their three movements.
- Every movement can be tapped for how to do it, like any other exercise.
- Covers program sessions, Entry Week, the On-Ramp, Hotel WODs, WODs and the Weekend Mobility Routine. "Weekend Mobility Routine" in the week notes now opens the routine with all three flows listed.

**How-to links in Hotel WODs and WODs**
- Exercise names in their lists (for example "Squat Jump · 3 reps") can now be tapped for how to do them, as in the program.

**My Workouts: an exercise picker**
- Tapping an exercise in "Build a workout" opens a searchable list of 227 exercises from the book:
  - **Custom exercise** first, for any movement that isn't in the book,
  - **Run**,
  - **Lift**, by muscle group (Arms, Back, Chest, Core, Legs, Shoulders, Total Body),
  - **Swim, Row & Bike**,
  - **Conditioning**,
  - **Mobility**.
- Every list is alphabetical. Jump buttons sit under the search box. Search matches names and group names, so "legs" lists every leg exercise.
- A search with no match offers the typed name as a custom exercise.
- Picked exercises show a "How to do it" link. Runs and mobility start with sensible sets, reps and rest (for example 1 × 20 min for a run).
- Clearer wording: **Name this workout** for the whole workout; **Name this exercise** for a custom movement.
- Workouts built before this update open and run exactly as before.

## v1.6.0 (2026-12-04): Guided Start, Tips Tour, and Every Screen Size

New files: `js/onboard.js`, `js/tour.js`, `js/soundEffects.js`, `.nojekyll`. Removed: `fonts/` (the app now uses the phone's built-in fonts). Changed: `index.html`, `styles.css`, `sw.js`, `manifest.json`, `README.md` and most of `js/`.
Saved data moves to schema 3. The change only adds fields, and older saves and backups upgrade automatically. The IndexedDB database version is unchanged (1).

**Getting started**
- **A first-run walkthrough** (8 short screens, swipe or tap Next) explains how the program is meant to be followed:
  - when to do the assessments,
  - On-Ramp versus starting the full program,
  - why Entry Week comes first and Transition Weeks follow each cycle,
  - what Gut Checks, Hotel WODs and extra WODs are for.
  Anyone can skip all of it and start wherever they like.
- **Profile, with no account or password.** Set a preferred name or username, first, middle and last name, birthday and gender in the walkthrough or under More → Your profile. Known stats (bodyweight, waist, a few test numbers) can be entered there too. Everything stays on the phone.
- **More → How the program works** reopens the guide at any time.
- **A tips tour:** the first time each main screen opens (Train, Session, Fuel, Results, More), 3–4 short tips point at the real controls. Turn tips off, or show them all again, in Settings.
- **A full Phantoms Combine walkthrough** (12 tips) the first time the Combine tab opens:
  - what the test is, and why and when to take it (it opens the program, closes every cycle, and closes the program),
  - the Male/Female bracket and how the 45-minute clock works,
  - each event in order: when its block opens, what to do, what to type in, and how it scores (6 points down to 1, using your bracket's real numbers and units),
  - saving the score to Results → Combine History, and where the timeline, rules and event standards are.
  A long tip that would cover its target scrolls the target to the top first.

**Prompts and reminders (in-app, no server, no push)**
- **No assessment logged yet?** Train shows a prompt with "Entry Week tests" and "Log a result". It can be dismissed for good.
- **Fuel reminder** after a chosen time of day when nothing is logged today, and a **weigh-in reminder** every 1, 3, 7 or 14 days. Both can be turned off in Settings → Reminders.
- **Backup reminder** also appears after 100 new entries since the last backup. It is now a small row at the bottom of Train and Results, not a big banner at the top.

**Clearer layout**
- **More is grouped like a phone's Settings app:**
  - Additional Workouts: Hotel WODs for travel, the WOD Library and Gut Checks for going above and beyond, each with a "when to use it" line.
  - Learn the Movements.
  - Program Info: how the program works, tests, nutrition and a glossary.
  - Settings & Backup.
- **Train has two shortcuts:** "Traveling? Hotel WODs" and "Want extra work? WODs & Gut Checks".
- **Size shows importance.** Mid-workout controls stay big. Rarely used things are small: book downloads, the Kindle help link, backup, the sample data and the share links. "How to open the EPUB on Kindle or Apple Books" is now a small link under the download buttons.
- **Share with a friend:** the header button says so, with a new icon. The sheet is titled "Share with a Friend".
- **The stopwatch banner** at the top has its own play/pause and stop buttons. Stop needs a second tap within 3 seconds.

**Sound and touch feedback**
- **Synthesized sounds**, made on the phone with Web Audio (no audio files, nothing downloaded):
  - a quiet mechanical click when you check off a set, tap −15/+15/Skip on the rest bar, or start the Combine clock,
  - a two-tone chime when the rest timer ends,
  - a warm chord for a finished session or workout, a new PR, a saved Combine score, and a finished stopwatch workout.
- **One sound engine.** Sound starts on your first tap, as phones require. On iPhone it mixes with your music instead of pausing it. Timer beeps now share one audio connection instead of opening a new one per beep, which could eventually leave long sessions silent.
- **Settings → Sound effects** turns every sound off. It is saved with your settings (`settings.sound`), not with your workouts, and older backups import with sound on.
- **Vibration**, on phones that have it: a short tick for taps, the same double buzz as before when rest ends, and a celebration pattern. It is skipped quietly on phones without vibration, such as iPhones.
- **Press feedback:** set check-offs, Mark complete, Finish workout, the rest bar, the stopwatch and Combine clock buttons, and Save result shrink slightly while pressed. Nothing around them moves.

**Gym ergonomics and accessibility (pwa-fitness-ux pass)**
- **Bigger, easier taps.**
  - Workout controls (set boxes, check-offs, the rest timer, the stopwatch bar, main buttons) are now at least 48 px, with 8 px between neighbours.
  - Small links keep their small look but get a 48 px tap area.
- **Easier to read and check.**
  - Numbers never shift sideways as they tick (timers, sets, weights, PRs, totals).
  - A set not done yet shows a faint dashed tick, and a done set a solid tick. PR rows are labelled "PR", so nothing relies on colour alone.
  - The light theme's orange and green now pass WCAG AA contrast on every background.
- **iPhone and Android fixes.**
  - All fields use 16 px text, so iPhones don't zoom in.
  - Scrolling inside a sheet no longer moves the page behind it.
  - The tab bar, rest bar and stopwatch bar stay clear of the notch in landscape.
  - The `100vh` fallbacks are removed (`100dvh` only).

**Computers, displays and TVs**
- **From 1024 px wide**, the tab bar becomes a side menu and the content centres beside it.
- **From 700 px wide**, sheets open as centred dialogs. Long text is limited to a comfortable line length, and mice get hover feedback.
- **From 1600 px wide**, the whole app scales up (1.15×, then 1.5× from 2200 px and 2× from 3000 px) so it reads from across a room, with bolder focus rings for remotes and keyboards.

**Offline saving and updates**
- **Storage protection.** The app asks the browser to keep its data (`navigator.storage.persist()`) after your first real piece of work in each launch: a logged set, a finished session, food, a test or a Combine score. It no longer asks at launch, before you've done anything. Firefox shows a permission prompt for that, and browsers grant it more readily after real use.
- **Warnings when saving fails, in plain words, with a "Save a backup" button.** The backup is built from what's on screen, so it works even when nothing can be saved.
  - Nothing could be saved: an urgent warning. It names a full phone when that is the cause.
  - The phone's app storage is full, but the spare copy held the change: an early "almost out of space" warning.
  - It clears itself, with "Saving works again", once saving recovers.
  - Before, both copies had to fail, and you got one short message per launch.
- **Updates never interrupt a workout.** The banner now reads "Update ready · Tap to refresh". It stays hidden while a session or custom workout is open, or while the rest timer, stopwatch or Combine clock is running, and appears once you're between workouts. ✕ leaves the update for the next time the app is fully closed and reopened.
- **Offline addresses.** Any address inside the app (an old link or a typo, like `/fmf-program/js/`) now opens the app offline instead of a blank page. Opening the book offline before it was ever saved shows a short page that says so; the book buttons say the same instead of a failed download.
- **Wrong addresses online too.** GitHub Pages now sends any address that doesn't exist (an old link, a typo, `/fmf-program/train`) to the app with a small `404.html`, instead of GitHub's error page. Once installed, the service worker does the same without asking GitHub.

**Workouts on a real phone**
- **Screen stays on, reliably.** The keep-screen-on lock is now held once, by whoever needs it: an open session or custom workout, a running stopwatch, or a running Combine clock. Before:
  - each redraw of a session asked for another lock, and leaving released only the last one, so the screen could stay on after the workout;
  - pausing the stopwatch mid-session let the screen sleep, and leaving a session switched off a running stopwatch's lock;
  - a lock the phone granted just after you left was never given back.
  It is taken again when you come back to the app mid-workout, and a refusal (low battery mode) is quietly ignored.
- **Timers snap to the right time the moment you come back.** All timers already ran from stored times, so a locked phone never made them drift. Now the stopwatch and Combine clock also redraw instantly on return, instead of on their next tick, which a phone may hold back.
- **Double-tapping a set** (checked, then unchecked) also cancels the rest timer that the first tap started, unless you'd already adjusted it.
- `settings.tipShown` (the first-open "Save it as an app" tip) now has a default and is checked on import, like every other setting.

**Security and reliability**
- **Strict styles policy:** the Content-Security-Policy is now `style-src 'self'`, with no `unsafe-inline`. All 90 inline `style=""` attributes are gone. Colours, bar widths and grid columns come from `data-c`/`data-pct`/`data-cols` attributes, applied by `paint()` (which only accepts safe values) and every render and sheet.
- **No blank screens.**
  - A screen that fails to render shows a recovery card: Go to Train, Export backup, Reset app files, and details.
  - Unknown or hostile links go to Train.
  - Uncaught errors flush data to storage first.
- **Two tabs or windows** of the app now pick up each other's saves instead of overwriting them (BroadcastChannel and storage events).
- **Settings → About** shows whether the browser has granted persistent storage, and how much is used. The app asks for persistent storage after the first real entry or an import.
- **Reset app files** only clears this app's caches and service worker, never other apps on the same domain.
- **The service worker** only answers from its own caches.
- **Other fixes:**
  - the web app manifest gets an `id`,
  - the apple-touch-icon declares its size,
  - `.nojekyll` makes GitHub Pages serve the files as-is,
  - the app breaks out of any page that tries to frame it.

**Other fixes found in testing**
- More's tips no longer count as seen when the app opens straight onto a More sub-page.
- A tip with nothing to point at is tried again next time, instead of being marked seen.
- The Settings storage line no longer raises an error when you leave the screen before it loads.

**Testing.**
- **Unit tests:** 108 pass. They include 5 new backup-parity and upgrade tests, 20 CSP guard tests, 7 sound and vibration tests, and 20 interruption and device tests (locked screen, backgrounding, double taps, Wake Lock, corrupt imports, full storage, sleeping audio, missing vibration).
- **Fuzz suite** (fast-check): 39 files and 54 properties pass. It is now capped by default at 6 worker processes and 2 GB of memory each, at 10% scale, about 5 minutes. `FUZZ_SCALE=1` runs the deep version within the same caps.
- **Offline and update suite** (`fmf-tests/tests/e2e-offline/`):
  - `offline.cjs`: 37 addresses load and reload in airplane mode, with 0 errors and 0 network requests.
  - `harden.cjs`: 20 checks of storage protection, save warnings, wrong addresses (before and after install), the Wake Lock, and the update banner, against a real second service-worker version. Its test server answers missing files the way GitHub Pages does.
- **Browser chaos suite** (`fmf-tests/tests/e2e-chaos/chaos.cjs`, Playwright): 1,020 seeded random chains with 0 failures, on 6 screen sizes from iPhone SE to a 3840 px TV. It checks for:
- errors and CSP violations,
- script injection and broken text,
- invalid saved data, and data lost on reload,
- failures on an offline relaunch or with storage full.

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
4. New saved fields get checked in `hydrate()` (`js/storage/hydrate.js` and the `clean-*.js` files next to it), because it runs on every launch and on every import.
5. Raise `APP_VERSION` and `sw.js` `VERSION` together on every release. Rename `BOOK` in `sw.js` whenever `book/` changes.
