import { isDay } from '../lib/dates.js';
import { wholeNumberIn } from '../lib/numbers.js';
import { isObj, own, uid } from '../lib/objects.js';
import { DAY_MS, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../lib/time.js';
import { cbScore } from '../program/combine.js';
import { TESTS, testValue } from '../program/standards.js';
import { inRange } from '../store/units.js';
import { isMoment, isNumberIn, isSafeId, keepEntries, oneOf } from './checks.js';
import { cleanFuel } from './clean-fuel.js';
import { cleanSet } from './clean-parts.js';
import { REC_ARRAYS, TOMB_DAYS, TOMB_KINDS } from './records.js';

const MOST_RECORDS = 20000; // per list, the newest kept, so a giant file can't make every screen crawl
const LARGEST_TEXT_NUMBER = 1e6;
const HUNDREDTHS = 100;
const TENTHS = 10;
const CARDIO_LIMITS = {
  miles: [0.1, 100],
  seconds: [SECONDS_PER_MINUTE, 24 * SECONDS_PER_HOUR],
  packPounds: [1, 200],
};
const ROUTINE_SETS = { fewest: 1, usual: 3, most: 10 };
const BLOCK_LETTER = /^[A-Z]{1,2}$/;

/** A run or ruck from Quick log, with its fields in the order a save writes them. */
function cleanCardioRecord(saved) {
  /** True for a number, also one saved as text, within its limits. */
  const inLimits = (value, limits) => isNumberIn(+value, ...limits);
  const record = saved.id != null ? { id: saved.id } : {};
  record.date = saved.date;
  record.kind = saved.kind;
  record.mi = inLimits(saved.mi, CARDIO_LIMITS.miles)
    ? Math.round(+saved.mi * HUNDREDTHS) / HUNDREDTHS
    : null;
  record.sec = inLimits(saved.sec, CARDIO_LIMITS.seconds) ? Math.round(+saved.sec) : null;
  if (saved.kind === 'ruck')
    record.pack = inLimits(saved.pack, CARDIO_LIMITS.packPounds)
      ? Math.round(+saved.pack * TENTHS) / TENTHS
      : null;
  if ('u' in saved) record.u = saved.u;
  return record;
}

/** The runs and rucks that have a date, a distance and a time. */
const cleanCardio = list =>
  list
    .filter(record => record.del !== true && isDay(record.date))
    .filter(record => record.kind === 'run' || record.kind === 'ruck')
    .map(cleanCardioRecord)
    .filter(record => record.mi && record.sec);

/** Bodyweight and waist check-ins with at least one real number. */
function cleanBody(list) {
  /** A bodyweight or a waist, or null when it can't be one. */
  const measure = (value, limit) => {
    const number = value === '' || value == null ? NaN : +value;
    return isFinite(number) && number > 0 && inRange(number, limit) ? number : null;
  };
  return list
    .map(entry => ({
      ...entry,
      bw: measure(entry.bw, 'bw'),
      waist: measure(entry.waist, 'waist'),
    }))
    .filter(entry => (entry.bw || entry.waist) && isDay(entry.date));
}

/** The tests of a kind we know, with a date and a possible result. */
const cleanTests = list =>
  list
    .filter(test => own(TESTS, test.type) && isDay(test.date))
    .map(test => ({ ...test, value: testValue(TESTS[test.type].unit, test.value) }))
    .filter(test => test.value != null);

/** Text from a workout editor field. A number becomes plain text, never "5e-324" or "1e+21". */
function editorText(value) {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Math.abs(value) < LARGEST_TEXT_NUMBER
    ? String(+value.toFixed(2))
    : '';
}

/** An exercise of a user's own workout, with sets within the limits. */
function cleanRoutineItem(item) {
  const { fewest, usual, most } = ROUTINE_SETS;
  return {
    ...item,
    sets: String(Math.min(most, Math.max(fewest, wholeNumberIn(item.sets) || usual))),
    reps: editorText(item.reps),
    rest: editorText(item.rest),
    load: editorText(item.load),
  };
}

/** Custom workouts: every field is text, as the editor saves it, so no screen meets an object or a number. */
const cleanRoutines = list =>
  list
    .filter(routine => routine.id && Array.isArray(routine.items))
    .map(routine => ({
      ...routine,
      name: typeof routine.name === 'string' && routine.name ? routine.name : 'Workout',
      notes: editorText(routine.notes),
      items: routine.items
        .filter(item => item && typeof item === 'object')
        .filter(item => typeof item.name === 'string' && item.name)
        .map(cleanRoutineItem),
    }));

/** Finished custom workouts: the id of the run and the id of its workout (rid) both have to be safe. */
const cleanRuns = list =>
  list
    .filter(run => isSafeId(run.id) && isSafeId(run.rid) && isDay(run.date))
    .map(run => ('notes' in run ? { ...run, notes: editorText(run.notes) } : run));

/** The lifts logged outside a session. */
const cleanExtraLifts = list =>
  list
    .filter(lift => typeof lift.name === 'string' && lift.name)
    .filter(lift => Array.isArray(lift.sets) && isDay(lift.date))
    .map(lift => ({ ...lift, sets: lift.sets.map(cleanSet) }));

/** Combine scores. The total is worked out again from the scores, never trusted as saved. */
const cleanCombine = (list, usualBracket) =>
  list
    .filter(result => isDay(result.date))
    .map(result => {
      const bracket = oneOf(result.br, ['M', 'F'], usualBracket);
      const fields = isObj(result.fields) ? result.fields : {};
      const total = isObj(result.fields) ? cbScore(fields, bracket).tot : 0;
      return { ...result, tot: total, br: bracket, fields };
    });

/** What every record list needs: not too long, safe ids, a real last-changed time, no deleted records. */
function cleanRecordBasics(list) {
  /** Gives a record a new id when its own isn't safe to put in HTML. */
  const withSafeId = record => {
    if ('id' in record && !isSafeId(record.id)) record.id = uid();
    return record;
  };
  /** Removes a changed-at time that isn't a real one. */
  const withRealTime = record => {
    if (!('u' in record) || isMoment(record.u)) return record;
    const { u: _damaged, ...rest } = record;
    return rest;
  };
  return list
    .slice(-MOST_RECORDS)
    .map(withSafeId)
    .filter(record => record.del !== true)
    .map(withRealTime);
}

/** Checks every record list of the state (see REC_ARRAYS). Changes `state` itself. */
export function cleanRecordLists(state) {
  const clean = {
    fuel: cleanFuel,
    body: cleanBody,
    extra: cleanExtraLifts,
    runs: cleanRuns,
    tests: cleanTests,
    /** The bracket fills in for Combines from before it was saved with them. */
    combine: list => cleanCombine(list, state.settings.bracket),
    routines: cleanRoutines,
    cardio: cleanCardio,
  };
  for (const list of REC_ARRAYS) state[list] = cleanRecordBasics(clean[list](state[list]));
}

/**
 * The logged sets of one session: { "A:0": [sets], _date, _names, _bd, _u }. Keys that start with "_" are about the whole
 * session. Set lists can have gaps (set 3 logged before set 2); a gap is kept as an empty set, never null.
 */
function cleanSessionLog(log) {
  if ('_date' in log && !isDay(log._date)) delete log._date;
  if ('_names' in log)
    log._names = keepEntries(log._names, (_key, name) => typeof name === 'string');
  for (const key of Object.keys(log)) {
    if (Array.isArray(log[key])) log[key] = Array.from(log[key], cleanSet);
    else if (!key.startsWith('_')) delete log[key];
  }
  if ('_bd' in log) {
    // blocks marked done by hand: { A: true }
    log._bd = keepEntries(log._bd, (block, done) => BLOCK_LETTER.test(block) && done === true);
    if (!Object.keys(log._bd).length) delete log._bd;
  }
  if ('_u' in log && !isMoment(log._u)) delete log._u;
}

/** Check marks, notes and logged sets, each by session id. Changes `state` itself. */
export function cleanSessionMaps(state) {
  for (const id of Object.keys(state.done))
    if (state.done[id] !== true && !isDay(state.done[id])) delete state.done[id];
  for (const id of Object.keys(state.notes))
    if (typeof state.notes[id] !== 'string') delete state.notes[id];
  for (const id of Object.keys(state.logs)) {
    if (isObj(state.logs[id])) cleanSessionLog(state.logs[id]);
    else delete state.logs[id];
  }
}

/** Marks for deleted records ("tombstones"): one per record, the newest, for 180 days. */
export function cleanTombs(list) {
  const oldest = Date.now() - TOMB_DAYS * DAY_MS;
  const newest = new Map();
  for (const saved of list.slice(-MOST_RECORDS)) {
    if (saved.del !== true || !isMoment(saved.u) || saved.u < oldest) continue;
    if (!TOMB_KINDS.includes(saved.k) || !isSafeId(saved.id)) continue;
    const tomb = { id: String(saved.id), del: true, u: saved.u, k: saved.k };
    if (isDay(saved.d)) tomb.d = saved.d;
    const key = tomb.k + ' ' + tomb.id;
    const other = newest.get(key);
    if (!other || other.u < tomb.u) newest.set(key, tomb);
  }
  return [...newest.values()];
}
