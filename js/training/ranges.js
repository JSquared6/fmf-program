import {
  addDays,
  dayGap,
  eachDay,
  isDay,
  isWeekday,
  mondayOf,
  shortDay,
  today,
} from '../lib/dates.js';
import { SESS, pickup, trackOf } from '../program/sessions.js';
import { DASH_RANGES } from '../store/defaults.js';
import { state } from '../store/state.js';

/* Stretches of time for Progress: "4 weeks", and how a chart cuts them into days, weeks or months. */

/** The words on the range buttons. */
export const RANGE_LBL = {
  wk: 'Week',
  '4w': '4 wk',
  '12w': '12 wk',
  cyc: 'Cycle',
  yr: 'Year',
  all: 'All',
};

/** The ranges inside a sentence. */
export const RANGE_WORDS = {
  wk: 'this week',
  '4w': '4 weeks',
  '12w': '12 weeks',
  cyc: 'this cycle',
  yr: 'a year',
  all: 'all time',
};

/** How many days before today the ranges of a fixed length start. */
const DAYS_BACK = { '4w': 27, '12w': 83, yr: 364 };
const DAYS_PER_WEEK = 7;
const LAST_CYCLE = 'c7';
const MOST_WEEKS = 600; // so a damaged date can't make an endless chart
const MOST_MONTHS = 200;
const YEAR_LENGTH = 4; // "YYYY"
const MONTH_LENGTH = 7; // "YYYY-MM"
const DECEMBER = 12;

/**
 * @typedef {{ k: string, from: string, to: string, days: number, note: string }} Range
 *   k: which button; note: said on screen when the app picked something by itself
 */

/** The first day a session of a track was finished, or undefined. */
const firstDoneDay = track =>
  track.ids
    .map(id => state.done[id])
    .filter(day => isDay(day) && day <= today())
    .sort()[0];

/** Where the range of the current cycle starts: { from, note }. */
function cycleStart() {
  const next = pickup();
  const track = trackOf(next ? SESS[next].track : LAST_CYCLE);
  const from = firstDoneDay(track);
  if (from) return { from, note: '' };
  return {
    from: addDays(today(), -DAYS_BACK['4w']),
    note: `${track.name} hasn't started yet, so this shows 4 weeks.`,
  };
}

/**
 * The days a range button stands for, up to today.
 * @param {string} key one of DASH_RANGES; anything else means 4 weeks
 * @param {{ first: string|null }} dashboard from dashData(): `first` is the first day with anything logged
 * @returns {Range}
 */
export function rangeOf(key, dashboard) {
  const to = today();
  const k = DASH_RANGES.includes(key) ? key : '4w';
  let start = { from: addDays(to, -(DAYS_BACK[k] ?? DAYS_BACK['4w'])), note: '' };
  if (k === 'wk') start = { from: mondayOf(to), note: '' };
  if (k === 'cyc') start = cycleStart();
  if (k === 'all' && dashboard.first && dashboard.first < to)
    start = { from: dashboard.first, note: '' };
  return { k, from: start.from, to, days: dayGap(start.from, to) + 1, note: start.note };
}

/** The later of two days. */
const later = (one, two) => (one > two ? one : two);

/** The earlier of two days. */
const earlier = (one, two) => (one < two ? one : two);

/** The weeks in a range, from Monday. The first and the last may be cut short. */
function weekBuckets(range) {
  const weeks = [];
  let monday = mondayOf(range.from);
  while (monday <= range.to && weeks.length < MOST_WEEKS) {
    const sunday = addDays(monday, DAYS_PER_WEEK - 1);
    weeks.push({
      from: later(monday, range.from),
      to: earlier(sunday, range.to),
      label: shortDay(monday),
    });
    monday = addDays(monday, DAYS_PER_WEEK);
  }
  return weeks;
}

/** The first day of the month after the one that starts on `day`. */
function nextMonth(day) {
  const [year, month] = day.split('-').map(Number);
  return month === DECEMBER
    ? `${year + 1}-01-01`
    : `${year}-${String(month + 1).padStart(2, '0')}-01`;
}

/** The months in a range. The name has the year when the range goes past New Year. */
function monthBuckets(range) {
  const spansYears = range.from.slice(0, YEAR_LENGTH) !== range.to.slice(0, YEAR_LENGTH);
  /** @type {Intl.DateTimeFormatOptions} */
  const style = spansYears ? { month: 'short', year: '2-digit' } : { month: 'short' };
  const months = [];
  let first = range.from.slice(0, MONTH_LENGTH) + '-01';
  while (first <= range.to && months.length < MOST_MONTHS) {
    const next = nextMonth(first);
    months.push({
      from: later(first, range.from),
      to: earlier(addDays(next, -1), range.to),
      label: new Date(first + 'T00:00:00').toLocaleDateString('en-US', style),
    });
    first = next;
  }
  return months;
}

/**
 * Cuts a range into days ('d'), weeks from Monday to Sunday ('w') or months ('m').
 * @param {{ from: string, to: string }} range
 * @param {'d'|'w'|'m'} grouping
 * @returns {{ from: string, to: string, label: string }[]}
 */
export function buckets(range, grouping) {
  if (grouping === 'd')
    return [...eachDay(range.from, range.to)].map(day => ({
      from: day,
      to: day,
      label: shortDay(day),
    }));
  return grouping === 'w' ? weekBuckets(range) : monthBuckets(range);
}

/** How many days from Monday to Friday a range has: the planned training days. */
export const weekdays = range => [...eachDay(range.from, range.to)].filter(isWeekday).length;

/** A range's length in weeks, at least one. */
export const weeksIn = range => Math.max(1, range.days / DAYS_PER_WEEK);
