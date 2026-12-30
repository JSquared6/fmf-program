import { today } from '../lib/dates.js';
import { own } from '../lib/objects.js';
import { DB } from './database.js';
import { Store, loadAll } from './load.js';
import { splitState } from './months.js';
import { askPersist, hasOwnWork, persistAsked } from './persist.js';
import { stamp } from './stamps.js';
import { state } from '../store/state.js';

let saveT;

// False until start() (js/main.js) has read the saved data. Until then S is only the blank starting state, and saving it
// would write an empty log over the real one: a file that failed to load, or the app closed while still opening (v1.14.1).
let dataRead = false;

export function allowSaving() {
  dataRead = true;
}

// Writes are batched for 150 ms, and flushed at once when the app is hidden or closed, so nothing typed is lost.
export function save() {
  clearTimeout(saveT);
  saveT = setTimeout(flush, 150);
}

export function flush() {
  if (!dataRead) return Promise.resolve(false);
  clearTimeout(saveT);
  saveT = null;
  const t = (state._saved = Date.now());
  if (!persistAsked && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) {
    try {
      if (hasOwnWork()) askPersist();
    } catch (e) {}
  }
  stamp(state, t);
  const { meta, chunks } = splitState(state),
    puts = [],
    drops = [];
  for (const m of meta.months) {
    const j = JSON.stringify(chunks[m]);
    Store.size.set(m, j.length);
    if (Store.last.get(m) !== j) {
      Store.last.set(m, j);
      puts.push([m, chunks[m], j.slice(0, -1) + ',"_saved":' + t + '}']);
    }
  }
  for (const k of [...Store.last.keys()])
    if (!own(chunks, k)) {
      drops.push(k);
      Store.last.delete(k);
      Store.size.delete(k);
    }
  const mj = JSON.stringify(meta);
  Store.size.set('meta', mj.length);
  puts.push(['meta', meta, mj]);
  // the spare copy in localStorage: `meta` plus this month and last month (everything when there's no IndexedDB)
  const d = new Date(),
    cur = 'm-' + today().slice(0, 7);
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  const prev = `m-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const mirror = new Set(DB.db ? ['meta', cur, prev] : puts.map(p => p[0])),
    lsDrops = [];
  if (DB.db)
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^fmf-m-/.test(k) && !mirror.has(k.slice(4))) lsDrops.push(k.slice(4));
      }
    } catch (e) {}
  const p = DB.write(puts, mirror, drops, lsDrops);
  p.then(ok => {
    if (!ok) {
      for (const [k] of puts) Store.last.delete(k);
      return;
    } // not stored: write those months again next time
    if (DB.bc)
      try {
        DB.bc.postMessage('saved');
      } catch (e) {}
  });
  return p;
}

// First launch on v1.7.0: write the new layout, read every key back, and only then delete the old single copy (`state`).
export async function moveToChunks() {
  Store.last.clear();
  if (!(await flush())) return false;
  const back = await loadAll();
  if (!back || back.missing.length || !(back.meta._saved >= state._saved - 60e3)) return false;
  for (const [k, c] of back.raw) {
    const { _saved, ...rest } = c;
    if (Store.last.has(k) && JSON.stringify(rest) !== Store.last.get(k)) return false;
  }
  DB.drop('state');
  return true;
}

addEventListener('pagehide', flush);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
});
