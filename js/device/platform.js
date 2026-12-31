/* What kind of phone or browser the app runs on. */

/** True when the app runs in its own window, as the browser reports it. */
const isInstalledDisplay = () => matchMedia('(display-mode: standalone)').matches;

/** True when the app was opened from the home screen, not in a browser tab. */
export const isStandalone = () => isInstalledDisplay() || navigator.standalone === true;

/** True on iPhone and iPad. A newer iPad says it is a Mac, but a Mac has no touch screen. */
export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** True for the installed app on Android. */
export const androidApp = () => /Android/i.test(navigator.userAgent) && isInstalledDisplay();

/**
 * An address that opens in Chrome itself. The installed Android app opens links in a light viewer, which shows the book's PDF
 * but ignores the links inside it. Where Chrome isn't installed, Android opens the plain address instead.
 */
export function inChrome(address) {
  const { host, pathname, search, protocol, href } = new URL(address, location.href);
  const scheme = protocol.slice(0, -1); // without its colon
  return `intent://${host}${pathname}${search}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

/** True for the installed app on iPhone and iPad. A variable, so tests can set it. */
// eslint-disable-next-line prefer-const -- the tests replace it
export let iosApp = () =>
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) &&
  isStandalone();
