import { addDays, today } from '../lib/dates.js';
import { own } from '../lib/objects.js';
import { MINUTE_MS } from '../lib/time.js';
import { state } from '../store/state.js';
import { DB } from './database.js';
import { Store, chunkJson, loadAll } from './load.js';
import { monthOf, splitState } from './months.js';
import { askPersist, hasOwnWork, persistAsked } from './persist.js';
import { stamp } from './stamps.js';

const SAVE_DELAY_MS = 150; // taps and typing close together become one write
const FIRST_OF_MONTH = '-01';

let saveTimer = null;

/**
 * False until start() (js/app/start.js) has read the saved data. Until then `state` is only the blank starting state, and
 * saving it would write an empty log over the real one: a file that failed to load, or the app closed while still opening.
 */
let dataRead = false;

/** Called once by start(), after the saved data is in `state`. */
export function allowSaving() {
  dataRead = true;
}

/** Saves soon. Call it after every change to `state`. The app also saves at once when it's hidden or closed. */
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, SAVE_DELAY_MS);
}

/** Asks the browser to keep the data, once the user has tapped something and there is work of their own to keep. */
function askPersistWhenUseful() {
  const waitingForTap = navigator.userActivation && !navigator.userActivation.hasBeenActive;
  if (!persistAsked && !waitingForTap && hasOwnWork()) askPersist();
}

/** What changed since the last save: months to write and months that are now empty. Also remembers it in Store. */
function changedMonths(chunks, months, savedAt) {
  /** @type {[string, object, string][]} */
  const puts = [];
  for (const month of months) {
    const json = JSON.stringify(chunks[month]);
    Store.size.set(month, json.length);
    if (Store.last.get(month) === json) continue;
    Store.last.set(month, json);
    puts.push([month, chunks[month], `${json.slice(0, -1)},"_saved":${savedAt}}`]);
  }
  const drops = [...Store.last.keys()].filter(month => !own(chunks, month));
  for (const month of drops) {
    Store.last.delete(month);
    Store.size.delete(month);
  }
  return { puts, drops };
}

/** The keys with a spare copy in localStorage: `meta`, this month and last month. */
function spareKeys() {
  const thisMonth = monthOf(today());
  const firstDay = thisMonth.slice('m-'.length) + FIRST_OF_MONTH;
  return new Set(['meta', thisMonth, monthOf(addDays(firstDay, -1))]);
}

/** Months in localStorage that no longer belong in the spare copy. */
function oldSpareMonths(spare) {
  const months = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const month = key.replace(/^fmf-/, '');
      if (/^fmf-m-/.test(key) && !spare.has(month)) months.push(month);
    }
  } catch (error) {
    // localStorage is blocked: there is no spare copy to tidy
  }
  return months;
}

/**
 * Saves now. Does nothing until the saved data has been read (see dataRead).
 * @returns {Promise<boolean>} true once the whole save is stored
 */
export async function flush() {
  if (!dataRead) return false;
  clearTimeout(saveTimer);
  const savedAt = Date.now();
  state._saved = savedAt;
  askPersistWhenUseful();
  stamp(state, savedAt);

  const { meta, chunks } = splitState(state);
  const { puts, drops } = changedMonths(chunks, meta.months, savedAt);
  const metaJson = JSON.stringify(meta);
  Store.size.set('meta', metaJson.length);
  puts.push(['meta', meta, metaJson]);
  const spare = DB.db ? spareKeys() : new Set(puts.map(([key]) => key));

  const stored = await DB.write(puts, spare, drops, DB.db ? oldSpareMonths(spare) : []);
  if (stored) DB.bc?.postMessage('saved');
  else for (const [key] of puts) Store.last.delete(key); // write those months again next time
  return stored;
}

/**
 * First launch on v1.7.0 or later: writes the new layout, reads every entry back, and only then deletes the old single copy
 * (`state`).
 * @returns {Promise<boolean>} true when the move is complete; otherwise the old copy is still there
 */
export async function moveToChunks() {
  Store.last.clear();
  if (!(await flush())) return false;
  const stored = await loadAll();
  if (!stored || stored.missing.length || !(stored.meta._saved >= state._saved - MINUTE_MS))
    return false;
  for (const [month, chunk] of stored.raw)
    if (Store.last.has(month) && chunkJson(chunk) !== Store.last.get(month)) return false;
  DB.drop('state');
  return true;
}

addEventListener('pagehide', flush);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
});
