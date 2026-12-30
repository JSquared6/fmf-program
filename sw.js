/* Service worker: pre-caches every file so the app runs with no signal after the first open.
   Bump VERSION whenever any file changes, so phones pick up the new copy. */
const VERSION = 'fmf-v1.31.0';
const BOOK = 'fmf-book-v3'; // the PDF and EPUB live in their own cache, so app updates don't download the book again
// The welcome page (welcome/) is not in ASSETS: only new visitors in a browser see it, before any of this is installed.
const MANUALS = 'fmf-manuals-v2'; // the gym manual PDFs, the same way: js/manuals.js saves them. Raise it here and there when any of them changes
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'data.js',
  'js/gate.js',
  'js/core.js',
  'js/soundEffects.js',
  'js/model.js',
  'js/flows.js',
  'js/figures.js',
  'js/program.js',
  'js/hypertrophy.js',
  'js/calc.js',
  'js/timer.js',
  'js/clock.js',
  'js/progress.js',
  'js/charts.js',
  'js/dash.js',
  'js/insights.js',
  'js/train.js',
  'js/ready.js',
  'js/session.js',
  'js/calories.js',
  'js/body.js',
  'js/results.js',
  'js/combine.js',
  'js/library.js',
  'js/manuals.js',
  'js/routines.js',
  'js/settings.js',
  'js/whatsnew.js',
  'js/release.js',
  'js/onboard.js',
  'js/tour.js',
  'js/quicklog.js',
  'js/main.js',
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
