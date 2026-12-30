/* ---------- platform ---------- */
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Android home-screen app: a new-window link opens in a light in-app viewer that shows the PDF but ignores the
// links inside it (the book's contents page). Chrome itself follows them, so the book is handed to Chrome; where
// Chrome isn't installed, Android opens the plain address instead. Everywhere else the link opens as it is.
export const androidApp = () =>
  /Android/i.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches;

export const inChrome = url => {
  const u = new URL(url, location.href);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
};

export let iosApp = () =>
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) &&
  isStandalone(); // a variable, so tests can set it
