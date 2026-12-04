# FMF Program App: Phone Test Plan (v1.5.0)

Link: **https://jsquared6.github.io/fmf-program/**

About 20 minutes. Run it once on an iPhone and once on an Android phone. Check each box as it passes. If one fails, take a screenshot and note the step number.

Phone and OS: ______________________ Date: __________ Tester: __________

## Find Your Way Around First

The app has three fixed parts on every screen.

- **Top bar.** The FMF logo sits at the top left. Tap it any time to jump back to Train. **Share** sits at the top right.
- **Tab bar.** Five tabs run along the bottom: **Train**, **Fuel**, **Combine**, **Results**, **More**. The tab you are on is highlighted.
- **Back links.** Screens inside a tab show a **← back** link at the top left (for example **← More**). Your phone's own back gesture works too.

Where things live:

- **Train:** a row of program tabs across the top (**On-Ramp**, **Entry Week**, **Cycle 1**, **Cycle 2**, and so on). Swipe that row sideways to see them all. Below it is the orange **Pick up here** card, then a grid of numbered session squares. A green check on a square means done. At the bottom are the book buttons.
- **A session screen:** the title at the top, then a row of pill buttons: **Screen stays on**, **Auto rest timer**, and **⏱ Stopwatch**. Below that are the blocks, lettered A, B, C. Each exercise has a **Log** button on its right. Timed blocks show an orange **⏱ timer button** under the block title. The green **✓ Mark complete** button sits at the very bottom.
- **More:** a list. From the top: **How to save it as an app** (only before you install), **My Workouts**, the libraries (Gut Checks, Hotel WODs, WOD Library), **Exercise Guide**, **Mobility Flows**, **Tests & Testing Calendar**, **Nutrition Guide**, **Glossary**, and **Settings, Backup & About** at the bottom.

## Part 1: With a Signal

- [ ] **1. First open.** Open the link in **Safari** (iPhone) or **Chrome** (Android). The crosshair spins for about two seconds.
- [ ] **2. Save-as-app tip.** Right after the splash, a card slides up titled **Save it as an app**.
  - iPhone in Safari: it says tap **Share**, then **Add to Home Screen**, then **Add**.
  - iPhone in Chrome or another browser: the first line says to open the page in Safari first.
  - Android: it shows an **Install app** button, or says tap **⋮** then **Install app**.
  - Tap **Got it**. The card closes.
- [ ] **3. Tip shows once.** Pull down to refresh the page. The tip does **not** come back.
- [ ] **4. Tip on demand.** Tap **More** (bottom right). The first row is **How to save it as an app**. Tap it, and the same card opens. Tap **Got it**.
- [ ] **5. Welcome setup.** If the welcome screen shows, choose **Pounds** and your bracket, then tap **Load a sample so I can look around**. (If it's gone, go to **More → Settings, Backup & About** and load the sample there.) Train opens with check marks and an orange **Pick up here** card.
- [ ] **6. Load the book once.** On **Train**, scroll to the bottom and tap **Read the Book (PDF)**. The book opens. Scroll a few pages, then come back to the app with the back gesture.
- [ ] **7. Install.** Follow the tip's steps. **iPhone:** **Share** → **Add to Home Screen** → **Add**. **Android:** **Install app**, or **⋮** → **Install app**. The FMF icon appears on your home screen.
- [ ] **8. Share.** Tap **Share** at the top right. The share sheet opens, or a QR code with a **Copy link** button. Close it.

## Part 2: Airplane Mode On

Turn on **Airplane Mode**, close the browser, and from now on open the app **from the home-screen icon only**.

- [ ] **9. Opens offline.** The splash plays and Train opens with the sample data. No browser bar shows. The save-as-app tip does not appear (it's installed now).
- [ ] **10. Log a lifting set.** On **Train**, tap the **Pick up here** card's button. In the session, find a lift such as Back Squat and tap **Log** on its right. Each set row shows a **weight** box and a **reps** box. Type a weight and reps in Set 1, then tap **✓** at the end of the row. The ✓ turns green and the rest timer bar appears at the bottom.
- [ ] **11. Rest timer survives a locked screen.** On the rest bar, tap **+15**. Lock the phone for 20 seconds, then unlock it. The time left is correct. It didn't freeze.
- [ ] **12. Nothing lost on close.** While the rest timer runs, swipe the app away and reopen it. Your set is still checked and the timer is still counting.
- [ ] **13. Planks log time only.** Open a session with a plank. Quick way: tap **Train → Cycle 1**, then tap session squares until you see **Side Plank** in a core block. Tap **Log** next to it.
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
- [ ] **19. Timer keeps going in the background.** Start any block timer. Tap the empty area above the card, or swipe it down, to close the card. An orange **timer bar** stays at the bottom, showing the time. Lock the phone for 20 seconds, unlock, and the time is right. Swipe the app away and reopen it. The timer bar is still there and still counting. Tap the bar to reopen the card, then tap **Close timer**.
- [ ] **20. Stopwatch and custom timer.** On any session, tap the **⏱ Stopwatch** pill at the top. Tap **Start**, wait 5 seconds, tap **Start** again to pause. Then open **Change the timer** inside the card, pick **Work/Rest**, enter 20 s work, 10 s rest, 8 rounds, and tap **Use this timer**. Tap **Start**, and it runs the intervals. Tap **Close timer**.
- [ ] **21. Gut check and WOD timers.** Tap **More → Gut Check Library**, open any gut check. Above the workout text there's a **⏱ Whole gut check, for time** button (plus one for any timed part). Tap it, **Start**, then **Close timer**. Then **← back** twice, open **WOD Library**, open a WOD, and check it shows a timer button.
- [ ] **22. Finish a session.** Back in a session, tap **✓ Mark complete** at the bottom, then **Next session**. Tap **Train**: that session's square now has a green check.
- [ ] **23. Reset works.** Open the session you just finished. At the bottom, tap **Reset this session**, then tap it again to confirm. The check mark is gone. Mark it complete again.
- [ ] **24. Results.** Tap **Results**. Your tests show next to their targets. Scroll to **Lift PRs** and tap **Bench Press**. A progress chart opens.
- [ ] **25. Fuel, any field.** Tap **Fuel** and add **calories only**. Protein, carbs and fat show a dash, not a 0. Add a weigh-in with **only a waist**. It saves.
- [ ] **26. Combine clock.** Tap **Combine** and tap **Start**. Wait 5 seconds, then close and reopen the app. The clock kept counting. Tap **Reset**, then **Reset** again to confirm.
- [ ] **27. Book offline.** On **Train**, scroll to the bottom and tap **Read the Book (PDF)**. It opens with no signal.
- [ ] **28. Turn the phone sideways.** On a session screen, rotate to landscape. Open a timer too. Everything fits with no sideways scrolling. Rotate back.
- [ ] **29. Kilograms.** Tap **More → Settings, Backup & About**, choose **Kilograms**, and open a session. Worked-out loads show in kg. Switch back to **Pounds**.

## Part 3: Backup (Airplane Mode Still On)

- [ ] **30. Export.** In **More → Settings, Backup & About**, tap **Export backup** and save the file to your phone (Files or Downloads).
- [ ] **31. Remove and restore.** Tap **Remove the sample data**, then tap it again to confirm. Train is empty. Go back to Settings, tap **Import backup**, and pick the file. The sample's check marks and history come back.

## Part 4: Signal Back On

Turn **Airplane Mode off**.

- [ ] **32. EPUB and Kindle help.** On **Train**, scroll to the bottom and tap **Download for Kindle or Apple Books (EPUB)**. The file saves. Tap **How to open it on Kindle**, and the steps appear. Optional: follow one to send it to your Kindle.
- [ ] **33. Light mode.** Switch the phone to light mode, then reopen the app. It switches to the light theme. Switch back if you like.

## Results

Passed: ____ / 33

| Step | What happened | Screenshot? |
|---|---|---|
| | | |
| | | |

Send failures to Claude with the step number, your phone model, and a screenshot.

## After Every Future Update

Open the app from the home-screen icon with a signal. Within a minute or two, **"New version available · Tap to update"** appears at the bottom. Tap it. The app reloads on the new version, and your data stays. Then run steps 10, 13, 16, 22 and 27 again.
