# FMF Program App

The Force Multiplication Fitness Program as an offline phone app. Plain HTML, CSS, and JavaScript. No frameworks, no accounts, no servers, no tracking. Everything a user logs stays on their phone.

## Put It Online (GitHub Pages, free)

Do this once, about 10 minutes.

1. Make a free account at github.com.
2. Click **New repository**. Name it `fmf-program`, set it to **Public**, and click **Create repository**.
3. On the new repository page, click **uploading an existing file**. Drag in **everything inside this folder** (index.html, styles.css, data.js, manifest.json, sw.js, and the js, icons, vendor, book, manuals and welcome folders). Click **Commit changes**.
4. Go to **Settings → Pages**. Under **Branch**, pick `main` and `/ (root)`, then **Save**.
5. Wait a minute or two. Your link appears at the top of that page, like `https://yourname.github.io/fmf-program/`.

Open that link on your phone. That's the link you share.

## Install on a Phone

- **iPhone:** open the link in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap **⋮**, then **Install app** or **Add to Home screen**.

After the first open, it works with no signal.

## Updating the App

1. Replace the changed files in the repository (drag them in again, then **Commit changes**). Every version is saved under **Commits**, so you can roll back.
2. Phones pick up the new version the next time they open the app with a signal. Their logs and history stay.

Raise the `VERSION` line at the top of `sw.js` with every update (for example `fmf-v1.6.0` → `fmf-v1.6.1`), together with `APP_VERSION` in `js/core.js`. Phones then show "Update ready · Tap to refresh" and switch only when tapped, never during a workout. To check a release on a phone, follow `PHONE-TEST-PLAN.md`.

## The Book

The full book ships inside the app, in the `book/` folder:

- `book/FMF-Program.pdf`: opens from **Read the Book (PDF)** on the home screen and the More tab.
- `book/FMF-Program.epub`: downloads from **Download for Kindle or Apple Books (EPUB)**. The **How to open it on Kindle** button walks people through Send to Kindle (Kindle app, email, or computer) and Apple Books.

The book isn't part of the first download, so installing the app stays fast. Each file is saved on the phone the first time it's opened, and then it works offline. It lives in its own cache, so app updates don't download the book again.

The app link is public, so anyone with the link can download the book.

**After a book change:** `bash _build/dist.sh` copies the new PDF and EPUB into `pwa/book/`. To make phones fetch the new book, raise `BOOK` in `sw.js` (for example `fmf-book-v1` → `fmf-book-v2`) as well as `VERSION`.

## What's Inside

| File | Job |
|---|---|
| `index.html` | The page, the launch animation, the tab bar (a side menu on computers), the rest timer and stopwatch bars, the update banner |
| `styles.css` | Look and layout. Dark by default, follows the phone's light or dark setting, works in portrait and landscape, and scales up for computers, displays and TVs. See `DESIGN.md` |
| `data.js` | The whole program, built from the book by `_build/export_pwa.py`. Don't edit it by hand |
| `js/core.js` | Settings, helpers, and storage (IndexedDB `meta` plus one key per month, with a smaller localStorage spare copy) |
| `js/whatsnew.js` | What's new after an update, its one-time tours, and the What's new list in More |
| `js/model.js` | Program structure and the user's test numbers |
| `js/figures.js` | One drawing per exercise, start and finish, drawn from a table of poses (no image files) |
| `js/flows.js` | The 16 mobility flows and which one each day gets; the rear delt fly that replaced the weighted face pull |
| `js/calc.js` | Turns the book's load rules into numbers; renders the book's text |
| `js/soundEffects.js` | Synthesized sound effects (click, rest chime, celebration chord) and vibration cues. No audio files |
| `js/timer.js`, `js/clock.js` | Rest timer and keep-screen-on; the workout stopwatch and interval timer |
| `js/progress.js` | PRs, estimated 1RM, progress charts |
| `js/train.js`, `js/session.js` | Train tab and the session logger |
| `js/results.js`, `js/body.js`, `js/combine.js` | Progress, Body (weight, waist, height) and the Combine. `S.fuel` holds meals logged before v1.30.0: kept in backups, not shown |
| `js/manuals.js` | Gym Manuals: the download list and how to print |
| `js/library.js`, `js/routines.js` | Library screens and My Workouts (the builder) |
| `js/settings.js`, `js/release.js` | Settings, profile, reminders, backup, sharing; sample data, install banner, update prompt, backup reminder, cache reset |
| `js/onboard.js`, `js/tour.js` | The first-run walkthrough and "How the program works" guide; the tips tour |
| `js/program.js`, `js/hypertrophy.js` | Changes to the program made after the book was written, applied to `data.js` at load: v1.16.0, then the rebuilt Hypertrophy cycle (v1.27.0). A replaced day stays as `day.was`, for workouts already logged |
| `js/gate.js`, `welcome/` | Decides who gets the welcome page; the page itself (own CSS, scripts, fonts, images). `welcome/program.js` holds copies of Week 1, the Gut Checks and the drawings |
| `js/main.js` | Router, crash recovery card, start-up |
| `sw.js` | Service worker. Saves the app's files on the phone for offline use (not `welcome/`) |
| `manifest.json`, `icons/` | Home-screen name, colors, and icons |
| `book/` | The book as a PDF and an EPUB |
| `manuals/` | The eight gym manuals as print-ready PDFs. After changing one, raise `MANUALS` in `sw.js` and `MANUAL_CACHE` in `js/manuals.js`, and update its pages and size in `js/manuals.js` |
| `vendor/qrcode.js` | The QR code maker (MIT). The app uses the phone's built-in fonts (only `welcome/` brings its own). |
| `tests/` | The test suites (unit, fuzz, offline, chaos, Playwright). Not part of the app and not cached by the service worker. See `tests/README.md` |

## Rebuilding After a Book Change

From the book folder: `bash _build/build.sh`, `bash _build/dist.sh` (it runs the app export too), then bump `VERSION` in `sw.js` and upload the `pwa` folder's changed files.

## More Docs

- `DESIGN.md`: size tiers, colours, type, screen sizes, and the no-inline-styles rule.
- `CHANGELOG.md`: what changed in each version.
- `PHONE-TEST-PLAN.md`: the step-by-step phone check for each release, including airplane mode.

## Data and Privacy

Nothing leaves the phone. Users back up with **More → Settings & Backup → Export backup**, which saves a `.json` file they can import on a new phone. Clearing the browser's site data for the app deletes their history, so encourage a backup now and then.
