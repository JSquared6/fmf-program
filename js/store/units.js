import { finN, roundTo5, trimN } from '../lib/numbers.js';
import { SECONDS_PER_HOUR } from '../lib/time.js';
import { state } from './state.js';

/* Units. Everything is stored in pounds and inches, the book's units. Screens show pounds and inches, or kilograms and
   centimetres. Convert only here: show… for the screen, from… for what was typed. */

/** Kilograms in one pound. */
export const KG_PER_LB = 0.45359237;
/** Centimetres in one inch. */
export const CM_PER_INCH = 2.54;
/** Inches in one foot. */
export const INCHES_PER_FOOT = 12;
/** Kilometres in one mile. */
export const KM_PER_MILE = 1.609344;

const KG_STEP = 2.5; // the smallest jump with a pair of 1.25 kg plates
const LB_STEP = 5;
const ROUNDING_SLACK = 1e-6; // so 100.0000001 doesn't round up to the next plate

/** True when the user chose kilograms. */
export const isKg = () => state.settings.units === 'kg';

/** The weight unit on screen: "kg" or "lb". */
export const weightUnit = () => (isKg() ? 'kg' : 'lb');

/** The length unit on screen: "cm" or "in". */
export const lengthUnit = () => (isKg() ? 'cm' : 'in');

/** True when there is no number. */
const isBlank = value => value === '' || value == null || !isFinite(+value);

/** Stored pounds as the number shown on screen. Blank stays blank. */
export const showW = pounds =>
  isBlank(pounds) ? '' : finN(isKg() ? +pounds * KG_PER_LB : +pounds);

/** A weight typed on screen as stored pounds. Blank stays blank, and it's never "Infinity". */
export const fromW = typed => (isBlank(typed) ? '' : finN(isKg() ? +typed / KG_PER_LB : +typed));

/** A worked-out load rounded to what fits on a bar, in the unit on screen: 5 lb or 2.5 kg steps. */
export const roundLoad = pounds =>
  isKg() ? Math.round((pounds * KG_PER_LB) / KG_STEP) * KG_STEP : roundTo5(pounds);

/** "At least" a load: the next one up that fits on a bar, in pounds. */
export const atLeast = pounds =>
  isKg()
    ? (Math.ceil((pounds * KG_PER_LB) / KG_STEP - ROUNDING_SLACK) * KG_STEP) / KG_PER_LB
    : Math.ceil(pounds / LB_STEP - ROUNDING_SLACK) * LB_STEP;

/** A logged weight with its unit: "102.5 kg". */
export const fmtW = pounds => `${showW(pounds)} ${weightUnit()}`;

/** A worked-out load with its unit, rounded to what fits on a bar: "105 kg". */
export const fmtLoad = pounds => `${trimN(roundLoad(pounds))} ${weightUnit()}`;

/** Stored inches as the number shown on screen. */
export const showLen = inches =>
  isBlank(inches) ? '' : trimN(isKg() ? inches * CM_PER_INCH : inches);

/** A length typed on screen as stored inches. */
export function fromLen(typed) {
  if (isBlank(typed)) return '';
  return isKg() ? +typed / CM_PER_INCH : +typed;
}

/** Lowest and highest value taken from a form, so a slip of the thumb can't become a record. Pounds, inches, seconds. */
export const LIMITS = {
  weight: [0, 2000],
  reps: [0, 1000],
  time: [0, 4 * SECONDS_PER_HOUR],
  bw: [50, 700],
  waist: [15, 80],
  cal: [0, 20000],
  macro: [0, 2000],
  height: [48, 96],
};

/** True when `value` is inside the limits named `limit`. */
export const inRange = (value, limit) => value >= LIMITS[limit][0] && value <= LIMITS[limit][1];

/** One of the book's fixed loads: it keeps its pounds, with the kilograms after it. */
export const bookLoad = pounds =>
  isKg() ? `${pounds} lb (${Math.round(pounds * KG_PER_LB)} kg)` : `${pounds} lb`;
