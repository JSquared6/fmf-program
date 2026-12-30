import { LAST_TIME_MS } from '../lib/time.js';

// Small checks for values read from a saved copy or a backup file. Nothing in such a file is trusted.

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** True for a real number from `low` to `high`. Text that looks like a number doesn't count. */
export const isNumberIn = (value, low, high) =>
  typeof value === 'number' && isFinite(value) && value >= low && value <= high;

/** True for a plain token, as uid() makes. Ids end up in links and attributes, so nothing else is allowed. */
export const isIdText = value => ID_PATTERN.test(String(value));

/** An id that is also not the name of something every object has ("constructor", "toString"). */
export const isSafeId = value => isIdText(value) && !(String(value) in Object.prototype);

/** True for a moment (milliseconds since 1970), such as a record's last-changed time `u`. */
export const isMoment = value =>
  typeof value === 'number' && isFinite(value) && value >= 1 && value < LAST_TIME_MS;

/** The value when it's true or false, otherwise `fallback`. */
export const flagOr = (value, fallback) => (typeof value === 'boolean' ? value : fallback);

/** The value when it's one of `allowed`, otherwise `fallback`. */
export const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

/** The value when it's a whole number from `low` to `high`, otherwise `fallback`. */
export const wholeOr = (value, low, high, fallback) =>
  Number.isInteger(value) && value >= low && value <= high ? value : fallback;

/** A copy of `map` with only the entries that pass `keep(key, value)`. An empty map when it isn't one. */
export function keepEntries(map, keep) {
  const kept = {};
  if (!map || typeof map !== 'object' || Array.isArray(map)) return kept;
  for (const [key, value] of Object.entries(map)) if (keep(key, value)) kept[key] = value;
  return kept;
}
