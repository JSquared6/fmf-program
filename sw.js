/* Service worker: pre-caches every file so the app runs with no signal after the first open.
   Bump VERSION whenever any file changes, so phones pick up the new copy. */
const VERSION = 'fmf-v1.32.0';
const BOOK = 'fmf-book-v3'; // the PDF and EPUB live in their own cache, so app updates don't download the book again
// The welcome page (welcome/) is not in ASSETS: only new visitors in a browser see it, before any of this is installed.
const MANUALS = 'fmf-manuals-v2'; // the gym manual PDFs, the same way: js/manuals.js saves them. Raise it here and there when any of them changes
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

self.addEventListener('install', e => {
  // A new version downloads in the background and waits. The app shows "New version available" and switches only when the user taps.
  // cache: 'reload' skips the browser's HTTP cache, so a new version never gets stuck with an old file.
  e.waitUntil(
    caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  // Only this app's old caches (fmf-…) are removed: other apps on jsquared6.github.io keep theirs.
  e.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(k => k.startsWith('fmf-') && k !== VERSION && k !== BOOK && k !== MANUALS)
            .map(k => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Look only in this app's own caches, never in another app's on the same site.
const fromCache = req =>
  caches
    .open(VERSION)
    .then(c => c.match(req, { ignoreSearch: true }))
    .then(hit => hit || caches.open(BOOK).then(c => c.match(req, { ignoreSearch: true })))
    .then(hit => hit || caches.open(MANUALS).then(c => c.match(req, { ignoreSearch: true })));
// Offline and the book was never opened: a short page that says so, instead of the browser's network error.
const BOOK_OFFLINE =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="../icons/icon-192-v2.png">' +
  "<title>FMF Program: the book is not saved yet</title><h1>The book isn't on this phone yet</h1>" +
  '<p>It saves to your phone the first time you open it with a signal. Open it once while connected, and it works offline after that.</p>' +
  '<p><a href="../">Back to the app</a></p></html>';
const MANUAL_OFFLINE = BOOK_OFFLINE.replace(
  'the book is not saved yet',
  'this manual is not saved yet',
)
  .replace("The book isn't on this phone yet", "This manual isn't on this phone yet")
  .replace(
    'you open it with a signal. Open it once',
    'you download it with a signal. Download it once',
  );
// Offline page requests, and online ones the host answers with 404. The app's own address gets the app shell. Any other address inside the app
// (an old link, a typo) is sent to the app's address: index.html loads its files by relative paths, so it only works there.
function offlinePage(req, isBook, isManual) {
  if (isBook || isManual)
    return new Response(isManual ? MANUAL_OFFLINE : BOOK_OFFLINE, {
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  const home = new URL(self.registration.scope),
    path = new URL(req.url).pathname;
  if (path !== home.pathname && path !== home.pathname + 'index.html')
    return Response.redirect(home.href, 302);
  return caches
    .open(VERSION)
    .then(c => c.match('index.html'))
    .then(r => r || Response.error());
}
// Cache first. Pages fall back to the app shell, so a deep link still opens offline.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isBook = new URL(req.url).pathname.includes('/book/'),
    isManual = new URL(req.url).pathname.includes('/manuals/');
  e.respondWith(
    fromCache(req).then(
      hit =>
        hit ||
        fetch(req)
          .then(res => {
            // an address inside the app that doesn't exist (an old link, a typo): open the app, not the host's 404 page
            if (res.status === 404 && req.mode === 'navigate' && !isBook && !isManual)
              return offlinePage(req, false);
            // only whole files are saved (a 206 partial response can't be cached). js/manuals.js saves the manuals itself
            if (res.status === 200 && !isManual) {
              const copy = res.clone();
              caches
                .open(isBook ? BOOK : VERSION)
                .then(c => c.put(req, copy))
                .catch(() => {});
            }
            return res;
          })
          .catch(() =>
            req.mode === 'navigate' ? offlinePage(req, isBook, isManual) : Response.error(),
          ),
    ),
  );
});
