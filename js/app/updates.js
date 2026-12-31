import { $ } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { MINUTE_MS, SECOND_MS } from '../lib/time.js';
import { workoutActive } from '../screens/shared/workout-active.js';
import { flush } from '../storage/save.js';

/* App updates. The service worker (sw.js) fetches a new version in the background, and then a banner offers it. The banner
   never shows during a workout: not while one is open, and not while the rest timer, the stopwatch or the Combine clock runs.
   A tap applies the update; ✕ leaves it for the next full restart of the app. */

const LOOK_AGAIN_MS = 2 * SECOND_MS; // to catch the moment a workout ends
const CHECK_EVERY_MS = 30 * MINUTE_MS;

/** @type {ServiceWorkerRegistration|null} */
let registration = null;
let isRequested = false;
let isWaiting = false;
let isPutOff = false;
let bannerTimer = null;

/** Shows or hides the update banner. The warning about saving goes first. */
export function updSync() {
  const banner = $('#updBanner');
  if (!banner) return;
  const saveWarning = $('#saveWarn');
  const isWarning = saveWarning && !saveWarning.hidden;
  banner.hidden = !isWaiting || isPutOff || workoutActive() || isWarning;
}

/** Notes that an update is ready, and keeps looking for a quiet moment to show the banner. */
function offerUpdate() {
  isWaiting = true;
  updSync();
  if (!bannerTimer) bannerTimer = setInterval(updSync, LOOK_AGAIN_MS);
}

/** Offers a version once it is fetched. On the very first visit nothing controls the page yet: that isn't an update. */
function watchForUpdate() {
  const { serviceWorker } = navigator;
  if (registration.waiting && serviceWorker.controller) offerUpdate();
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && serviceWorker.controller) offerUpdate();
    });
  });
}

/** Looks for a new version when the app comes back to the front, at most every 30 minutes. */
function checkWhenBack() {
  let lastCheck = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - lastCheck <= CHECK_EVERY_MS) return;
    lastCheck = Date.now();
    registration.update().catch(() => {});
  });
}

/** Starts the service worker, which makes the app work without a signal. */
export async function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;
  try {
    registration = await navigator.serviceWorker.register('sw.js');
  } catch {
    return; // private mode, or no space: the app works while there's a signal
  }
  if (!registration) return; // service workers are switched off in this browser
  watchForUpdate();
  checkWhenBack();
  // the first install fires this too, so it reloads only when the user asked for the update
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!isRequested) return;
    isRequested = false;
    flush();
    location.reload();
  });
}

$('#updGo').addEventListener('click', () => {
  if (workoutActive()) {
    updSync(); // a workout started since the banner appeared: it waits for its end
    return;
  }
  flush();
  isRequested = true;
  if (registration?.waiting) registration.waiting.postMessage('SKIP_WAITING');
  else location.reload();
});

$('#updX').addEventListener('click', () => {
  isPutOff = true;
  updSync();
  toast('The update installs the next time the app is fully closed and reopened.');
});
