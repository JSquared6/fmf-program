import { isDay } from '../lib/dates.js';
import { SESS, blockExName, dayVersions } from '../program/sessions.js';
import { setLists } from '../store/sets.js';
import { state } from '../store/state.js';
import { LIMITS, fmtLoad, fmtW } from '../store/units.js';
import { customKindLoad } from './exercises.js';
import { lineEx, logKind } from './logging-kinds.js';

const MOST_REPS_FOR_MAX = 12; // beyond that, an estimated max isn't meaningful
const EPLEY = 30; // Epley's formula: one-rep max = weight × (1 + reps / 30)

/**
 * The estimated one-rep max of a set (Epley), or 0 when it can't be told. Only real loads count, so a damaged value can never
 * make an endless record.
 */
export function e1rm(weight, reps) {
  const isRealSet =
    weight > 0 && weight <= LIMITS.weight[1] && reps >= 1 && reps <= MOST_REPS_FOR_MAX;
  if (!isRealSet) return 0;
  return reps === 1 ? weight : weight * (1 + reps / EPLEY);
}

/**
 * A logged set with where it came from.
 * @typedef {{ name: string, w: number, r: number, date: string, sid: string, key: string, k: number }} DoneSet
 *   w: pounds (0 for bodyweight), r: reps, sid: the session, key and k: its place there
 */

/** The sets of one list that have reps. */
const setsWithReps = (sets, origin) =>
  sets
    .map((set, k) => ({ set, k }))
    .filter(({ set }) => set && +set.r > 0)
    .map(({ set, k }) => ({ ...origin, w: Math.max(0, +set.w || 0), r: +set.r, k }));

/** Every logged set with reps, from workouts and from lifts logged by hand. @returns {DoneSet[]} */
export function allSets() {
  const inWorkouts = Object.entries(state.logs).flatMap(([sid, log]) =>
    setLists(log).flatMap(([key, sets]) =>
      setsWithReps(sets, { name: log._names?.[key], date: log._date || '', sid, key }),
    ),
  );
  const byHand = state.extra.flatMap(lift =>
    setsWithReps(lift.sets || [], {
      name: lift.name,
      date: lift.date,
      sid: 'x' + lift.id,
      key: '',
    }),
  );
  return [...inWorkouts, ...byHand];
}

/** True once an exercise was logged with reps. */
export const hasHistory = name => allSets().some(set => set.name === name);

/** Every exercise in a block, also the ones written in its lines. */
function blockExercises(block) {
  const single =
    block.type === 'exercise'
      ? [{ name: blockExName(block), reps: block.reps, load: block.load }]
      : [];
  return [
    ...single,
    ...(block.exercises || []),
    ...(block.lines || []).map(lineEx).filter(Boolean),
  ];
}

let boxedInProgram = null;

/** For every exercise of the program: whether it ever gets boxes. Worked out once. */
function programExercises() {
  if (boxedInProgram) return boxedInProgram;
  boxedInProgram = new Map();
  for (const session of Object.values(SESS)) {
    const days = [session.day, ...dayVersions(session.was)];
    for (const exercise of days.flatMap(day => day.blocks).flatMap(blockExercises))
      if (boxedInProgram.get(exercise.name) !== true)
        boxedInProgram.set(exercise.name, logKind(exercise) !== 'done');
  }
  return boxedInProgram;
}

/**
 * True for an exercise that belongs in Lift PRs: the program gives it boxes, or the user logged it by hand. One the app only
 * checks off isn't there; reps logged for it before v1.9.2 stay saved.
 */
export function isTracked(name) {
  if (state.extra.some(lift => lift.name === name)) return true;
  const inProgram = programExercises().get(name);
  if (inProgram != null) return inProgram;
  return logKind({ name, reps: '8', load: '', kindLoad: customKindLoad(name) }) !== 'done';
}

/**
 * The bests of one exercise. w: heaviest weight with its reps (wr) and day (wd); e and ed: best estimated max; r and rd: most
 * reps without weight; vol and vd: most volume in one workout; n: sets.
 * @typedef {{ name: string, w: number, wr: number, wd: string, e: number, ed: string, r: number, rd: string, vol: number,
 *   vd: string, n: number }} Bests
 */

/** The bests of one exercise, from its sets. @returns {Bests} */
function bestsOf(name, sets) {
  const best = { name, w: 0, wr: 0, wd: '', e: 0, ed: '', r: 0, rd: '', vol: 0, vd: '', n: 0 };
  const volumeBySession = new Map();
  for (const { w: weight, r: reps, date, sid } of sets) {
    best.n++;
    if (weight > best.w || (weight === best.w && reps > best.wr))
      Object.assign(best, { w: weight, wr: reps, wd: date });
    const max = e1rm(weight, reps);
    if (max > best.e) Object.assign(best, { e: max, ed: date });
    if (!weight && reps > best.r) Object.assign(best, { r: reps, rd: date });
    const volume = (volumeBySession.get(sid) || 0) + weight * reps;
    volumeBySession.set(sid, volume);
    if (volume > best.vol) Object.assign(best, { vol: volume, vd: date });
  }
  return best;
}

/** Sets by exercise. A Map, not an object: a lift the user names "toString" is just another lift. */
export function setsByName(sets) {
  const byName = new Map();
  for (const set of sets) {
    if (!set.name || typeof set.name !== 'string') continue;
    if (!byName.has(set.name)) byName.set(set.name, []);
    byName.get(set.name).push(set);
  }
  return byName;
}

/**
 * The bests of every exercise, by name: the Lift PRs list.
 * @param {boolean} [all] also the exercises the app only checks off, for their own chart
 * @returns {Bests[]}
 */
export const prTable = all =>
  [...setsByName(allSets())]
    .filter(([name]) => all || isTracked(name))
    .map(([name, sets]) => bestsOf(name, sets))
    .sort((one, two) => one.name.localeCompare(two.name));

/** The record a set without weight makes, compared with other such sets: more reps. */
function repsRecord(name, reps, others) {
  const before = others.filter(set => !set.w);
  if (!before.length || before.some(set => reps <= set.r)) return null;
  return {
    msg: `Rep PR: ${name} ${reps} reps`,
    big: `${reps} reps`,
    sub: `Last best: ${Math.max(...before.map(set => set.r))}`,
  };
}

/** The record a set with weight makes: the heaviest, the most reps at this weight, or the best estimated max. */
function weightRecord(name, weight, reps, others) {
  const big = `${fmtW(weight)} × ${reps}`;
  const heaviest = Math.max(0, ...others.map(set => set.w));
  if (weight > heaviest)
    return {
      msg: `New PR: ${name} ${fmtW(weight)}`,
      big,
      sub: `Heaviest yet. Last best: ${fmtW(heaviest)}`,
    };
  const sameWeight = others.filter(set => set.w === weight);
  const mostReps = Math.max(...sameWeight.map(set => set.r));
  if (sameWeight.length && reps > mostReps)
    return {
      msg: `Rep PR: ${name} ${big}`,
      big,
      sub: `Most reps at this weight. Last best: ${mostReps}`,
    };
  const max = e1rm(weight, reps);
  const bestMax = Math.max(0, ...others.map(set => e1rm(set.w, set.r)));
  if (!max || !bestMax || max <= bestMax) return null;
  return {
    msg: `New estimated 1RM: ${name} ${fmtLoad(max)}`,
    big,
    sub: `Your one-rep max is now about ${fmtLoad(max)}`,
  };
}

/**
 * Whether a set just checked off is a record. It has to beat an earlier workout: the first time a lift is logged, its lighter
 * sets have nothing to beat.
 * @param {string} name
 * @param {number} weight pounds, 0 for bodyweight
 * @param {number} reps
 * @param {string} sid the session, and the set's place in it (key, k), so it isn't compared with itself
 * @param {string} key
 * @param {number} k
 * @returns {{ msg: string, big: string, sub: string }|null} the short message, and the banner's two lines
 */
export function findPR(name, weight, reps, sid, key, k) {
  if (!name || !(reps > 0)) return null;
  const others = allSets().filter(
    set => set.name === name && !(set.sid === sid && set.key === key && set.k === k),
  );
  if (others.every(set => set.sid === sid)) return null;
  return weight > 0 ? weightRecord(name, weight, reps, others) : repsRecord(name, reps, others);
}

/**
 * One exercise day by day, oldest first: the best estimated max (e), weight (w) and reps (r), and the volume (vol).
 * @returns {{ date: string, e: number, w: number, r: number, vol: number }[]}
 */
export function series(name) {
  const byDay = new Map();
  for (const { w: weight, r: reps, date } of allSets().filter(set => set.name === name)) {
    if (!date) continue;
    const day = byDay.get(date) || { date, e: 0, w: 0, r: 0, vol: 0 };
    byDay.set(date, day);
    day.e = Math.max(day.e, e1rm(weight, reps));
    day.w = Math.max(day.w, weight);
    day.r = Math.max(day.r, reps);
    day.vol += weight * reps;
  }
  return [...byDay.values()].sort((one, two) => one.date.localeCompare(two.date));
}

/** The days one lift's heaviest weight went up, after the first day it was logged: the best set of each such day. */
function weightRecordsOf(name, sets) {
  const sorted = [...sets].sort((one, two) => one.date.localeCompare(two.date));
  const byDay = new Map();
  let heaviest = 0;
  for (const { w: weight, r: reps, date } of sorted) {
    if (heaviest > 0 && weight > heaviest && date > sorted[0].date)
      byDay.set(date, { name, date, w: weight, r: reps });
    heaviest = Math.max(heaviest, weight);
  }
  return [...byDay.values()];
}

/**
 * Every time a lift's heaviest weight went up, newest first. Worked out from the log, never saved.
 * @returns {{ name: string, date: string, w: number, r: number }[]}
 */
export function prEvents() {
  const weighted = allSets().filter(
    set => isDay(set.date) && set.w > 0 && set.w <= LIMITS.weight[1],
  );
  return [...setsByName(weighted)]
    .filter(([name]) => isTracked(name))
    .flatMap(([name, sets]) => weightRecordsOf(name, sets))
    .sort((one, two) => two.date.localeCompare(one.date) || one.name.localeCompare(two.name));
}
