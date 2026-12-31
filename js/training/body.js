import { addDays, dayGap, dayNum, today } from '../lib/dates.js';
import { fmtNum, mean, safeNum } from '../lib/numbers.js';
import { state } from '../store/state.js';
import { isKg, KG_PER_LB, weightUnit } from '../store/units.js';
import { weighIns } from './progress-data.js';

const DAYS_PER_WEEK = 7;
const RATE_DAYS = 21; // the weekly change is worked out over the last three weeks
const RATE_WEIGH_INS = 3;
const RATE_SPAN_DAYS = 14;
const TREND_DAYS = 14; // the smoothed line moves most of the way to a new weight in about this many days

/** The newest check-in with this measurement ('bw' or 'waist'), or null. */
export const lastOf = measure =>
  state.body
    .filter(entry => entry[measure])
    .sort((one, two) => two.date.localeCompare(one.date))[0] || null;

/** The slope of a straight line through the points (least squares), or null. */
function slope(points) {
  if (points.length < 2) return null;
  const meanX = mean(points.map(point => point.x));
  const meanY = mean(points.map(point => point.y));
  const rise = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0);
  const run = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
  return run ? safeNum(rise / run) : null;
}

/** Pounds a week over the last 3 weeks, or null until there are 3 weigh-ins at least 2 weeks apart. */
export function weightRate(dashboard) {
  const range = { from: addDays(today(), 1 - RATE_DAYS), to: today() };
  const entries = weighIns(range, dashboard, 'bw');
  if (entries.length < RATE_WEIGH_INS) return null;
  if (dayGap(entries[0].d, entries[entries.length - 1].d) < RATE_SPAN_DAYS) return null;
  const perDay = slope(entries.map(entry => ({ x: dayNum(entry.d), y: entry.lb })));
  return perDay == null ? null : perDay * DAYS_PER_WEEK;
}

/** Pounds a week in words: "Down 0.8 lb a week". */
export function rateWords(pounds) {
  if (pounds == null) return '';
  const change = +fmtNum(isKg() ? pounds * KG_PER_LB : pounds, 1);
  if (!change) return 'Holding steady';
  return `${change < 0 ? 'Down' : 'Up'} ${Math.abs(change)} ${weightUnit()} a week`;
}

/**
 * The smoothed line: each weigh-in pulls it part of the way, more after a longer gap, so one odd day barely moves it.
 * @param {{ d: string, v: number }[]} entries oldest first
 * @returns {{ d: string, v: number, t: number }[]} t: the smoothed value
 */
export function trendOf(entries) {
  let trend = null;
  let previousDay = null;
  return entries.map(entry => {
    if (trend == null) trend = entry.v;
    else {
      const pull = 1 - Math.exp(-dayGap(previousDay, entry.d) / TREND_DAYS);
      trend += pull * (entry.v - trend);
    }
    previousDay = entry.d;
    return { ...entry, t: trend };
  });
}

/** The newest check-in, or null. */
export const lastBody = () =>
  [...state.body].sort((one, two) => two.date.localeCompare(one.date))[0] || null;
