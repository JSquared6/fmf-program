import { badKey, isObj } from '../lib/objects.js';
import { dayOfSession } from './records.js';

/* ======================= SAVED-DATA LAYOUT (v1.7.0) =======================
   One `meta` key (settings, profile, goals, tests, Combine scores, workouts, timers, and the list of months)
   plus one `m-YYYY-MM` chunk per month of dated records. A save writes `meta` and only the months that changed.
   The rest of the app only ever sees S, built exactly as before. */
export const MONTH_KEY = /^m-\d{4}-\d{2}$/;

const CHUNK_ARRAYS = ['fuel', 'body', 'extra', 'runs', 'cardio']; // dated records: by their date

const OLD_CHUNK_ARRAYS = ['food']; // read from a v1.7 month, so the 1.8 migration can turn them into Fuel days

const CHUNK_MAPS = ['done', 'logs', 'notes']; // by session: the first logged set's day, or the day it was done

const monthOf = d =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? 'm-' + d.slice(0, 7) : null;

export function splitState(s) {
  const meta = {},
    chunks = {},
    ch = m => chunks[m] || (chunks[m] = {});
  for (const k of Object.keys(s))
    if (
      !CHUNK_ARRAYS.includes(k) &&
      !OLD_CHUNK_ARRAYS.includes(k) &&
      !CHUNK_MAPS.includes(k) &&
      k !== 'tombs'
    )
      meta[k] = s[k];
  for (const k of CHUNK_ARRAYS) {
    meta[k] = [];
    for (const x of s[k] || []) {
      const m = monthOf(x && x.date);
      if (m) (ch(m)[k] || (ch(m)[k] = [])).push(x);
      else meta[k].push(x);
    }
  }
  for (const k of CHUNK_MAPS) {
    meta[k] = {};
    const src = s[k] || {};
    for (const id of Object.keys(src)) {
      if (badKey(id)) continue;
      const v = src[id],
        m = monthOf(
          k === 'done'
            ? v
            : k === 'logs'
              ? (v && v._date) || dayOfSession(s, id)
              : dayOfSession(s, id),
        );
      (m ? ch(m)[k] || (ch(m)[k] = {}) : meta[k])[id] = v;
    }
  }
  meta.tombs = [];
  for (const t of s.tombs || []) {
    const m = monthOf(t && t.d);
    if (m) (ch(m).tombs || (ch(m).tombs = [])).push(t);
    else meta.tombs.push(t);
  }
  meta.months = Object.keys(chunks).sort();
  return { meta, chunks };
}

// meta plus its chunks, back into one state (hydrate() checks it as always).
export function joinState(meta, chunks) {
  const d = {};
  for (const k of Object.keys(meta)) if (!badKey(k) && k !== 'months') d[k] = meta[k];
  for (const k of [...CHUNK_ARRAYS, ...OLD_CHUNK_ARRAYS, 'tombs'])
    d[k] = Array.isArray(meta[k]) ? [...meta[k]] : [];
  for (const k of CHUNK_MAPS) {
    d[k] = {};
    if (isObj(meta[k]))
      for (const id of Object.keys(meta[k])) if (!badKey(id)) d[k][id] = meta[k][id];
  }
  for (const c of chunks) {
    if (!isObj(c)) continue;
    for (const k of [...CHUNK_ARRAYS, ...OLD_CHUNK_ARRAYS, 'tombs'])
      if (Array.isArray(c[k])) d[k].push(...c[k]);
    for (const k of CHUNK_MAPS)
      if (isObj(c[k])) for (const id of Object.keys(c[k])) if (!badKey(id)) d[k][id] = c[k][id];
  }
  return d;
}
