import { own } from '../lib/objects.js';

// Record lists that carry an id and a last-changed time u.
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

export const TOMB_KINDS = [...REC_ARRAYS, 'logs', 'done', 'notes'];

export const TOMB_DAYS = 180;

export function dayOfSession(s, id) {
  const d = own(s.done, id) ? s.done[id] : null;
  if (typeof d === 'string') return d;
  const l = own(s.logs, id) ? s.logs[id] : null;
  return l && typeof l._date === 'string' ? l._date : null;
}
