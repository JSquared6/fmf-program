import { roundTo5 } from '../lib/numbers.js';
import { own } from '../lib/objects.js';
import { parseTime } from '../lib/time.js';
import { trackOf } from '../program/sessions.js';
import { state } from '../store/state.js';
import { e1rm } from './records.js';

const FIVE_REPS = 5;

/** Sorts records newest first: by day, and on the same day the one entered last. */
export const byDate = (one, two) =>
  (two.date || '').localeCompare(one.date || '') || (two.ts || 0) - (one.ts || 0);

/** The newest result of a test (see TESTS), or undefined. */
export const latest = type => state.tests.filter(test => test.type === type).sort(byDate)[0];

/** The last weigh-in, in pounds, or null. */
export function bodyweight() {
  const [last] = state.body.filter(entry => entry.bw).sort((a, b) => b.date.localeCompare(a.date));
  return last ? +last.bw : null;
}

/** Bodyweight in pounds from the last weigh-in on or before `day`, or null. */
export function bwOn(day) {
  let last = null;
  for (const entry of state.body)
    if (entry.bw && entry.date <= day && (!last || entry.date > last.date)) last = entry;
  return last ? +last.bw : null;
}

/** The newest Combine result, or undefined. */
export const lastCombine = () =>
  [...state.combine].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];

/** The tested one-rep max of a lift, in pounds, or null. */
export function oneRM(lift) {
  const test = latest(lift);
  return test ? +test.value : null;
}

/** An estimated max from the weight the user said they can lift for 5 reps, or null. */
const estMax = lift =>
  own(state.settings.est, lift) ? e1rm(state.settings.est[lift], FIVE_REPS) : null;

/** What suggested loads are worked out from: a tested one-rep max, or until there is one, an estimate. Pounds, or null. */
export const maxFor = lift => oneRM(lift) || estMax(lift);

/** The On-Ramp sessions that hold its bodyweight test: Weeks 1, 4 and 8. */
export const ONRAMP_TESTS = ['onramp-0-0', 'onramp-3-0', 'onramp-7-0'];
/** The movements of that test, in the order of its block. */
export const ONRAMP_TEST_KEYS = [
  'In-Place Lunge',
  'Hand-Release Push-Up',
  'Sit-Up',
  'Strict Pull-Up',
];

/**
 * The last On-Ramp test result for a movement.
 * @param {string} name one of ONRAMP_TEST_KEYS
 * @param {string} sid the session it's needed in: later tests don't count
 * @param {boolean} [before] leave out a test done in that session itself
 * @returns {{ v: number, date: string }|null} v: reps
 */
export function onrampTest(name, sid, before) {
  const place = ONRAMP_TEST_KEYS.indexOf(name);
  if (place < 0) return null;
  const sessions = trackOf('onramp').ids;
  const now = sessions.indexOf(sid);
  /** True for a result from after this session, or from the session itself when it asks for what came before. */
  const isTooLate = id => {
    const at = sessions.indexOf(id);
    return now >= 0 && (before ? at >= now : at > now);
  };
  for (const id of [...ONRAMP_TESTS].reverse()) {
    if (isTooLate(id) || !own(state.logs, id)) continue;
    const sets = state.logs[id][`C:${place}`];
    const reps = Array.isArray(sets) && sets[0] ? sets[0].r : null;
    if (reps !== '' && reps != null && +reps >= 0)
      return { v: +reps, date: state.logs[id]._date || '' };
  }
  return null;
}

/** The newest pull-up max, from the last Combine or the last pull-up test, or null. */
export function pullMax() {
  const combine = lastCombine();
  const typed = combine?.fields?.pu;
  const inCombine = typed == null || typed === '' ? null : +typed;
  const test = latest('pullups');
  const inTest = test ? +test.value : null;
  if (inCombine == null) return inTest;
  if (inTest == null) return inCombine;
  return (combine.date || '') >= (test.date || '') ? inCombine : inTest;
}

// Training paces compared with the pace of the last 2-mile test, in seconds per mile, as in the book's running chapter.
const MILE_REPEAT_FASTER = 15;
const M800_REPEAT_FASTER = 25;
const THRESHOLD_SLOWER = { from: 15, to: 30 };

/** Training paces in seconds per mile, from the last 2-mile test; null without one. */
export function paces() {
  const test = latest('two');
  if (!test) return null;
  const current = test.value / 2;
  return {
    cur: current,
    mile: current - MILE_REPEAT_FASTER,
    m800: current - M800_REPEAT_FASTER,
    thrLo: current + THRESHOLD_SLOWER.from,
    thrHi: current + THRESHOLD_SLOWER.to,
  };
}

/** The average of both 800m runs in the last Combine, in seconds, or null. */
export function combinePace() {
  const combine = lastCombine();
  if (!combine) return null;
  const first = parseTime(combine.fields.r1);
  const second = parseTime(combine.fields.r2);
  return first && second ? (first + second) / 2 : null;
}

const RUCK_TEST_MILES = 4;
const RUCK_INTERVAL_FASTER = 30; // seconds per mile
const FASTEST_RUCK_PACE = 660; // 11:00 a mile: faster than that is running

/** The pace for ruck intervals in seconds per mile, from the last 4-mile ruck test; null without one. */
export function ruckPace() {
  const test = latest('ruck');
  if (!test) return null;
  return Math.max(FASTEST_RUCK_PACE, test.value / RUCK_TEST_MILES - RUCK_INTERVAL_FASTER);
}

const SET_OF_3_SHARE = 0.93; // a hard set of 3 is about 93% of the most for one rep

/** The one-rep max a hard set of 3 stands for, in pounds. */
export const maxFromThree = pounds => roundTo5(pounds / SET_OF_3_SHARE);
