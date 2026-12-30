import { own } from '../lib/objects.js';
import { parseTime } from '../lib/time.js';
import { trackOf } from '../program/sessions.js';
import { state } from '../store/state.js';

export const byDate = (a, b) =>
  (b.date || '').localeCompare(a.date || '') || (b.ts || 0) - (a.ts || 0);

export const latest = type =>
  state.tests
    .filter(t => t.type === type)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.ts - a.ts)[0];

export const bw = () => {
  const b = [...state.body].filter(x => x.bw).sort((a, b) => b.date.localeCompare(a.date))[0];
  return b ? +b.bw : null;
};

// Bodyweight (lb) from the latest weigh-in on or before a day, or null.
export function bwOn(day) {
  let best = null;
  for (const x of state.body) if (x.bw && x.date <= day && (!best || x.date > best.date)) best = x;
  return best ? +best.bw : null;
}

export const lastCombine = () =>
  [...state.combine].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];

export function oneRM(lift) {
  const t = latest(lift);
  return t ? +t.value : null;
}

// v1.17.0: what loads are worked out from. A tested 1RM, or until there is one, an estimate from a weight they can lift for 5 reps.
const estMax = lift =>
  own(state.settings.est, lift) ? state.settings.est[lift] * (1 + 5 / 30) : null;

export const maxFor = lift => oneRM(lift) || estMax(lift);

// On-Ramp's bodyweight test (Weeks 1, 4 and 8): the last result for a movement, up to and including session sid.
export const ONRAMP_TESTS = ['onramp-0-0', 'onramp-3-0', 'onramp-7-0'],
  ONRAMP_TEST_KEYS = ['In-Place Lunge', 'Hand-Release Push-Up', 'Sit-Up', 'Strict Pull-Up'];

export function onrampTest(name, sid, before) {
  const k = ONRAMP_TEST_KEYS.indexOf(name),
    ids = trackOf('onramp').ids,
    at = ids.indexOf(sid);
  if (k < 0) return null;
  for (const id of [...ONRAMP_TESTS].reverse()) {
    const i = ids.indexOf(id);
    if (at >= 0 && (before ? i >= at : i > at)) continue;
    const x =
      own(state.logs, id) && Array.isArray(state.logs[id][`C:${k}`]) && state.logs[id][`C:${k}`][0];
    if (x && x.r !== '' && x.r != null && +x.r >= 0)
      return { v: +x.r, date: state.logs[id]._date || '' };
  }
  return null;
}

export function pullMax() {
  const c = lastCombine();
  const a = c && c.fields && c.fields.pu !== '' ? +c.fields.pu : null;
  const t = latest('pullups');
  const b = t ? +t.value : null;
  if (a == null) return b;
  if (b == null) return a;
  return (c.date || '') >= (t.date || '') ? a : b;
}

export function paces() {
  const t = latest('two');
  if (!t) return null;
  const cur = t.value / 2;
  return { cur, mile: cur - 15, m800: cur - 25, thrLo: cur + 15, thrHi: cur + 30 };
}

export function combinePace() {
  const c = lastCombine();
  if (!c) return null;
  const a = parseTime(c.fields.r1),
    b = parseTime(c.fields.r2);
  if (!a || !b || isNaN(a) || isNaN(b)) return null;
  return (a + b) / 2;
}

export function ruckPace() {
  const t = latest('ruck');
  if (!t) return null;
  return Math.max(660, t.value / 4 - 30);
}
