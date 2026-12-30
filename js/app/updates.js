import { $ } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { workoutActive } from '../screens/shared/workout-active.js';
import { flush } from '../storage/save.js';

/* ---------- updates: a new version waits, and never interrupts a workout ---------- */
// The banner only shows between workouts: not while a session or custom workout is open, and not while the rest timer,
// stopwatch or Combine clock is running. Tapping it applies the update; ✕ leaves it for the next full restart of the app.
let swReg = null,
  updateRequested = false,
  updPending = false,
  updLater = false,
  updTick = null;

export function updSync() {
  const b = $('#updBanner');
  if (!b) return;
  const warn = $('#saveWarn');
  b.hidden = !(updPending && !updLater && !workoutActive() && !(warn && !warn.hidden));
}

function showUpdate() {
  updPending = true;
  updSync();
  if (!updTick) updTick = setInterval(updSync, 2000); // picks the moment a workout ends
}

export async function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;
  try {
    swReg = await navigator.serviceWorker.register('sw.js');
    const watch = w =>
      w &&
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
      });
    if (swReg.waiting && navigator.serviceWorker.controller) showUpdate();
    swReg.addEventListener('updatefound', () => watch(swReg.installing));
    // look for a new version when the app comes back to the front, at most every 30 minutes
    let lastCheck = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && Date.now() - lastCheck > 30 * 60e3) {
        lastCheck = Date.now();
        swReg.update().catch(() => {});
      }
    });
    // The first install also fires controllerchange. Only reload when the user asked for the update.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!updateRequested) return;
      updateRequested = false;
      flush();
      location.reload();
    });
  } catch (e) {}
}

$('#updGo').addEventListener('click', () => {
  if (workoutActive()) {
    updSync();
    return;
  } // a workout started since the banner appeared: wait for it to end
  flush();
  updateRequested = true;
  if (swReg && swReg.waiting) swReg.waiting.postMessage('SKIP_WAITING');
  else location.reload();
});

$('#updX').addEventListener('click', () => {
  updLater = true;
  updSync();
  toast('The update installs the next time the app is fully closed and reopened.');
});
