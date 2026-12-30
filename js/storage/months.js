import { looksLikeDay } from '../lib/dates.js';
import { badKey, isObj } from '../lib/objects.js';
import { dayOfSession } from './records.js';

/* How the data is laid out in storage (since v1.7.0): one `meta` entry (settings, profile, goals, tests, Combine scores,
   workouts, timers and the list of months) plus one `m-YYYY-MM` entry per month of dated records. A save writes `meta` and
   only the months that changed. The rest of the app only ever sees one whole state. */

/** The storage key of a month. */
export const MONTH_KEY = /^m-\d{4}-\d{2}$/;

const MONTH_LENGTH = 7; // "YYYY-MM"
const DATED_LISTS = ['fuel', 'body', 'extra', 'runs', 'cardio'];
const OLD_DATED_LISTS = ['food']; // read from a v1.7 month, so the step to v1.8 can turn it into Fuel days
const BY_SESSION = ['done', 'logs', 'notes'];
const ALL_LISTS = [...DATED_LISTS, ...OLD_DATED_LISTS, 'tombs'];

/** The storage key of the month that holds `day`: "m-2026-12". Null when it isn't a day. */
export const monthOf = day => (looksLikeDay(day) ? 'm-' + day.slice(0, MONTH_LENGTH) : null);

/** The day that decides which month a session's check mark, log or note is stored in. */
function dayOfEntry(state, part, id) {
  const entry = state[part][id];
  if (part === 'done') return entry;
  if (part === 'logs' && entry?._date) return entry._date;
  return dayOfSession(state, id);
}

/** The keys of a saved object, without the ones that could tamper with every object. */
const safeKeys = object => Object.keys(object || {}).filter(key => !badKey(key));

/**
 * Splits a state into what is stored: `meta`, and one chunk per month. Records without a day stay in `meta`.
 * @returns {{ meta: object, chunks: Record<string, object> }}
 */
export function splitState(state) {
  const meta = {};
  const chunks = {};
  /** The place for `part` in the month of `day`, or in meta. */
  const placeFor = (part, day, empty) => {
    const month = monthOf(day);
    if (!month) return meta[part];
    const chunk = (chunks[month] ??= {});
    return (chunk[part] ??= empty);
  };

  for (const part of Object.keys(state))
    if (!ALL_LISTS.includes(part) && !BY_SESSION.includes(part)) meta[part] = state[part];
  for (const list of DATED_LISTS) {
    meta[list] = [];
    for (const record of state[list] || []) placeFor(list, record?.date, []).push(record);
  }
  for (const part of BY_SESSION) {
    meta[part] = {};
    for (const id of safeKeys(state[part]))
      placeFor(part, dayOfEntry(state, part, id), {})[id] = state[part][id];
  }
  meta.tombs = [];
  for (const tomb of state.tombs || []) placeFor('tombs', tomb?.d, []).push(tomb);
  meta.months = Object.keys(chunks).sort();
  return { meta, chunks };
}

/** One object with everything in several; the last one wins. */
function joinObjects(objects) {
  const joined = {};
  for (const object of objects.filter(isObj))
    for (const key of safeKeys(object)) joined[key] = object[key];
  return joined;
}

/** Puts `meta` and its months back into one state. The result still goes through hydrate(). */
export function joinState(meta, chunks) {
  const joined = {};
  for (const part of safeKeys(meta)) if (part !== 'months') joined[part] = meta[part];
  const sources = [meta, ...chunks].filter(isObj);
  for (const list of ALL_LISTS)
    joined[list] = sources.flatMap(source => (Array.isArray(source[list]) ? source[list] : []));
  for (const part of BY_SESSION) joined[part] = joinObjects(sources.map(source => source[part]));
  return joined;
}
