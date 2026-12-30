import { DAY_MS } from './time.js';

// Every day in the app is text, "YYYY-MM-DD", in the phone's own time zone. Days sort and compare as text.

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_LENGTH = 10; // "YYYY-MM-DD"
const YEAR_LENGTH = 4;
const DAYS_PER_WEEK = 7;
const SATURDAY = 6; // as Date.getDay() counts: 0 is Sunday
const LONGEST_WALK_DAYS = 4000; // eachDay() stops here, so a damaged date can't loop for ever

/** A Date object as "YYYY-MM-DD", in the phone's time zone. */
export function dayText(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

/** "YYYY-MM-DD" as a Date object at midnight, `offset` days later. */
function dateOf(day, offset = 0) {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  return new Date(year, month - 1, dayOfMonth + offset);
}

/** Today, "YYYY-MM-DD". */
export const today = () => dayText(new Date());

/** True for text shaped like a day. It may still not exist (2026-02-31): isDay() checks that. */
export const looksLikeDay = value => typeof value === 'string' && DAY_PATTERN.test(value);

/** True for a real calendar day, no more than a year ahead. Every saved date must pass this. */
export function isDay(value) {
  if (!looksLikeDay(value) || isNaN(Date.parse(value))) return false;
  if (new Date(value).toISOString().slice(0, DAY_LENGTH) !== value) return false;
  const inOneYear = new Date();
  inOneYear.setFullYear(inOneYear.getFullYear() + 1);
  return value <= dayText(inOneYear);
}

/** A date typed into a form: blank means today; anything that isn't a real day is refused (null). */
export function formDay(typed) {
  const text = String(typed || '').trim();
  if (!text) return today();
  return isDay(text) ? text : null;
}

/** A day as people read it, in the phone's language: "Dec 30, 2026". Blank when it isn't a day. */
export function fmtDate(day) {
  if (!looksLikeDay(day)) return '';
  return dateOf(day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** The day `count` days after `day` (before it when negative). */
export const addDays = (day, count) => dayText(dateOf(day, count));

/** Days since 1970 as a whole number, so days can be subtracted. */
export function dayNum(day) {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, dayOfMonth) / DAY_MS);
}

/** How many days from `from` to `to`. */
export const dayGap = (from, to) => dayNum(to) - dayNum(from);

/** The Monday of the week that holds `day`. */
export function mondayOf(day) {
  const daysSinceMonday = (dateOf(day).getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return addDays(day, -daysSinceMonday);
}

/** A day without its year: "Dec 30". */
export const shortDay = day =>
  dateOf(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** True from Monday to Friday. */
export function isWeekday(day) {
  const weekday = dateOf(day).getDay();
  return weekday > 0 && weekday < SATURDAY;
}

/** Every day from `from` to `to`, both included. */
export function* eachDay(from, to) {
  let day = from;
  for (let count = 0; day <= to && count < LONGEST_WALK_DAYS; count++) {
    yield day;
    day = addDays(day, 1);
  }
}

/** Whole days since `day`; Infinity when it isn't a day (nothing done yet). */
export const daysSince = day =>
  isDay(day) ? Math.floor((Date.now() - dateOf(day).getTime()) / DAY_MS) : Infinity;

const OLDEST_PERSON = 130;

/** Someone's age in whole years, from their birthday; null when that isn't a day, or can't be a birthday. */
export function ageFrom(birthday) {
  if (!isDay(birthday)) return null;
  const now = today();
  const years = +now.slice(0, YEAR_LENGTH) - +birthday.slice(0, YEAR_LENGTH);
  const hadBirthday = now.slice(YEAR_LENGTH) >= birthday.slice(YEAR_LENGTH);
  const age = hadBirthday ? years : years - 1;
  return age >= 0 && age < OLDEST_PERSON ? age : null;
}
