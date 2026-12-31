import { own } from '../lib/objects.js';

/** The lists of the state whose records carry an id and a last-changed time `u`. */
export const REC_ARRAYS = [
  'fuel',
  'body',
  'extra',
  'runs',
  'tests',
  'combine',
  'routines',
  'cardio',
];

/** Parts of the state kept by session id instead of in a list. */
export const SESSION_MAPS = ['logs', 'done', 'notes'];

/** Every kind of record that leaves a tombstone when it's deleted. */
export const TOMB_KINDS = [...REC_ARRAYS, ...SESSION_MAPS];

/** How long a tombstone is kept, so an old backup merged in later can't bring the record back. */
export const TOMB_DAYS = 180;

/** The key of one record among all kinds, for lookups: "body m1x2y3". */
export const recordKey = (kind, id) => kind + ' ' + id;

/** The day a session belongs to: when it was checked off, else its first logged set, else null. */
export function dayOfSession(state, id) {
  const doneOn = own(state.done, id) ? state.done[id] : null;
  if (typeof doneOn === 'string') return doneOn;
  const log = own(state.logs, id) ? state.logs[id] : null;
  return log && typeof log._date === 'string' ? log._date : null;
}
