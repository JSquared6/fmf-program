export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** The last moment a JavaScript date can hold. A saved time beyond it is damaged. */
export const LAST_TIME_MS = 8.64e15;

const LONGEST_SHOWN_SECONDS = 1e7; // about 115 days

/**
 * Seconds as "m:ss". Anything that isn't a sane number of seconds (NaN, Infinity, or months) shows a dash, never "NaN:NaN".
 */
export function mmss(seconds) {
  if (seconds == null || !isFinite(seconds) || Math.abs(seconds) > LONGEST_SHOWN_SECONDS)
    return '—';
  const whole = Math.max(0, Math.round(seconds));
  const rest = String(whole % SECONDS_PER_MINUTE).padStart(2, '0');
  return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${rest}`;
}

/**
 * A typed time as seconds: "13:05", "13.05" and "1305" are 13 min 5 s. One or two digits alone are minutes, or seconds
 * when `bareSeconds` is true.
 * @returns {number|null} null when nothing was typed, NaN when it isn't a time
 */
export function parseTime(typed, bareSeconds) {
  const text = String(typed || '').trim();
  if (!text) return null;
  const withColon = text.match(/^(\d{1,3})[:.](\d{1,2})$/);
  if (withColon) return +withColon[1] * SECONDS_PER_MINUTE + +withColon[2];
  if (/^\d{3,4}$/.test(text)) {
    const digits = text.padStart(4, '0');
    return +digits.slice(0, 2) * SECONDS_PER_MINUTE + +digits.slice(2);
  }
  if (/^\d{1,2}$/.test(text)) return bareSeconds ? +text : +text * SECONDS_PER_MINUTE;
  return NaN;
}

/** How long a run or ruck took, as seconds: "42:30", "1:05:00", or "65" (minutes). Null when it isn't a time. */
export function parseDur(typed) {
  const text = String(typed || '').trim();
  const withHours = text.match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
  if (withHours) {
    const [, hours, minutes, seconds] = withHours;
    return +hours * SECONDS_PER_HOUR + +minutes * SECONDS_PER_MINUTE + +seconds;
  }
  const withMinutes = text.match(/^(\d{1,3}):(\d{1,2})$/);
  if (withMinutes) return +withMinutes[1] * SECONDS_PER_MINUTE + +withMinutes[2];
  if (/^\d{1,3}$/.test(text)) return +text * SECONDS_PER_MINUTE;
  return null;
}
