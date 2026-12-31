/* The service worker: saves the app's files on the phone, so it opens and works with no signal after the first visit.
   Raise VERSION together with APP_VERSION (js/config.js) whenever any file changes, or phones keep the old copy.
   The welcome page (welcome/) is not in ASSETS: only new visitors in a browser see it, before any of this is installed. */
const VERSION = 'fmf-v1.33.1';
/* The book and the gym manuals have caches of their own, so an update of the app doesn't download them again. Raise the number
   when one of the files changes. js/screens/more/manuals.js saves the manuals, and has the same name in MANUAL_CACHE. */
const BOOK = 'fmf-book-v3';
const MANUALS = 'fmf-manuals-v2';
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'data.js',
  'js/gate.js',
  // app modules (npm run lists)
  'js/app.js',
  'js/app/crash-card.js',
  'js/app/other-tabs.js',
  'js/app/save-warning.js',
  'js/app/screens.js',
  'js/app/splash.js',
  'js/app/start.js',
  'js/app/updates.js',
  'js/app/visitor.js',
  'js/config.js',
  'js/device/platform.js',
  'js/device/sound.js',
  'js/device/wake-lock.js',
  'js/lib/charts.js',
  'js/lib/dates.js',
  'js/lib/dom.js',
  'js/lib/feedback.js',
  'js/lib/inline-text.js',
  'js/lib/numbers.js',
  'js/lib/objects.js',
  'js/lib/small-charts.js',
  'js/lib/time.js',
  'js/lib/words.js',
  'js/program/blocks.js',
  'js/program/book.js',
  'js/program/combine.js',
  'js/program/deadlift.js',
  'js/program/edit-program.js',
  'js/program/figures/arms.js',
  'js/program/figures/draw-body.js',
  'js/program/figures/draw-gear.js',
  'js/program/figures/figure.js',
  'js/program/figures/floor-mobility.js',
  'js/program/figures/hinges.js',
  'js/program/figures/jumps.js',
  'js/program/figures/kettlebell-and-sandbag.js',
  'js/program/figures/olympic-lifts.js',
  'js/program/figures/poses.js',
  'js/program/figures/presses.js',
  'js/program/figures/pull-ups-and-rows.js',
  'js/program/figures/running.js',
  'js/program/figures/squats.js',
  'js/program/figures/standing-mobility.js',
  'js/program/figures/trunk.js',
  'js/program/flows/deep.js',
  'js/program/flows/flow-list.js',
  'js/program/flows/flow-texts.js',
  'js/program/flows/hip.js',
  'js/program/flows/load-flows.js',
  'js/program/flows/rotation.js',
  'js/program/flows/run.js',
  'js/program/flows/upper.js',
  'js/program/hypertrophy/before-v1.27-friday.js',
  'js/program/hypertrophy/before-v1.27-monday.js',
  'js/program/hypertrophy/before-v1.27-thursday.js',
  'js/program/hypertrophy/before-v1.27-tuesday.js',
  'js/program/hypertrophy/before-v1.27.js',
  'js/program/hypertrophy/friday.js',
  'js/program/hypertrophy/monday.js',
  'js/program/hypertrophy/thursday.js',
  'js/program/hypertrophy/tuesday.js',
  'js/program/hypertrophy/weeks.js',
  'js/program/movement-pages.js',
  'js/program/on-ramp-test.js',
  'js/program/prepare.js',
  'js/program/sessions.js',
  'js/program/standards.js',
  'js/program/timer-config.js',
  'js/screens/combine/combine-clock.js',
  'js/screens/combine/combine-html.js',
  'js/screens/combine/combine.js',
  'js/screens/more/book.js',
  'js/screens/more/exercise-guide.js',
  'js/screens/more/library-timers.js',
  'js/screens/more/manuals.js',
  'js/screens/more/more.js',
  'js/screens/more/reference.js',
  'js/screens/more/release-notes-older.js',
  'js/screens/more/release-notes.js',
  'js/screens/more/share.js',
  'js/screens/more/whats-new.js',
  'js/screens/more/workout-library.js',
  'js/screens/my-workouts/draft.js',
  'js/screens/my-workouts/editor.js',
  'js/screens/my-workouts/exercise-picker.js',
  'js/screens/my-workouts/my-workouts.js',
  'js/screens/my-workouts/run.js',
  'js/screens/progress/body.js',
  'js/screens/progress/cardio-sheets.js',
  'js/screens/progress/change-arrow.js',
  'js/screens/progress/chart-screen.js',
  'js/screens/progress/chart-summary.js',
  'js/screens/progress/edit-dashboard.js',
  'js/screens/progress/height.js',
  'js/screens/progress/insight-list.js',
  'js/screens/progress/insights.js',
  'js/screens/progress/lift-sheet.js',
  'js/screens/progress/progress-lists.js',
  'js/screens/progress/progress.js',
  'js/screens/progress/rows.js',
  'js/screens/progress/strength-bars.js',
  'js/screens/progress/test-sheets.js',
  'js/screens/progress/tiles.js',
  'js/screens/progress/weigh-in-sheet.js',
  'js/screens/quick-log.js',
  'js/screens/session/ask-numbers.js',
  'js/screens/session/block-names.js',
  'js/screens/session/block-states.js',
  'js/screens/session/block.js',
  'js/screens/session/check-set.js',
  'js/screens/session/exercise-item.js',
  'js/screens/session/feeling.js',
  'js/screens/session/finish-summary.js',
  'js/screens/session/finish.js',
  'js/screens/session/first-record.js',
  'js/screens/session/hold-timer.js',
  'js/screens/session/main-button.js',
  'js/screens/session/next-set.js',
  'js/screens/session/number-sheet.js',
  'js/screens/session/progress-strip.js',
  'js/screens/session/redraw.js',
  'js/screens/session/save-numbers.js',
  'js/screens/session/session-clicks.js',
  'js/screens/session/session-context.js',
  'js/screens/session/session-menu.js',
  'js/screens/session/session.js',
  'js/screens/session/set-cells.js',
  'js/screens/session/set-rows.js',
  'js/screens/session/test-boxes.js',
  'js/screens/session/test-values.js',
  'js/screens/session/typed-sets.js',
  'js/screens/settings/backup.js',
  'js/screens/settings/import.js',
  'js/screens/settings/profile.js',
  'js/screens/settings/reset-app-files.js',
  'js/screens/settings/sample-data.js',
  'js/screens/settings/settings-html.js',
  'js/screens/settings/settings.js',
  'js/screens/shared/backup-reminder.js',
  'js/screens/shared/choice-buttons.js',
  'js/screens/shared/exercise-progress.js',
  'js/screens/shared/give-file.js',
  'js/screens/shared/how-to.js',
  'js/screens/shared/install.js',
  'js/screens/shared/links.js',
  'js/screens/shared/record-banner.js',
  'js/screens/shared/theme.js',
  'js/screens/shared/workout-active.js',
  'js/screens/train/program-map.js',
  'js/screens/train/reminder.js',
  'js/screens/train/train.js',
  'js/screens/train/week-notes.js',
  'js/screens/welcome/guide-pages.js',
  'js/screens/welcome/guide.js',
  'js/screens/welcome/tour-steps.js',
  'js/screens/welcome/tour.js',
  'js/screens/welcome/welcome.js',
  'js/storage/checks.js',
  'js/storage/clean-fuel.js',
  'js/storage/clean-parts.js',
  'js/storage/clean-records.js',
  'js/storage/clean-settings.js',
  'js/storage/clean-timers.js',
  'js/storage/database.js',
  'js/storage/hydrate.js',
  'js/storage/load.js',
  'js/storage/merge.js',
  'js/storage/migrations.js',
  'js/storage/months.js',
  'js/storage/persist.js',
  'js/storage/records.js',
  'js/storage/save-status.js',
  'js/storage/save.js',
  'js/storage/stamps.js',
  'js/store/cycle-tab.js',
  'js/store/defaults.js',
  'js/store/sets.js',
  'js/store/state.js',
  'js/store/units.js',
  'js/timers/clock-face.js',
  'js/timers/clock-sheet-html.js',
  'js/timers/clock-time.js',
  'js/timers/clock.js',
  'js/timers/rest-timer.js',
  'js/timers/timer-sheet.js',
  'js/training/block-tests.js',
  'js/training/body.js',
  'js/training/calories.js',
  'js/training/effort.js',
  'js/training/exercises.js',
  'js/training/insights.js',
  'js/training/lighter-block.js',
  'js/training/loads.js',
  'js/training/logging-kinds.js',
  'js/training/progress-data.js',
  'js/training/ranges.js',
  'js/training/readiness.js',
  'js/training/records.js',
  'js/training/results.js',
  'js/training/routines.js',
  'js/training/standards.js',
  'js/training/timer-text.js',
  'js/training/workout-state.js',
  'js/ui/markdown.js',
  'js/ui/nav-trail.js',
  'js/ui/number-entry.js',
  'js/ui/router.js',
  'js/ui/sheet.js',
  'js/ui/top-bar.js',
  // end of app modules
  'manifest.json',
  'vendor/qrcode.js',
  'icons/icon-192-v2.png',
  'icons/icon-512-v2.png',
  'icons/maskable-512-v2.png',
  'icons/apple-touch-icon-v2.png',
  '404.html',
];

const OWN_CACHES = [VERSION, BOOK, MANUALS];

/* ---------- Installing and updating ---------- */

/** Downloads every file. `reload` skips the browser's own cache, so a new version never gets stuck with an old file. */
async function saveAssets() {
  const cache = await caches.open(VERSION);
  await cache.addAll(ASSETS.map(address => new Request(address, { cache: 'reload' })));
}

/** Removes the caches of older versions. Other apps on the same site keep theirs: only names with "fmf-" are this app's. */
async function removeOldCaches() {
  const names = await caches.keys();
  const old = names.filter(name => name.startsWith('fmf-') && !OWN_CACHES.includes(name));
  await Promise.all(old.map(name => caches.delete(name)));
  await self.clients.claim();
}

// A new version downloads in the background and then waits. The app shows "New version available" (js/app/updates.js) and sends
// SKIP_WAITING when the user taps it.
self.addEventListener('install', event => event.waitUntil(saveAssets()));
self.addEventListener('activate', event => event.waitUntil(removeOldCaches()));
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------- Pages for when there is no signal ---------- */

/** A short page that says why a file isn't there, instead of the browser's network error. */
const notSavedPage = (what, how) =>
  new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="../icons/icon-192-v2.png">' +
      `<title>FMF Program: ${what} is not saved yet</title><h1>${what[0].toUpperCase()}${what.slice(1)} isn't on this phone yet</h1>` +
      `<p>It saves to your phone the first time you ${how} it with a signal. ${how[0].toUpperCase()}${how.slice(1)} it once while connected, and it works offline after that.</p>` +
      '<p><a href="../">Back to the app</a></p></html>',
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  );

/**
 * Stands in for a page that can't be had: offline, or not on the server. The app's own address gets the app. Any other address
 * inside it (an old link, a typo) is sent to the app's address, because index.html finds its files from there only.
 */
async function appPage(request) {
  const home = new URL(self.registration.scope);
  const { pathname } = new URL(request.url);
  const isHome = pathname === home.pathname || pathname === `${home.pathname}index.html`;
  if (!isHome) return Response.redirect(home.href);
  const cache = await caches.open(VERSION);
  return (await cache.match('index.html')) || Response.error();
}

/* ---------- Answering requests: the saved copy first, then the network ---------- */

/** True for a file of the book. */
const isBook = request => new URL(request.url).pathname.includes('/book/');

/** True for a gym manual. */
const isManual = request => new URL(request.url).pathname.includes('/manuals/');

/** True when a page is opened, not a file inside one. */
const isPage = request => request.mode === 'navigate';

/** Looks only in this app's caches, never in another app's on the same site. */
async function findSaved(request) {
  for (const name of OWN_CACHES) {
    const cache = await caches.open(name);
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
  }
  return undefined;
}

/** Keeps a copy, without holding up the answer. A full phone is no reason to fail. */
function saveCopy(request, response) {
  const copy = response.clone();
  caches
    .open(isBook(request) ? BOOK : VERSION)
    .then(cache => cache.put(request, copy))
    .catch(() => {});
}

/** What to show without a connection when nothing is saved. */
function offlineAnswer(request) {
  if (!isPage(request)) return Response.error();
  if (isManual(request)) return notSavedPage('this manual', 'download');
  return isBook(request) ? notSavedPage('the book', 'open') : appPage(request);
}

const HTTP_OK = 200; // a whole file: part of one (206) can't be saved
const HTTP_NOT_FOUND = 404;

/** Answers from the saved files first, then from the network. */
async function answer(request) {
  const saved = await findSaved(request);
  if (saved) return saved;
  let response;
  try {
    response = await fetch(request);
  } catch {
    return offlineAnswer(request);
  }
  const isMissing = response.status === HTTP_NOT_FOUND && isPage(request);
  if (isMissing && !isBook(request) && !isManual(request)) return appPage(request);
  if (response.status === HTTP_OK && !isManual(request)) saveCopy(request, response);
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const isOurs = new URL(request.url).origin === location.origin;
  if (request.method === 'GET' && isOurs) event.respondWith(answer(request));
});
