# FMF Program App: Phone Test Plan (v1.33.0)

Link: **https://jsquared6.github.io/fmf-program/**

About 30 minutes. Part 0 is for a phone that already has v1.5.x installed; skip it on a new phone. Run it once on an iPhone and once on an Android phone. Check each box as it passes. If one fails, take a screenshot and note the step number.

Phone and OS: ______________________ Date: __________ Tester: __________

## Find Your Way Around First

The app has three fixed parts on every screen.

- **Top bar.** The FMF logo sits at the top left. Tap it any time to jump back to Train.
- **Tab bar.** Along the bottom: **Train**, **＋**, **Progress**, **More**. The tab you are on is highlighted. **＋** logs anything from any screen.
- **Back links.** Screens inside a tab show a **← back** link at the top left (for example **← More**). Your phone's own back gesture works too.

Where things live:

- **Train:** a **Program map** button at the top right, the **Today** card with **Start session**, a **This week** row of five days (green is done, the outlined one is next), and at most one reminder. Hotel WODs and extra work are in **More → Additional Workouts**.
- **Program map** (from Train): the row of program tabs (**On-Ramp**, **Entry Week**, **Cycle 1**, and so on; swipe it sideways), then the grid of numbered session squares. A green check on a square means done.
- **A session screen:** a strip at the top with the session name, **Block X of Y**, the time since you started, a progress bar, **⏱** (stopwatch) and **⋯** (Screen stays on, Auto rest timer, Previous, Skip). Below it are the blocks, lettered A, B, C. The block you're on is open with its set boxes. Done blocks fold to one line with a green tick. Timed blocks show an orange **⏱ timer button** when open. **Finish workout** sits at the bottom.
- **Progress:** range chips (Week to All), your starred tiles large at the top, the other tiles, an Insights card, then tests, runs and rucks, lift PRs, training paces and Strength Ladder goals. **Edit** is at the top right.
- **More:** grouped like a phone's Settings app. From the top: **Your profile**, **My Workouts**, **Additional Workouts** (Hotel WODs, WOD Library, Gut Checks), **Learn the Movements** (exercise guide, mobility flows, substitutions), **Program Info** (how the program works, tests, nutrition, glossary), **Gym Manuals** (PDFs to print), **Settings & Backup**. **Share with a friend** sits under Settings & Backup. Small links at the bottom: the book and **How to save it as an app**.

## Part 0: Upgrading a Phone That Has v1.5.x (skip on a new phone)

- [ ] **U1. Update arrives.** Open the app from the home-screen icon with a signal. Within a minute or two, **"New version available · Tap to update"** appears. Tap it. The app reloads.
- [ ] **U2. Nothing lost, no walkthrough.** Train opens straight away (no welcome walkthrough), with all your check marks, logs, tests and food entries still there. **More → Settings & Backup → About** shows **1.6.0**.
- [ ] **U3. Tips once.** A short tip card points at the **Today** card. Tap **Next** through it, or **Skip**. It doesn't come back on Train.

## Part 1: With a Signal

- [ ] **1. First open.** Open the link in **Safari** (iPhone) or **Chrome** (Android). The crosshair spins for about two seconds.
- [ ] **2. Save-as-app tip.** Right after the splash, a card slides up titled **Save it as an app**.
  - iPhone in Safari: it says tap **Share**, then **Add to Home Screen**, then **Add**.
  - iPhone in Chrome or another browser: the first line says to open the page in Safari first.
  - Android: it shows an **Install app** button, or says tap **⋮** then **Install app**.
  - Tap **Got it**. The card closes.
- [ ] **3. Tip shows once.** Close the browser tab and open the link again. The tip does **not** come back.
- [ ] **4. Tip on demand.** Tap **More** (bottom right). Near the bottom, tap the small **How to save it as an app** link, and the same card opens. Tap **Got it**.
- [ ] **5. Walkthrough.** The welcome walkthrough shows (8 short screens, with dots at the top). Swipe or tap **Next** through: how to start, Entry Week, the cycles and Transition Weeks, when to test, and extras (Gut Checks, Hotel WODs). Every screen has **Skip**.
- [ ] **5a. About you.** On the **About you** screen, type a preferred name (or username), pick units and gender, and optionally a birthday and a known bodyweight. There is **no** password or account. Tap **Next**.
- [ ] **5b. Load the sample.** On the last screen, tap the small **Load a sample so I can look around** link. Train opens with the **Today** card and green days in **This week**. (If you skipped the walkthrough, load it from **More → Settings & Backup** instead.)
- [ ] **6. Load the book once.** On **Train**, scroll to the bottom and tap the small **Read the book (PDF)** button. The book opens. Scroll a few pages, then come back to the app with the back gesture.
- [ ] **7. Install.** Follow the tip's steps. **iPhone:** **Share** → **Add to Home Screen** → **Add**. **Android:** **Install app**, or **⋮** → **Install app**. The FMF icon appears on your home screen.
- [ ] **8. Share with a friend.** Tap **Share with a friend** at the top right. The phone's share sheet opens, or a **Share with a Friend** card with a QR code and **Copy link**. Close it.

## Part 2: Airplane Mode On

Turn on **Airplane Mode**, close the browser, and from now on open the app **from the home-screen icon only**.

- [ ] **9. Opens offline.** The splash plays and Train opens with the sample data. No browser bar shows. The save-as-app tip does not appear (it's installed now).
- [ ] **10. Log a lifting set.** On **Train**, tap **Start session**. In the session, open the block with a lift such as Back Squat (tap its name if it's folded). Each set row shows a **weight** box and a **reps** box, and a faint dashed **✓** box. Tap the weight box: the number keypad opens and the screen does **not** zoom in. Type a weight and reps in Set 1, then tap **✓**. It turns solid green and the rest timer bar appears at the bottom. While it counts, the digits don't jiggle sideways.
- [ ] **11. Rest timer survives a locked screen.** On the rest bar, tap **+15**. Lock the phone for 20 seconds, then unlock it. The time left is correct. It didn't freeze.
- [ ] **12. Nothing lost on close.** While the rest timer runs, swipe the app away and reopen it. Your set is still checked and the timer is still counting.
- [ ] **13. Planks log time only.** Open a session with a plank. Quick way: tap **Train → Program map → Cycle 1**, then tap session squares until you see **Side Plank** in a core block. Tap that block's name to open it.
  - Each set row shows **only a time box** (m:ss). No weight box, no reps box.
  - Each row has a small **⏱** button before the ✓.
- [ ] **14. Hold timer.** Tap **⏱** on Set 1. A timer card opens and counts down (for "each side" holds it runs side one, a 5-second switch, then side two). Let it finish. It beeps, and Set 1 now shows the time with a green ✓.
- [ ] **15. Other log types.** In the same or another session, check a few:
  - Bodyweight moves (push-ups, pull-ups): **reps only**.
  - Carries (farmer carry, sandbag carry): **weight only**, or **weight and time**.
  - Sprints and shuttles: **time only**.
  - Ladders and complexes: no boxes, just the set name and a ✓ to check it off.
- [ ] **16. Run timer (laps).** Open a session with a key run (intervals like **6 × 400m** with rest). Under the run block title, tap the orange **⏱** timer button. The timer card opens. Tap **Start**.
  - Tap **Finish rep** when you'd finish a rep. The rest countdown starts on its own and beeps when rest ends.
  - Tap **Close timer** at the bottom of the card when done.
- [ ] **17. EMOM or "every X" timer.** Find a block that says **every minute on the minute** or **every 2:30** (shuttle runs). Tap its **⏱** button, then **Start**. The big number counts down each round and beeps at the start of every round. The top line shows the round number. Tap **Close timer**.
- [ ] **18. Countdown timer.** Open the **10-Minute Snatch Test** (Entry Week or a test week) or any AMRAP. Tap its **⏱** button. It counts down from the set time, pips in the last 3 seconds, and beeps at zero.
- [ ] **19. Timer keeps going in the background.** Start any block timer. Tap the empty area above the card, or swipe it down, to close the card. A **timer bar** stays at the top, showing the time, with **play/pause** and **stop** buttons. Tap pause, then play. Lock the phone for 20 seconds, unlock, and the time is right. Swipe the app away and reopen it. The timer bar is still there and still counting. Tap the bar's time to reopen the card and close it again. Then tap the bar's **stop** button: it asks you to tap again; tap it again and the bar disappears.
- [ ] **20. Stopwatch and custom timer.** On any session, tap **⏱** in the strip at the top. Tap **Start**, wait 5 seconds, tap **Start** again to pause. Then open **Change the timer** inside the card, pick **Work/Rest**, enter 20 s work, 10 s rest, 8 rounds, and tap **Use this timer**. Tap **Start**, and it runs the intervals. Tap **Close timer**.
- [ ] **21. Gut check and WOD timers.** Tap **More → Additional Workouts → Gut Checks**, open any gut check. Above the workout text there's a **⏱ Whole gut check, for time** button (plus one for any timed part). Tap it, **Start**, then **Close timer**. Then go back to **Additional Workouts**, open **WOD Library**, open a WOD, and check it shows a timer button.
- [ ] **22. Finish a session.** Back in a session, check off a few sets, then tap **Next block** until it says **Finish workout** at the bottom. The **Workout done** sheet opens. Tap **Back to Train**: that day is green in **This week**.
- [ ] **23. Reset works.** Open the session you just finished. At the bottom, tap **Reset this session**, then tap it again to confirm. The check mark is gone. Tap **Finish workout** again (or **Finish early**).
- [ ] **24. Results.** Tap **Results**. Your tests show next to their targets. Scroll to **Lift PRs** and tap **Bench Press**. A progress chart opens.
- [ ] **25. Weigh-in, any field.** Tap **＋**, then **Weigh in**. Enter **only a waist**. It saves.
- [ ] **26. Combine clock.** Tap **Combine** and tap **Start**. Wait 5 seconds, then close and reopen the app. The clock kept counting. Tap **Reset**, then **Reset** again to confirm.
- [ ] **27. Book offline.** On **Train**, scroll to the bottom and tap **Read the Book (PDF)**. It opens with no signal.
- [ ] **28. Turn the phone sideways.** On a session screen, rotate to landscape. Open a timer too. Everything fits with no sideways scrolling. Rotate back.
- [ ] **29. Kilograms.** Tap **More → Settings & Backup**, choose **Kilograms**, and open a session. Worked-out loads show in kg. Switch back to **Pounds**.

## Part 3: Backup (Airplane Mode Still On)

- [ ] **30. Export.** In **More → Settings & Backup**, tap **Export backup** and save the file to your phone (Files or Downloads).
- [ ] **31. Remove and restore.** Tap **Remove the sample data**, then tap it again to confirm. Train is empty. Go back to Settings, tap **Import backup**, and pick the file. The sample's check marks and history come back.

## Part 4: Signal Back On

Turn **Airplane Mode off**.

- [ ] **32. EPUB and Kindle help.** On **Train**, scroll to the bottom and tap the small **Download EPUB** button. The file saves. Tap the tiny link under it, **How to open the EPUB on Kindle or Apple Books**, and the steps appear. Optional: follow one to send it to your Kindle.
- [ ] **33. Light mode.** Switch the phone to light mode, then reopen the app. It switches to the light theme. Switch back if you like.

## Part 5: New in v1.6.0 (Signal On or Off)

- [ ] **34. Tips tour.** Open **Combine**, **Results** and **More** for the first time. Each shows tip cards pointing at real parts of the screen (the rest of the screen dims): 3 or 4 on most screens, 12 on **Combine**. The Combine tips explain what the test is, why and when to take it, the clock, then each event in order with what to type in and how it scores. The scores match your Male/Female bracket. No tip card covers the part it points at. **Next** moves on; the last says **Got it**. Reopen a screen: the tips don't come back.
- [ ] **35. Tips settings.** In **Settings & Backup → Tips**, tap **Show all tips again**. Train shows its tips again. Tap **Turn off tips** on one card: no more tips anywhere. Turn them back on in Settings if you like.
- [ ] **36. Assessment prompt.** Tap **Remove the sample data** (twice). On Train, a small card says you haven't done an assessment yet, with **Entry Week tests** and **Log a result**. Tap its **✕**. Leave Train and come back: it stays gone.
- [ ] **38. Weigh-in reminder.** In **Settings → Reminders**, pick **every day**. With no weigh-in today, Train shows a small weigh-in card. Log a weigh-in with **＋**; the card goes away.
- [ ] **39. Backup reminder.** After the sample is removed and a few things are logged, a small **back up** row shows at the very bottom of Train (not a big banner at the top). Export a backup; the row goes away.
- [ ] **40. Profile.** **More → Your profile**: your name and details from the walkthrough are there. Change the preferred name and save. The More list shows the new name.
- [ ] **41. How the program works.** **More → Program Info → How the program works** reopens the guide. **Skip** or swipe through it.
- [ ] **42. More is grouped.** **More → Additional Workouts** shows Hotel WODs (for travel), the WOD Library and Gut Checks (for going above and beyond), each with a "when to use it" line.
- [ ] **43. Big taps.** In a session, the set boxes, ✓ buttons and rest timer buttons are easy to hit with a thumb, and nothing is hard to tap.
- [ ] **44. Light mode text.** In light mode, the orange links and labels are easy to read.
- [ ] **45. Optional: a computer or TV.** Open the link on a computer. The tabs become a side menu on the left, content sits in the middle, and dialogs open centred. On a big display or TV browser, everything is larger and readable from a distance.

## Part 6: New in v1.7.0 (Saving, Backups, What's New)

Run Part 6 on a phone that had **v1.6.x** installed with real data, so the update and the move to the new saving layout are tested.

- [ ] **V1. Update and What's new.** Open the app from the home-screen icon with a signal. Tap **"New version available · Tap to update"**. After the app reloads, a sheet slides up: **Updated to version 1.7.0**, **What's new**, "Your logs, tests and settings are all still here.", four items (Faster, safer saving; Smaller backups; See your storage; Opens faster) and one **Got it** button. Tap **Got it**.
- [ ] **V2. Nothing lost.** Train, Results and My Workouts show everything you had before the update: check marks, logged sets, food, weigh-ins, tests, Combine scores and your own workouts. **Settings → About** shows **1.7.0** and Data version **4**.
- [ ] **V3. Once only.** Close the app fully and reopen it. The What's new sheet does **not** come back.
- [ ] **V4. Not mid-workout.** (Needs a second update later, or skip.) If an update arrives while a session or rest timer is open, the What's new sheet waits and shows on the next launch instead.
- [ ] **V5. Opens faster.** Close and reopen the app. There is no spinning crosshair: Train shows in about a second. (A brand-new install still shows the full animation once.)
- [ ] **V6. Storage meter.** **More → Settings & Backup → Storage** shows **Your data** (a size in KB and a number of months), **Phone allows** (a size in GB) and **Protected**. No dashes, "NaN" or "undefined".
- [ ] **V7. Smaller backup.** Under **Back up your data**, tap **Export a smaller backup (.json.gz)**. The file saves (or the share sheet opens) and its name ends in **.json.gz**. If the link is missing, note the phone model: the browser can't compress, and **Export backup** still works.
- [ ] **V8. Import a .gz.** Log one test weigh-in. Tap **Import backup** and pick the .json.gz file. **"Backup restored"** shows and the test entry is gone. Tap **Undo the import**: it comes back.
- [ ] **V9. Merge.** Log one weigh-in. Tap **Merge a backup with what's here** and pick the backup from V7. **"Backup merged"** shows, and both the new entry and everything from the backup are there.
- [ ] **V10. Old backup.** Import a backup made with v1.6.x (a .json file). It imports as before.
- [ ] **V11. What's new on demand.** **More → Program Info → What's new** lists version 1.7.0 and its four items.
- [ ] **V12. A month of edits.** Log a set, delete a weigh-in, clear a check mark, then close and reopen the app. Everything is as you left it, and the deleted entry stays deleted.

## Part 7: New in v1.8.0 (Quick Log, Calories, Standards)

- [ ] **W6. Weigh in with waist.** Tap **Weigh in**. Enter weight and waist. The first time it asks for your height. Save. The card shows the weight, waist and **ratio 0.xx** on Body (tap your numbers), with its band (for example "under 0.50").
- [ ] **W7. ＋ Quick log.** From Train, tap **＋**. Three rows, Weigh in, Run or ruck and Test result, with Stopwatch and Combine below. Tap each in turn (close in between): each opens its form, the stopwatch bar, or the Combine.
- [ ] **W8. Log a run.** **＋ → Run or ruck**, Run, 3.1 miles, 24:48. Save. The toast shows an estimate. **Progress → Runs and Rucks** shows it with **8:00/mi**. Tap **Delete** twice to remove it.
- [ ] **W9. Calories after a workout.** Finish a session with a few sets checked. The **Workout done** sheet and the session's header show "About N kcal · N min, estimated". **Progress → Calories burned** counts it. Nothing says NaN.
- [ ] **W10. Planned length.** Train's **Today** card shows "about N min · about N kcal (est.)" under the session name.
- [ ] **W11. Tiers.** **Progress** tiles show Ready / Proven / Force Multiplier lines. With no height, the broad jump says "add your height". Log a **Plank** of 150: it saves as 2:30 and shows "Proven ✓ · next Force Multiplier 3:40".
- [ ] **W12. Old links and Share.** **Progress** has a **Run the Phantoms Combine** row that opens the Combine. **More** has **Share with a friend** with a QR code. The top bar has no share button.
- [ ] **W13. Computer.** On a laptop browser at full width, the side menu shows **＋ Log** as its first item.

## Part 8: New in v1.9.0 (Progress, Train, Session)

Run Part 8 on a phone that had **v1.8.0** installed with some real logs.

- [ ] **X1. Update and What's new.** Tap **"New version available · Tap to update"**. The sheet shows **Updated to version 1.9.0** with four items (Progress dashboard, Your focus, Insights, New Train and Session) and **Show me around (30 seconds)**. Tap it. The tour points at the range chips, a tile, **Edit**, the Insights card and the Train tab.
- [ ] **X2. Train.** Train shows **Today** with the session name, "About N min" when the session has a planned length, and **Start session** (or **Continue session** if you already logged a set). (Changed in v1.14.0, see Part 10.)
- [ ] **X3. Program map.** Tap **Program map**. The cycle tabs and the full grid of sessions are there, with **Week notes** and **Reset**. The phone's back gesture returns to Train.
- [ ] **X4. Session strip.** Open today's session. The strip shows **Block 1 of N** and "not started". Check a set: it says "0:0X elapsed" and keeps counting. Scroll: the strip stays at the top.
- [ ] **X5. Folding blocks.** Check every set of the open block: it folds to one line with a green tick and the next block opens. Tap a folded block's name: it opens. Tap the round tick on a block with no sets (a flow): it ticks and folds.
- [ ] **X6. ⋯ and ⏱.** Tap **⋯**: **Screen stays on**, **Auto rest timer**, **Previous** and **Skip to next** are there, and the toggles work. Tap **⏱**: the stopwatch starts.
- [ ] **X7. Rest bar.** With Auto rest on, check a set. The rest timer shows at the bottom and the big button hides until the rest ends or you skip it.
- [ ] **X8. Finish summary.** Tap **Finish workout**. The **Workout done** sheet shows Time, kcal (est.), Sets, any new PRs with an orange **PR** label, Volume against last week (when last week has one), a notes box, **Next: …** and **Back to Train**. Type a note, close, and the session's Notes box shows it.
- [ ] **X9. Progress tiles.** Open **Progress**. Tap each range chip: the tiles change. Tap a tile: its chart opens full screen with **← Progress**, a one-line summary, and **Daily / Weekly / Monthly**. On **Year** the chart switches to weekly and says why. Days with nothing logged show small dots, not zero bars. Nothing says NaN or undefined.
- [ ] **X10. Calories and protein charts.** The Calories eaten chart shows a green target band and the macro split ring. The Protein chart shows a band and a "Days at target" ring.
- [ ] **X11. Edit.** Tap **Edit**. Star two more tiles (four in all). Try a fifth: a toast says up to 4. Move one with ▲ ▼, then drag one by **≡**. Tap **Done**: the starred tiles are large at the top in your order. Close the app fully and reopen: still the same. **Reset to default** (tap twice) puts it back.
- [ ] **X12. Insights.** Tap the Insights card. Cards without enough data say what they need. With 3 waist measurements over 3 weeks, **Bodyweight vs waist** shows two stacked charts and the four-way chips.
- [ ] **X13. Remembered.** Pick **12 wk**, open a chart and pick **Monthly**, set a muscle filter in the Exercise Guide. Leave and come back (and close and reopen the app): all three are kept. Scroll down Progress, open a chart, go back: the scroll position is kept.
- [ ] **X14. Delete in sheets.** In Progress → **Tests**, tap a test row: its sheet has **Delete** (tap twice). In **Runs and Rucks**, tap a run: its sheet has **Delete**.

## Part 9: New in v1.9.1 (Fixes From Phone Screenshots)

- [ ] **Y1. Folded blocks.** Program map → Hypertrophy → Week 1 → Monday. Block C reads **Glutes & Hamstrings** on a normal line, with "Walk back to the start" beside it. Tuesday's two **Chest & Lats** blocks name their exercises.
- [ ] **Y2. PRs.** In a lift you have never logged, check the ramp sets: no **PR** label. In a later workout, a heavier set shows it.
- [ ] **Y3. Entry Week, Tuesday, Upper Flow 1.** The Kneeling T-Spine Rotation line keeps its bullet and reps in place. Tap the name: its page opens.
- [ ] **Y4. Hotel WOD 1.** **Dumbbell Thruster** is underlined and opens the Thruster page.

## Part 10: New in v1.9.2 (Less to Log)

- [ ] **L1. Check-only sets.** Program map → Hypertrophy → Week 1 → Monday. The broad jumps and sprints have one ✓ per set and no boxes. Back Squat still has weight and reps.
- [ ] **L2. Timed holds.** On a side plank, tap ⏱. When it ends, that set is checked.
- [ ] **L3. Old results.** Open a session where you logged jumps or sprints before. **Logged** shows them under the checks.
- [ ] **L4. Prone start.** The sprint is called **Prone Start**, and its name opens the how-to page.

## Part 11: New in v1.13.0 (Mobility Flows)

- [ ] **M1. Today's flow.** Program map → Hypertrophy → Week 1. Monday opens with **Quick Hip Flow 1**, Friday with **Quick Hip Flow 2**. Tap the name: three movements with how to do each. No movements are listed in the workout itself.
- [ ] **M2. The list.** More → Learn the Movements → **Mobility Flows**: five hip, five upper, three run, three deep stretch. Each opens.
- [ ] **M3. Weekend.** Program map → Hypertrophy → Week 1 notes: **Weekend Mobility Routine (Deep Flow 1)**. Both names open.
- [ ] **M4. Pick one.** Hotel WOD 1: tap **Hip Flow**. A list of five opens, and each opens its flow.
- [ ] **M5. Rear delts.** Hypertrophy → Week 1 → Tuesday: **Chest-Supported Rear Delt Fly**, no Face Pull. Its name opens the how-to page.

## Part 12: New in v1.14.0 (Simpler Train, Back, Progress)

- [ ] **Z1. Train.** Only today's session, this week and at most one reminder show. Hide the reminder with ✕: no other one takes its place.
- [ ] **Z2. Back from the map.** Program map → tap a session → ← : you are on Program map. The phone's back does the same.
- [ ] **Z3. Back with a sheet open.** In a session tap ⋯, then use the phone's back: the sheet closes and you stay in the session.
- [ ] **Z4. Combine day.** Open a Combine session (Entry Week, Monday). **Open the Combine clock and scorer** at the top opens the Combine, and ← returns to the session.
- [ ] **Z5. Progress.** Two focus tiles, **All numbers**, then one row each for Tests, Combine, Runs and Rucks, and Lift PRs. Each opens its own screen with a Log button.

## Part 13: New in v1.14.1 (Safer Start-Up)

- [ ] **S1. Close while opening.** With some sets logged, close the app fully, open it and swipe it away at once. Do that five times. Open it again: every log is still there.

## Part 14: New in v1.15.0 (Body)

- [ ] **F3. Body.** Tap **Progress**, then **Body**. The trend, waist, ratio and height show. ← returns to Progress.
- [ ] **F4. Fix a weigh-in.** On Body, tap a weigh-in, change it and save. Then delete one (it asks for a second tap).
- [ ] **F5. Height.** Tap the height on Body and enter it as 5'10. The ratio updates.

## Part 15: New in v1.16.0 (Hypertrophy Rework)

- [ ] **H1. Long Arm Superset.** Program map → Hypertrophy → Week 2 → Thursday. The last block has four stations and a 30 on / 30 off timer for 28 rounds.
- [ ] **H2. Deadlift numbers.** Log a **Deadlift 1RM** on Progress. Hypertrophy Week 1 Friday shows your weights for the four sets, and Pull-Up shows your reps from your Combine max.
- [ ] **H3. Old workouts.** Open a Hypertrophy or Strength Friday you logged before this update. It still shows the hex bar and your sets.
- [ ] **H4. Strength Ladder.** Progress → Strength Ladder Goals asks for Squat, Deadlift and Bench.

## Part 16: New in v1.17.0 (First-Time Users)

- [ ] **N1. On-Ramp sticks.** On a new phone, pick On-Ramp in the walkthrough. Train shows On-Ramp Week 1. Log one set, close the app and open it: still On-Ramp.
- [ ] **N2. Four tests.** On-Ramp day 1, block C has four tests with a box each. Fill them in. The Grind below shows your reps.
- [ ] **N3. The big button.** Tap Start workout, then Next block to the end. The last tap says Finish workout, and the page then says Completed.
- [ ] **N4. Finish early.** With blocks left, scroll down and tap Finish early. It asks first.
- [ ] **N5. Come back.** Mid-workout, open Progress, then Train, then Continue session. The block you were in is open.
- [ ] **N6. Suggested weights.** With no Squat 1RM, open Hypertrophy Week 1 Monday. Type a 5-rep weight. Every set shows a weight.
- [ ] **N7. Combine times.** Run 1 opens the number pad. Type 320 and leave the box: it reads 3:20.

## Part 17: New in v1.18.0 (Gym Manuals)

- [ ] **P1. The list.** **More**, at the bottom under **Book and Gym Manuals**, tap **Gym manuals**. It shows Manual 0 to Manual 7, each with pages, size and **Download**.
- [ ] **P2. Download.** From the home-screen app, tap **Download** on Manual 1. On Android the PDF downloads. On iPhone the share sheet opens, with **Print** and **Save to Files**. You can get back to the app.
- [ ] **P3. Print.** Print pages 17 to 20, Letter, landscape, two-sided, **flip on short edge**. The backs are the right way up and the wide margin is on the left of odd pages.
- [ ] **P4. Airplane mode.** Manual 1 downloads again. A manual you never downloaded shows a short message instead of an error.
- [ ] **P5. The book.** Open the book (PDF) with a signal. Hypertrophy Week 1 Friday shows the deadlift. It opens again in airplane mode.

## Results

Passed: ____ / 128 (45 + U1–U3 on an upgraded phone + V1–V12 for v1.7.0 + W1–W13 for v1.8.0 + X1–X14 for v1.9.0 + Y1–Y4 for v1.9.1 + L1–L4 for v1.9.2 + M1–M5 for v1.13.0 + Z1–Z5 for v1.14.0 + S1 for v1.14.1 + F1–F6 for v1.15.0 + H1–H4 for v1.16.0 + N1–N7 for v1.17.0 + P1–P5 for v1.18.0)

| Step | What happened | Screenshot? |
|---|---|---|
| | | |
| | | |

Send failures to Claude with the step number, your phone model, and a screenshot.

## After Every Future Update

Open the app from the home-screen icon with a signal. Within a minute or two, **"New version available · Tap to update"** appears at the bottom. Tap it. The app reloads on the new version, and your data stays. Then run steps 10, 13, 16, 22, 27 and 34 again, and check the What's new sheet (V1, V3) ＋ Quick log (W7), and Progress (X9).

## New in v1.19.0

- [ ] **C1. One question.** On a new phone (or after **Erase everything**), the first screen asks what you can do. Tap **Yes** or **Not yet**: the workout opens, then the steps to save the app. No other screens come first.
- [ ] **C2. Partway.** Tap **I'm partway through**, a cycle and a week. Train opens on that week.
- [ ] **C3. From the bench.** Lay the phone on the floor in a workout. Weight, reps and the rest timer read easily.
- [ ] **C4. Last weight.** Type a weight in set 1. Sets 2 and up show it in grey, and checking one off saves it.
- [ ] **C5. Missing number.** Open On-Ramp Week 1, Monday, block D. Tap **Add your test result**, type 30: it reads 9 reps and you stay on the same block.
- [ ] **C6. No false finish.** Start a workout, go to the end without checking anything off and tap **Finish workout**. It asks first.
- [ ] **C7. Pictures.** Tap five exercise names. Each shows a drawing that matches the movement.
- [ ] **C8. Reset offline.** In airplane mode, tap **More → Settings & Backup → Reset app files** twice. It says there is no signal and the app keeps working.

## New in v1.20.0

- [ ] **D1. Test boxes.** Open Entry Week, Tuesday. Type your push-ups in the box and tap the check: the block folds and the sit-ups open. Progress shows the result.
- [ ] **D2. Times.** On the plank, type minutes and seconds. On Friday's broad jump, type feet and inches.
- [ ] **D3. Fix a result.** Go back to the push-ups, type another number and tap the check. Progress shows one result, the new one.
- [ ] **D4. Combine day.** Open Entry Week, Monday. The big button opens the clock. Type scores and tap **Save and finish**: the workout is done.
- [ ] **D5. Retype.** Log 115 lb, tap the 115 and type 120. The box reads 120, not 115120.
- [ ] **D6. Too big.** Type 99999 over it and tap another box. It goes back to 120.
- [ ] **D7. Next set.** In a superset, check off set 1 of the first exercise. Set 1 of the second one gets the frame, is on screen, and the top line names it.

## New in v1.21.0

- [ ] **E1. Calorie Counter.** From the home-screen app, tap **More → Get the FMF Calorie Counter**. The other app opens in its own window and shows how to install it. Close it: this app is still on More.

## New in v1.23.0

- [ ] **F1. Both modes.** In **More → Settings & Backup**, switch between dark and light. Train, a workout, Progress and Body are easy to read in each.
- [ ] **F2. In the sun.** Take light mode outside. Weight, reps and the grey text read at arm's length.
- [ ] **F3. One bright thing.** In a workout, the bright color marks the next set, the big button and the running timer, nothing else.
- [ ] **F4. A record.** Log a weight above your best. "PR" shows in amber.
- [ ] **F5. The icon.** Remove the app from the home screen and add it again: the new icon is black with a cyan X. The opening screen is black with a cyan X in dark mode, bone with a blue X in light mode. Save a backup first.

## New in v1.23.1

- [ ] **G1. The icon on Android.** Open the app, then tap **⋮ → Review app update** and accept. After you close and reopen the app, the icon and opening screen are black with a cyan X.
- [ ] **G2. First screen.** On a new install, the headline reads "Every day is interview day."

## New in v1.24.0

- [ ] **H1. The question.** Open the next workout. "How do you feel today?" sits above the blocks. Tap Start workout without answering: nothing changes.
- [ ] **H2. Worn out.** On another workout, tap Worn out. The weights stay the same, there are fewer sets, and the changed blocks say what they were. Start it, then tap Do the full workout: everything is back.
- [ ] **H3. Sick.** Tap Sick. The fever rule shows, and a hard run says to skip it.
- [ ] **H4. A record.** Log a weight above your best. A banner shows the new number and the old one, then leaves by itself. The next heavier set only gets the "PR" mark.
- [ ] **H5. Finish.** Finish a workout. The summary shows this week's marks, with today's filled in.

## New in v1.25.0

- [ ] **I1. Scrolling.** Scroll Train, Progress and an open workout quickly. It moves as smoothly as before, with the blurred bars on screen.
- [ ] **I2. Reading the bars.** With the rest timer running, scroll a workout. The timer, the strip at the top and the tab names stay easy to read, in dark and light mode.
- [ ] **I3. Pop-ups.** Tap **+ Log**. Every row reads clearly over the blurred screen.

## New in v1.26.0

- [ ] **J1. Your app.** Open the app from the home screen, then open the link in the browser you already use it in. Both go straight to Train with your log.
- [ ] **J2. A new visitor.** Open the link in a private window. The welcome page shows. Slide the week, Gut Check and manual cards with a finger.
- [ ] **J3. Get the app.** On an Android phone without the app, tap **Get the app**: Chrome offers to install, or the steps show. On an iPhone the steps show. The installed app opens on "Every day is interview day", not on the welcome page.
- [ ] **J4. Downloads.** Download one manual and the book from the welcome page.
- [ ] **J5. Use it in this browser.** Tap it at the bottom of the page. The app opens and asks its first question.

## New in v1.30.0

- [ ] **O1. Update.** Accept the update on a phone with meals logged. The bar at the bottom shows Train, ＋, Progress and More, evenly spaced, and nothing else you logged has changed.
- [ ] **O2. Body.** Tap **Progress**, then **Body**. Your weigh-ins are all there. ← returns to Progress.
- [ ] **O3. Food.** **More → Get the FMF Calorie Counter** still opens the other app.

## New in v1.33.0

The code was reorganized and nothing should look different, so walk through the usual things once.

- [ ] **S1. Update.** A phone on v1.32.1 offers the new version. After the tap, your logs, tests and settings are all there.
- [ ] **S2. A workout in airplane mode.** Check off sets, let a rest timer run with the screen locked, close the app, open it again, finish the workout.
- [ ] **S3. Kilograms.** Turn on kilograms in Settings. In a workout with "% of 1RM", the weight in the text and the grey one in the boxes are the same.
- [ ] **S4. Backup.** Export a backup and import it again.

## New in v1.32.1

- [ ] **R1. Next set in sight.** Check off the last set of a block, then tap **Next block** while the rest timer runs. The first set of the new block, with the cyan edge, is above the big button. Best tried on the smallest phone you have.

## New in v1.32.0

- [ ] **Q1. Typed sets.** Type weights in two sets, don't tap ✓, then tap **Next block**. It asks "Count these 2 sets?". Yes counts them.
- [ ] **Q2. Rest.** Check off the last set of a block. The rest timer runs and **Next block** is still there above it. After the last set of the workout, no rest starts.
- [ ] **Q3. Combine clock.** Start the clock, scroll to Block 6 and type a score. The time and event stay at the top, and the number pad doesn't cover the box.

## New in v1.31.0

- [ ] **P1. Log tab.** The bar at the bottom shows Train, Log, Progress and More at one height, with nothing sticking up. Turn the phone sideways: still even.
- [ ] **P2. Log pop-up.** Tap **Log** during a workout, then Back. The pop-up closes and you are still in the workout.
