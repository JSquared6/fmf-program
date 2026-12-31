import { isDay } from '../lib/dates.js';
import { isObj, uid } from '../lib/objects.js';
import { isFilledSet } from '../store/sets.js';
import { REC_ARRAYS, dayOfSession, recordKey } from './records.js';

/* Last-changed times and tombstones (since v1.7.0), so two copies of the data can be merged.
   Each save compares every record with how it looked at the last save. A new or changed record gets `u` (sessions: `_u`)
   set to now; a record that's gone leaves a tombstone { id, del: true, u, k: kind, d: day } in state.tombs.
   No screen reads either. */

/** The state the last save described, and per record ("kind id") its JSON without the time, and its day. */
const lastSave = { state: null, seen: new Map() };

/** A record's JSON without its own last-changed time. */
const jsonWithout = (record, field) =>
  JSON.stringify(record, function (key, value) {
    return this === record && key === field ? undefined : value;
  });

/** Gives every logged set in a session's log an id, once it holds something. */
function giveSetsIds(log) {
  const lists = Object.values(log).filter(Array.isArray);
  for (const set of lists.flat()) if (isFilledSet(set) && !set.id) set.id = uid();
}

/** A tombstone for each record of the last save that isn't in `seen` any more. */
function tombsForGone(seen, now) {
  const tombs = [];
  for (const [key, { day }] of lastSave.seen) {
    if (seen.has(key)) continue;
    const space = key.indexOf(' ');
    const tomb = { id: key.slice(space + 1), del: true, u: now, k: key.slice(0, space) };
    if (isDay(day)) tomb.d = day;
    tombs.push(tomb);
  }
  return tombs;
}

/**
 * Sets last-changed times, ids and tombstones just before a save. Changes `state` itself.
 * @param {object} state
 * @param {number} now
 * @param {boolean} [isNew] a whole new state (import, erase, sample): no tombstones for what it replaced
 */
export function stamp(state, now, isNew) {
  const replaced = isNew || lastSave.state !== state;
  const seen = new Map();
  /** Remembers one record; when it has a time field and changed since the last save, sets the time. */
  const see = (kind, id, record, timeField, day) => {
    const key = recordKey(kind, id);
    const json = timeField ? jsonWithout(record, timeField) : JSON.stringify(record);
    const before = lastSave.seen.get(key);
    const changed = !replaced && (!before || before.json !== json);
    if (timeField && (!(record[timeField] >= 1) || changed)) record[timeField] = now;
    seen.set(key, { json, day: typeof day === 'string' ? day : '' });
  };

  for (const list of REC_ARRAYS)
    for (const record of state[list] || []) {
      if (!record.id) record.id = uid();
      see(list, record.id, record, 'u', record.date);
    }
  for (const [id, log] of Object.entries(state.logs || {})) {
    if (!isObj(log)) continue;
    giveSetsIds(log);
    see('logs', id, log, '_u', log._date || dayOfSession(state, id));
  }
  for (const [id, doneOn] of Object.entries(state.done || {}))
    see('done', id, doneOn, null, doneOn);
  for (const [id, note] of Object.entries(state.notes || {}))
    see('notes', id, note, null, dayOfSession(state, id));

  if (!replaced) state.tombs.push(...tombsForGone(seen, now));
  // a record that came back needs no tombstone
  if (state.tombs?.length)
    state.tombs = state.tombs.filter(tomb => !seen.has(recordKey(tomb.k, tomb.id)));
  lastSave.state = state;
  lastSave.seen = seen;
}

/** Takes `state` as the starting point: the next save compares with it, and nothing it replaced leaves a tombstone. */
export const stampBase = state => stamp(state, Date.now(), true);
