import { addDays, eachDay, isDay, today } from '../lib/dates.js';
import { mean, safeNum } from '../lib/numbers.js';
import { own } from '../lib/objects.js';
import { SECONDS_PER_HOUR } from '../lib/time.js';
import { SESS } from '../program/sessions.js';
import { dayOfSession } from '../storage/records.js';
import { state } from '../store/state.js';
import { showLen, showW } from '../store/units.js';
import { cardioBurn, workoutBurn } from './calories.js';
import { buckets } from './ranges.js';
import { RUN_PREFIX } from './routines.js';
import { heightIn, whtr } from './standards.js';

/* The numbers behind Progress. dashData() goes through everything logged once, and the rest reads from its result. */

const AVERAGE_DAYS = 7;
const LONGEST_DAILY_CHART = 92; // days: three months
const LONGEST_WEEKLY_CHART = 730; // days: two years

/**
 * What the screen knows about each number on Progress.
 * grp: grouped by day, week or month unless the user picks another; sum: added up over a week, not averaged; bar or line: its
 * chart; dp: decimals.
 */
export const METRIC = {
  sessions: { label: 'Sessions', grp: 'w', sum: true, bar: true },
  time: { label: 'Training time', grp: 'w', sum: true, bar: true, dp: 1, unit: ' h' },
  burn: { label: 'Burned (est.)', grp: 'w', sum: true, bar: true, unit: ' kcal' },
  bw: { label: 'Bodyweight', grp: 'd', line: true, dp: 1 },
  waist: { label: 'Waist and ratio', grp: 'd', line: true, dp: 1 },
  prs: { label: 'PRs', grp: 'w', sum: true, bar: true },
  strength: { label: 'Strength vs bodyweight', grp: 'w' },
};

/**
 * Everything logged, by day.
 * @typedef {object} Dashboard
 * @property {Map<string, number>} done sessions finished
 * @property {Map<string, { sec: number, kcal: number, n: number, need: boolean }>} train training time and calories; n: how
 *   many workouts the calories are from; need: a weigh-in is missing for some
 * @property {Map<string, { bw: number[], waist: number[] }>} body check-ins, in pounds and inches
 * @property {string|null} first the first day with anything
 */

/** The value of `key` in a Map, made with `create` when it isn't there yet. */
function getOrAdd(map, key, create) {
  if (!map.has(key)) map.set(key, create());
  return map.get(key);
}

/** True for a real day that isn't in the future. */
const isPastDay = day => isDay(day) && day <= today();

/** Every [day, session id] with a check mark or logged sets, each once. */
function workoutDays() {
  const byDay = new Map();
  /** Counts a session once on its day, however often it is found. */
  const add = (day, id) => isPastDay(day) && getOrAdd(byDay, day, () => new Set()).add(id);
  for (const id of Object.keys(state.done)) if (own(SESS, id)) add(state.done[id], id);
  for (const id of Object.keys(state.logs))
    if (own(SESS, id) || id.startsWith(RUN_PREFIX)) add(dayOfSession(state, id), id);
  return [...byDay].flatMap(([day, ids]) => [...ids].map(id => [day, id]));
}

/** How many workouts were finished on each day. */
function finishedByDay() {
  const days = [
    ...Object.keys(state.done)
      .filter(id => own(SESS, id))
      .map(id => state.done[id]),
    ...state.runs.filter(run => run.done).map(run => run.date),
  ];
  const byDay = new Map();
  for (const day of days.filter(isPastDay)) byDay.set(day, (byDay.get(day) || 0) + 1);
  return byDay;
}

/** Training time and calories of each day, from workouts, runs and rucks. */
function trainingByDay() {
  const byDay = new Map();
  /** Adds a workout's time and calories to its day. Without a weigh-in only the time counts. */
  const add = (day, seconds, burn) => {
    const total = getOrAdd(byDay, day, () => ({ sec: 0, kcal: 0, n: 0, need: false }));
    total.sec += safeNum(seconds) || 0;
    if (burn.need) {
      total.need = true;
      return;
    }
    total.kcal += safeNum(burn.kcal) || 0;
    total.n++;
  };
  for (const [day, id] of workoutDays()) {
    const burn = workoutBurn(id, day);
    if (burn) add(day, burn.sec, burn);
  }
  for (const run of state.cardio) if (isPastDay(run.date)) add(run.date, run.sec, cardioBurn(run));
  return byDay;
}

/** Every weigh-in and waist measurement of each day. */
function bodyByDay() {
  const byDay = new Map();
  for (const entry of state.body.filter(other => isPastDay(other.date))) {
    const day = getOrAdd(byDay, entry.date, () => ({ bw: [], waist: [] }));
    if (safeNum(entry.bw)) day.bw.push(+entry.bw);
    if (safeNum(entry.waist)) day.waist.push(+entry.waist);
  }
  return byDay;
}

/** Goes through everything logged, once per screen. @returns {Dashboard} */
export function dashData() {
  const done = finishedByDay();
  const train = trainingByDay();
  const body = bodyByDay();
  const otherDays = [...state.tests, ...state.extra].map(({ date }) => date).filter(isPastDay);
  const days = [...done.keys(), ...train.keys(), ...body.keys(), ...otherDays].sort();
  return { done, train, body, first: days[0] ?? null };
}

/** The average of a day's weigh-ins, or null. */
const averageOf = (dashboard, day, measure) => mean(dashboard.body.get(day)?.[measure] ?? []);

const DAY_VALUES = {
  /** The sessions done that day. */
  sessions: (day, { done }) => done.get(day) || 0,
  /** The hours trained that day. */
  time: (day, { train }) => (train.get(day)?.sec ?? 0) / SECONDS_PER_HOUR,
  /** The calories of that day. Null when they can't be worked out, which is not the same as 0. */
  burn: (day, { train }) => {
    const total = train.get(day);
    if (!total) return 0;
    return total.n || !total.need ? total.kcal : null;
  },
  /** The bodyweight in the user's unit. */
  bw: (day, dashboard) => {
    const pounds = averageOf(dashboard, day, 'bw');
    return pounds == null ? null : +showW(pounds);
  },
  /** The waist. */
  waist: (day, dashboard) => averageOf(dashboard, day, 'waist'),
};

/**
 * What one day holds for a metric: sessions, hours, calories, bodyweight in the unit on screen, or waist in inches. Null when
 * it isn't known; 0 when nothing was done.
 * @param {string} metric a key of METRIC
 * @param {string} day
 * @param {Dashboard} dashboard
 */
export const dayVal = (metric, day, dashboard) =>
  own(DAY_VALUES, metric) ? DAY_VALUES[metric](day, dashboard) : null;

/** The average bodyweight of the 7 days up to `day`, in the unit on screen; null without a weigh-in. */
export function bw7(day, dashboard) {
  const week = eachDay(addDays(day, 1 - AVERAGE_DAYS), day);
  const pounds = mean([...week].flatMap(other => dashboard.body.get(other)?.bw ?? []));
  return pounds == null ? null : +showW(pounds);
}

/**
 * How a chart groups its days, and a note when that isn't what the user picked, because of the range.
 * @param {string} metric
 * @param {import('./ranges.js').Range} range
 * @returns {{ g: 'd'|'w'|'m', note: string }}
 */
export function grpFor(metric, range) {
  const picked = state.settings.ui.grp[metric] || METRIC[metric].grp;
  if (range.k === 'wk' && picked !== 'd')
    return { g: 'd', note: 'Showing daily because the range is one week.' };
  if (picked !== 'm' && range.days > LONGEST_WEEKLY_CHART)
    return { g: 'm', note: 'Showing monthly because the range is over two years.' };
  if (picked === 'd' && range.days > LONGEST_DAILY_CHART) {
    const length = range.k === 'yr' ? 'a year' : 'over 3 months';
    return { g: 'w', note: `Showing weekly because the range is ${length}.` };
  }
  return { g: picked, note: '' };
}

/** A waist in inches as the chart shows it: the ratio to height when that's known, else the length on screen. */
function waistValue(inches) {
  if (inches == null) return null;
  const height = heightIn();
  return height ? whtr(inches, height) : +showLen(inches);
}

/**
 * The points of a chart: sums for training, averages over the days logged for the body.
 * @param {string} metric
 * @param {import('./ranges.js').Range} range
 * @param {'d'|'w'|'m'} grouping
 * @param {Dashboard} dashboard
 * @returns {{ v: number|null, n: number, label: string, raw: number[], from: string, to: string }[]} v: the value; n: days
 *   with something logged; raw: every weigh-in of a day, shown behind the average
 */
export function seriesOf(metric, range, grouping, dashboard) {
  const { sum: isSum } = METRIC[metric];
  const isDailyWeight = metric === 'bw' && grouping === 'd';
  /** One point for a group of days: a total, or an average. */
  const valueOf = (values, day) => {
    if (!values.length) return null;
    if (isDailyWeight) return bw7(day, dashboard); // the 7-day average, on days with a weigh-in
    if (isSum) return values.reduce((sum, value) => sum + value, 0);
    return metric === 'waist' ? waistValue(mean(values)) : mean(values);
  };
  return buckets(range, grouping).map(({ from, to, label }) => {
    const values = [...eachDay(from, to)]
      .map(day => dayVal(metric, day, dashboard))
      .filter(value => value != null);
    const logged = isSum ? values.filter(value => value > 0) : values;
    const weighIn = isDailyWeight ? (dashboard.body.get(from)?.bw ?? []) : [];
    return {
      v: safeNum(valueOf(values, from)),
      n: logged.length,
      label,
      raw: weighIn.map(pounds => +showW(pounds)),
      from,
      to,
    };
  });
}

/**
 * The estimated calories of a range.
 * @returns {{ kcal: number, workouts: number, needsWeighIn: boolean }} needsWeighIn: a weigh-in is missing for some workouts
 */
export function burnOver(range, dashboard) {
  const total = { kcal: 0, workouts: 0, needsWeighIn: false };
  for (const day of eachDay(range.from, range.to)) {
    const training = dashboard.train.get(day);
    if (!training) continue;
    total.kcal += training.kcal;
    total.workouts += training.n;
    total.needsWeighIn = total.needsWeighIn || training.need;
  }
  return total;
}

/** The prEvents() inside a range. */
export const eventsIn = (range, events) =>
  events.filter(({ date }) => date >= range.from && date <= range.to);

/** A metric added up over a range. */
export function sumOver(metric, range, dashboard) {
  let sum = 0;
  for (const day of eachDay(range.from, range.to)) sum += dayVal(metric, day, dashboard) || 0;
  return sum;
}

/**
 * The days with a weigh-in or waist measurement in a range, oldest first.
 * @param {{ from: string, to: string }} range
 * @param {Dashboard} dashboard
 * @param {'bw'|'waist'} measure
 * @returns {{ d: string, v: number, lb: number }[]} d: day; v: the day's average in the unit on screen; lb: as stored (pounds
 *   or inches)
 */
export function weighIns(range, dashboard, measure) {
  const show = measure === 'bw' ? showW : showLen;
  return [...eachDay(range.from, range.to)]
    .map(day => ({ d: day, lb: averageOf(dashboard, day, measure) }))
    .filter(entry => entry.lb != null)
    .map(({ d, lb }) => ({ d, v: +show(lb), lb }));
}
