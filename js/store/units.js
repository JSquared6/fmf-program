import { finN, r5, trimN } from '../lib/numbers.js';
import { S } from './state.js';

/* Units. Everything is stored in pounds and inches, the book's units. The screen shows lb or kg. */
export const KG = 0.45359237;

export const isKg = () => S.settings.units === 'kg';

export const U = () => (isKg() ? 'kg' : 'lb');

export const LEN = () => (isKg() ? 'cm' : 'in');

export const showW = lb =>
  lb === '' || lb == null || !isFinite(+lb) ? '' : finN(isKg() ? +lb * KG : +lb); // stored lb → shown

export const fromW = v =>
  v === '' || v == null || !isFinite(+v) ? '' : finN(isKg() ? +v / KG : +v); // shown → stored lb (never "Infinity")

export const roundLoad = lb => (isKg() ? Math.round((lb * KG) / 2.5) * 2.5 : r5(lb)); // a worked-out load, plate-friendly

export const atLeast = lb =>
  isKg() ? (Math.ceil((lb * KG) / 2.5 - 1e-6) * 2.5) / KG : Math.ceil(lb / 5 - 1e-6) * 5; // "at least" a load: the next plate-friendly one up

export const fmtW = lb => `${showW(lb)} ${U()}`;

export const fmtLoad = lb => `${trimN(roundLoad(lb))} ${U()}`;

export const showLen = inch =>
  inch === '' || inch == null || !isFinite(+inch) ? '' : trimN(isKg() ? inch * 2.54 : inch);

export const fromLen = v => (v === '' || v == null || !isFinite(+v) ? '' : isKg() ? +v / 2.54 : +v);

// Sensible limits, so a slip of the thumb (0.0001, 99999) can't become a record. Values are in lb / inches / seconds.
export const LIMITS = {
  weight: [0, 2000],
  reps: [0, 1000],
  time: [0, 4 * 3600],
  bw: [50, 700],
  waist: [15, 80],
  cal: [0, 20000],
  macro: [0, 2000],
  height: [48, 96],
};

export const inRange = (v, k) => v >= LIMITS[k][0] && v <= LIMITS[k][1];

export const bookLoad = lb => (isKg() ? `${lb} lb (${Math.round(lb * KG)} kg)` : `${lb} lb`); // the book's fixed loads keep their pounds
