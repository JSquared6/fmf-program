# FMF Program App

The Force Multiplication Fitness Program as an offline phone app. Plain HTML, CSS, and JavaScript. No frameworks, no accounts, no servers, no tracking. Everything a user logs stays on their phone.

## Put It Online (GitHub Pages, free)

Do this once, about 10 minutes.

1. Make a free account at github.com.
2. Click **New repository**. Name it `fmf-program`, set it to **Public**, and click **Create repository**.
3. On the new repository page, click **uploading an existing file**. Drag in **everything inside this folder** (at least index.html, 404.html, .nojekyll, styles.css, data.js, manifest.json, sw.js, and the js, icons, vendor, book, manuals and welcome folders). Click **Commit changes**.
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

[CONTRIBUTING.md](CONTRIBUTING.md#release-a-version) has the steps of a release. Phones notice a new version only when `VERSION` in `sw.js` changes. They then show "New version available · Tap to update" and switch only when tapped, never during a workout.

## The Book

The full book ships inside the app, in the `book/` folder:

- `book/FMF-Program.pdf`: opens from **Read the Book (PDF)** on the home screen and the More tab.
- `book/FMF-Program.epub`: downloads from **Download for Kindle or Apple Books (EPUB)**. The **How to open it on Kindle** button walks people through Send to Kindle (Kindle app, email, or computer) and Apple Books.

The book isn't part of the first download, so installing the app stays fast. Each file is saved on the phone the first time it's opened, and then it works offline. It lives in its own cache, so app updates don't download the book again.

The app link is public, so anyone with the link can download the book.

**After a book change:** `bash _build/dist.sh` copies the new PDF and EPUB into `pwa/book/`. To make phones fetch the new book, raise `BOOK` in `sw.js` (for example `fmf-book-v1` → `fmf-book-v2`) as well as `VERSION`.

## For Developers

```
npm ci             # once
npm start          # the app at http://localhost:8765/?app
npm run check      # layout, code rules, types and tests: must pass before a change goes in
```

There is no build step: the files in this repository are the files the phone runs.

| Read | For |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to make the usual changes (a rule, a screen, a setting, an exercise, a workout), and how to release |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the app is put together, and why |
| [docs/CODEBASE-MAP.md](docs/CODEBASE-MAP.md) | What is where, how the main things work, and where to be careful |
| `npm run docs` | The code reference: every module, function and type, from the comments in the code |
| [DESIGN.md](DESIGN.md) | Size tiers, colours, type, screen sizes, and the no-inline-styles rule |
| [tests/README.md](tests/README.md) | What the tests cover, and how to run them |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each version |
| [PHONE-TEST-PLAN.md](PHONE-TEST-PLAN.md) | The step-by-step phone check for each release, including airplane mode |

## What's Inside

| Path | What it is |
|---|---|
| `index.html` | The page: launch animation, tab bar, timer bars, update banner |
| `styles.css` | Look and layout, see [DESIGN.md](DESIGN.md) |
| `js/` | The app, one folder per layer: `app`, `screens`, `timers`, `ui`, `device`, `training`, `storage`, `program`, `store`, `lib` |
| `data.js` | The whole program, made from the book by `_build/export_pwa.py`. Never edit it by hand: change the program in `js/program/` |
| `sw.js` | The service worker: saves the app's files on the phone for offline use |
| `welcome/` | The welcome page for new visitors, with its own CSS, scripts, fonts and pictures |
| `book/`, `manuals/` | The book (PDF and EPUB) and the eight gym manuals (PDF) |
| `manifest.json`, `icons/` | Home-screen name, colors, and icons |
| `vendor/qrcode.js` | The QR code maker (MIT) |
| `tests/`, `tools/`, `docs/`, `plans/` | Not part of the app: phones never load them |

## Rebuilding After a Book Change

From the book folder: `bash _build/build.sh`, `bash _build/dist.sh` (it runs the app export too), then bump `VERSION` in `sw.js` and upload the `pwa` folder's changed files.

## Data and Privacy

Nothing leaves the phone. Users back up with **More → Settings & Backup → Export backup**, which saves a `.json` file they can import on a new phone. Clearing the browser's site data for the app deletes their history, so encourage a backup now and then.
