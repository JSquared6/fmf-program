const POUND_STEP = 5; // the smallest jump with a pair of 2.5 lb plates
const LARGEST_SHOWN = 1e12; // anything bigger is a mistake, not a result

const DECIMAL_BASE = 10; // numbers are written in tens

/** 1, 10, 100, … or 0.1, 0.01, … */
export const powerOfTen = exponent => DECIMAL_BASE ** exponent;

/** Rounds to a number of decimals. */
export function roundTo(number, decimals) {
  const scale = powerOfTen(decimals);
  return Math.round(number * scale) / scale;
}

/** The whole number a text starts with: 12 from "12 reps". NaN when it starts with none. */
export const wholeNumberIn = text => parseInt(text, DECIMAL_BASE);

/** Rounds to the nearest 5 (pounds). */
export const roundTo5 = number => Math.round(number / POUND_STEP) * POUND_STEP;

/** A number as text with at most two decimals and no trailing zeros: 2.50 becomes "2.5". */
export const trimN = number => String(+(+number).toFixed(2));

/** Like trimN, but blank when the number overflowed (never "Infinity"). */
export const finN = number => (isFinite(number) ? trimN(number) : '');

/** What was typed into a number box, with a decimal point where the phone's keyboard gives a comma. */
export const typedNumber = text =>
  String(text || '')
    .trim()
    .replace(',', '.');

/** One path for every computed number: a real, finite number, or null (shown as a dash). */
export const safeNum = value =>
  typeof value === 'number' && isFinite(value) && Math.abs(value) < LARGEST_SHOWN ? value : null;

/**
 * A computed number as people read it: "1,250", or "72.5" with `decimals` of 1. A dash when there is no real number.
 */
export function fmtNum(value, decimals = 0) {
  const number = safeNum(value);
  if (number == null) return '—';
  if (!decimals) return Math.round(number).toLocaleString('en-US');
  return roundTo(number, decimals).toFixed(decimals);
}

/** The average of a list of numbers, or null for an empty list. */
export const mean = numbers =>
  numbers.length ? numbers.reduce((sum, number) => sum + number, 0) / numbers.length : null;
