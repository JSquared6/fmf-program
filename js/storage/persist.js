import { setLists } from '../store/sets.js';
import { state } from '../store/state.js';

/**
 * True once the browser was asked, in this launch, to keep the app's data even when the phone runs low on space. Browsers
 * grant it more readily after real use, so it's asked after the first save that holds the user's own work, and after an
 * import; never at launch with nothing done.
 */
export let persistAsked = false;

const UNKNOWN = 'Unknown on this browser';
const MEGABYTE = 2 ** 20;
const GIGABYTE = 2 ** 30;

/** How many things the user has entered, so a busy month asks for a backup sooner than every 30 days. */
export function entryCount() {
  const lists = ['tests', 'fuel', 'cardio', 'body', 'extra', 'combine'];
  let count = lists.reduce((sum, list) => sum + state[list].length, 0);
  for (const log of Object.values(state.logs))
    for (const [, sets] of setLists(log)) count += sets.length;
  return count;
}

/** True once there is anything worth a backup reminder. */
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

/** True when the user did something themselves (not the sample data). */
export const hasOwnWork = () =>
  !state.settings.sample && (Object.keys(state.done).length > 0 || entryCount() > 0);

/** Asks the browser to keep the data, at most once per launch. */
export async function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted()))
      await navigator.storage.persist();
  } catch (error) {
    // a browser that can't promise it still saves as usual
  }
}

/** Asks once more, after an import brought in data worth keeping. */
export function askPersistAgain() {
  persistAsked = false;
  askPersist();
}

/** "2.0 GB, 51.3 MB used by the app and the book", or null when the browser doesn't say. @param {StorageEstimate} estimate */
function spaceText({ quota, usage }) {
  if (!isFinite(quota) || quota <= 0) return null;
  const room =
    quota > GIGABYTE
      ? (quota / GIGABYTE).toFixed(1) + ' GB'
      : (quota / MEGABYTE).toFixed(0) + ' MB';
  const used = isFinite(usage)
    ? `, ${(usage / MEGABYTE).toFixed(1)} MB used by the app and the book`
    : '';
  return room + used;
}

/** Two lines for the Backup screen: whether the browser keeps the data, and how much room there is. */
export async function storageStatus() {
  const status = { persisted: UNKNOWN, use: UNKNOWN };
  const storage = navigator.storage;
  if (!storage) return status;
  try {
    if (storage.persisted)
      status.persisted = (await storage.persisted())
        ? "Yes. The browser won't clear it to make room."
        : 'Not yet. Keep backing up.';
    if (storage.estimate) status.use = spaceText(await storage.estimate()) || UNKNOWN;
  } catch (error) {
    // keep "Unknown": this is only information
  }
  return status;
}
