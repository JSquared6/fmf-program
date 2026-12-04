/* Service worker: pre-caches every file so the app runs with no signal after the first open.
   Bump VERSION whenever any file changes, so phones pick up the new copy. */
const VERSION = 'fmf-v1.5.3';
const BOOK = 'fmf-book-v1';   // the PDF and EPUB live in their own cache, so app updates don't download the book again
const ASSETS = [
  './', 'index.html', 'styles.css', 'data.js',
  'js/core.js', 'js/model.js', 'js/calc.js', 'js/timer.js', 'js/clock.js', 'js/progress.js', 'js/train.js', 'js/session.js', 'js/fuel.js', 'js/results.js', 'js/combine.js', 'js/library.js', 'js/routines.js', 'js/settings.js', 'js/release.js', 'js/main.js', 'manifest.json', 'vendor/qrcode.js',
  'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-600-normal.woff2', 'fonts/inter-latin-700-normal.woff2',
  'fonts/oswald-latin-500-normal.woff2', 'fonts/oswald-latin-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  // A new version downloads in the background and waits. The app shows "New version available" and switches only when the user taps.
  // cache: 'reload' skips the browser's HTTP cache, so a new version never gets stuck with an old file.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== BOOK).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Cache first. Pages fall back to the app shell, so a deep link still opens offline.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isBook = new URL(req.url).pathname.includes('/book/');
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      // only whole files are saved (a 206 partial response can't be cached)
      if (res.status === 200) { const copy = res.clone(); caches.open(isBook ? BOOK : VERSION).then(c => c.put(req, copy)).catch(() => { }); }
      return res;
    }).catch(() => req.mode === 'navigate' && !isBook ? caches.match('index.html') : Response.error()))
  );
});
