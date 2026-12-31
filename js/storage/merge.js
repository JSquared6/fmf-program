import { badKey, isObj, own } from '../lib/objects.js';
import { REC_ARRAYS, SESSION_MAPS, recordKey } from './records.js';

/** When a record was changed. 0 when that isn't known. */
const timeOf = (record, field = 'u') => +record[field] || 0;

/** The newest tombstone of each record in either state, by record key. */
function newestTombs(mine, other) {
  const newest = new Map();
  for (const tomb of [...mine.tombs, ...other.tombs]) {
    const key = recordKey(tomb.k, tomb.id);
    const earlier = newest.get(key);
    if (!earlier || earlier.u < tomb.u) newest.set(key, tomb);
  }
  return newest;
}

/** One list from both states: the newer copy of each record, without deleted ones. Records without an id are all kept. */
function mergeList(name, mine, other, isDeleted) {
  const records = [...mine[name], ...other[name]];
  const byId = new Map();
  for (const record of records) {
    if (!record.id) continue;
    const kept = byId.get(record.id);
    if (!kept || timeOf(record) > timeOf(kept)) byId.set(record.id, record);
  }
  const live = [...byId.values()].filter(record => !isDeleted(name, record.id, record.u));
  return live.concat(records.filter(record => !record.id));
}

/** Logged sets by session: the newer log of the two, this phone's when they are equally new. */
function mergeLogs(mine, other, isDeleted) {
  const logs = {};
  for (const id of Object.keys(mine.logs)) if (!badKey(id)) logs[id] = mine.logs[id];
  for (const [id, log] of Object.entries(other.logs))
    if (!badKey(id) && (!own(logs, id) || timeOf(log, '_u') > timeOf(logs[id], '_u')))
      logs[id] = log;
  for (const id of Object.keys(logs)) if (isDeleted('logs', id, logs[id]._u)) delete logs[id];
  return logs;
}

/** Check marks or notes from both states. `sides` goes from old to new, so the newer one wins. */
function mergeMarks(part, sides, isDeleted) {
  const marks = {};
  for (const { state, savedAt } of sides)
    for (const id of Object.keys(state[part]))
      if (!badKey(id) && !isDeleted(part, id, savedAt)) marks[id] = state[part][id];
  return marks;
}

/** Workout Library check marks: every day from both states, each once. */
function mergeLibraryDays(mine, other) {
  const days = {};
  for (const { libDone } of [mine, other])
    for (const id of Object.keys(libDone))
      if (!badKey(id) && Array.isArray(libDone[id]))
        days[id] = [...new Set([...(own(days, id) ? days[id] : []), ...libDone[id]])];
  return days;
}

/** The keys of every record in a state. */
function liveKeys(state) {
  const keys = new Set();
  for (const list of REC_ARRAYS)
    for (const record of state[list]) keys.add(recordKey(list, record.id));
  for (const part of SESSION_MAPS)
    for (const id of Object.keys(state[part])) keys.add(recordKey(part, id));
  return keys;
}

/**
 * Two states into one: the "Merge" import, and a month this phone couldn't read while an old copy still exists.
 * Of a record in both, the newer one is kept; a tombstone wins when it's newer. Settings, profile, goals and timers stay as
 * they are on this phone, plus 5-rep weights and "how do you feel" answers it doesn't have.
 * Both states must come from hydrate(), and the result goes through hydrate() again before use.
 * @param {object} mine the state on this phone
 * @param {object} other the state to merge in
 * @param {number} [otherSavedAt] when `other` was saved
 * @param {number} [mySavedAt] when `mine` was saved
 */
export function mergeState(mine, other, otherSavedAt, mySavedAt) {
  const tombs = newestTombs(mine, other);
  /** True when the record was deleted after it was last changed. */
  const isDeleted = (kind, id, changedAt) => {
    const tomb = tombs.get(recordKey(kind, id));
    return !!tomb && tomb.u >= (+changedAt || 0);
  };
  const sides = [
    { state: other, savedAt: +otherSavedAt || 0 },
    { state: mine, savedAt: +mySavedAt || +mine._saved || 0 },
  ];
  sides.sort((one, two) => one.savedAt - two.savedAt); // equally old: this phone stays last and wins

  const merged = { ...mine };
  for (const list of REC_ARRAYS) merged[list] = mergeList(list, mine, other, isDeleted);
  merged.logs = mergeLogs(mine, other, isDeleted);
  merged.done = mergeMarks('done', sides, isDeleted);
  merged.notes = mergeMarks('notes', sides, isDeleted);
  merged.libDone = mergeLibraryDays(mine, other);
  if (isObj(mine.settings) && isObj(other.settings))
    merged.settings = {
      ...mine.settings,
      est: { ...other.settings.est, ...mine.settings.est },
      feel: { ...other.settings.feel, ...mine.settings.feel },
    };
  const live = liveKeys(merged);
  merged.tombs = [...tombs.values()].filter(tomb => !live.has(recordKey(tomb.k, tomb.id)));
  return merged;
}
