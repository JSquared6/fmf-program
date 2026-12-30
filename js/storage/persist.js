import { state } from '../store/state.js';

// Ask the browser to keep this app's data even when the phone runs low on space (otherwise iOS and Android may clear
// a site's storage under pressure). Browsers grant it more readily, and Firefox only asks the user, after real use,
// so it's asked once per launch: after the first save that holds the user's own work (a set, a finished session,
// food, a test, a Combine score), and after an import. Never at launch with nothing done.
export let persistAsked = false;

// Everything the user has entered, counted, so a busy month asks for a backup sooner than every 30 days.
export function entryCount() {
  let n =
    state.tests.length +
    state.fuel.length +
    state.cardio.length +
    state.body.length +
    state.extra.length +
    state.combine.length;
  for (const o of Object.values(state.logs))
    for (const [k, a] of Object.entries(o))
      if (!k.startsWith('_') && Array.isArray(a)) n += a.length;
  return n;
}

/* ---------- backup reminder (once you have data, every 30 days) ---------- */
export function hasData() {
  return (
    Object.keys(state.done).length ||
    state.tests.length ||
    Object.keys(state.logs).length ||
    state.fuel.length ||
    state.body.length ||
    state.cardio.length
  );
}

export const hasOwnWork = () =>
  !state.settings.sample && (Object.keys(state.done).length > 0 || entryCount() > 0);

export async function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted()))
      await navigator.storage.persist();
  } catch (e) {}
}

export function askPersistAgain() {
  persistAsked = false;
  askPersist();
}

export async function storageStatus() {
  const out = { persisted: 'Unknown on this browser', use: 'Unknown on this browser' };
  try {
    if (navigator.storage && navigator.storage.persisted)
      out.persisted = (await navigator.storage.persisted())
        ? "Yes. The browser won't clear it to make room."
        : 'Not yet. Keep backing up.';
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      if (isFinite(e.quota) && e.quota > 0)
        out.use = `${e.quota > 2 ** 30 ? (e.quota / 2 ** 30).toFixed(1) + ' GB' : (e.quota / 1048576).toFixed(0) + ' MB'}${isFinite(e.usage) ? `, ${(e.usage / 1048576).toFixed(1)} MB used by the app and the book` : ''}`;
    }
  } catch (e) {}
  return out;
}
