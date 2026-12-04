# Deploy and Test the FMF Program App

The app is plain static files. Any HTTPS static host works with no server setup. GitHub Pages is recommended because it's free and keeps every version. Claude can also push updates to it for you.

## A. Deploy in Under 5 Minutes (GitHub Pages)

1. Sign in at github.com (a free account is fine).
2. Click **+ → New repository**. Name it `fmf-program`. Choose **Public**, then **Create repository**.
3. Click **uploading an existing file**. Drag in **everything inside the app folder**: `index.html`, `styles.css`, `data.js`, `manifest.json`, `sw.js`, the `.md` files, and the `book`, `js`, `fonts`, `icons` and `vendor` folders. The book PDF is about 20 MB, under GitHub's 25 MB limit for files uploaded in the browser. Give the upload a minute. Click **Commit changes**.
4. Open **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**. Click **Save**.
5. Wait 1–2 minutes and refresh. Your link shows at the top, like `https://YOURNAME.github.io/fmf-program/`.

Other hosts work the same way. On Cloudflare Pages or Netlify, upload the same folder. No build command, output folder `/`.

## B. Push an Update Safely

1. Make the change. If Claude makes it, Claude also does step 2.
2. In `sw.js`, raise the version on line 3, for example `fmf-v1.3.0` → `fmf-v1.3.1`. This tells phones a new version exists. **Skipping it means phones keep the old copy.**
3. Upload the changed files to the repository (drag them in, then **Commit changes**).
4. Within a minute or two, phones that open the app see **"New version available · Tap to update"**. Nothing changes in the middle of a workout. The update happens only when the person taps, and everything they logged stays.

**If the saved data shape ever changes:** raise `SCHEMA_VERSION` in `js/core.js` and add a step to `MIGRATIONS` that upgrades the old shape. Steps only add or reshape fields. They never delete logs, tests or PRs.

**To roll back:** open the repository's **Commits**, pick the last good one, and restore those files. Then raise the `sw.js` version again.

**If someone gets stuck on an old version:** in the app, go to **More → Settings, Backup & About → Reset app files**. Their training data stays.

## C. 5-Minute Phone Test (Airplane Mode)

Do this once on an iPhone and once on an Android phone after every deploy.

1. **Install.** Open the link with a signal, in Safari (iPhone) or Chrome (Android). The welcome screen appears. Choose **Pounds**, your bracket, then **Load a sample so I can look around**. A banner offers to install. Add the app to your home screen, then close the browser.
2. **Go offline.** Turn on Airplane Mode. Open the app from the home-screen icon. The splash plays, then Train opens with the sample's check marks.
3. **Log a session.** Open the orange **Pick up here** session. Tap **Log** under an exercise:
   - Type a weight and reps in Set 1, then tap ✓. The rest timer appears at the bottom.
   - Tap **+15**, then lock the phone for 20 seconds and unlock it. The timer shows the right time left.
4. **Refresh test.** While the timer runs, swipe the app closed and reopen it. The set is still checked, and the timer is still counting.
5. **Finish.** Tap ✓ on a second set, then **Mark complete**. Tap **Next session**. Go back to Train: the session shows a green check.
6. **Results.** Open **Results**. The sample's tests show next to their targets. Tap **Bench Press** under Lift PRs, and a progress chart opens.
7. **Fuel.** Add **calories only** (no protein, carbs or fat). The other boxes show a dash. Add a weigh-in with **only a waist**. It saves.
8. **Combine.** Tap **Start** on the clock, wait 5 seconds, then close and reopen the app. The clock kept counting.
9. **Backup.** Go to **More → Settings, Backup & About → Export backup**, and save the file to your phone. Tap **Remove the sample data**, then **Import backup** and pick the file. Everything comes back.
10. **Units.** Switch to **Kilograms** in Settings, open a session, and confirm the worked-out loads show in kg. Switch back.
11. **Planks and timers.** Open a session with **Side Plank** and tap **Log**. Each set shows only a time box and a ⏱ button. Tap ⏱: the hold timer runs and fills in the set when it ends. On a run or EMOM block, tap the orange ⏱ button under the block title, then **Start**. Close the card: the timer bar stays at the bottom and keeps counting after you close and reopen the app.
12. **First-open tip.** On a phone that has never opened the link, the **Save it as an app** card shows after the splash, once. (The full walkthrough is in PHONE-TEST-PLAN.md.)
13. **The book.** With a signal, tap **Read the Book (PDF)** and let it load once. Turn Airplane Mode on and open it again: it still opens. Tap **Download for Kindle or Apple Books (EPUB)**, then **How to open it on Kindle**, and follow one of the steps.

Turn Airplane Mode off. If you've just deployed a new version, reopen the app and watch for the update banner.

## D. Message for Beta Testers (Copy and Paste)

> Hey, you're one of the first to try the **FMF Program** app: the full one-year Force Multiplication training program on your phone. It's free, and it works with no signal once it's installed.
>
> **Install it (1 minute):**
> 1. Open this link: **https://YOURNAME.github.io/fmf-program/**
> 2. **iPhone:** open it in Safari, tap the Share button, then **Add to Home Screen**. **Android:** in Chrome, tap **Install app** (or ⋮ → Add to Home screen).
> 3. Open it from your home screen and pick where you start.
>
> **What I'd love feedback on:** anything confusing, any screen that looks off on your phone, and whether logging a set feels fast in the gym.
>
> The full book is inside the app too: tap **Read the Book (PDF)**, or download the EPUB for Kindle or Apple Books (the app shows you how).
>
> Your data stays on your phone. Nothing is uploaded. Back it up now and then under **More → Settings → Export backup**.
>
> Reply with screenshots if something breaks, and tell me your phone model. Thanks!
