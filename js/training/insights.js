import { fmtNum } from '../lib/numbers.js';
import { plural } from '../lib/words.js';
import { lengthUnit, showLen, showW, weightUnit } from '../store/units.js';

// Smaller changes than these count as steady.
const STEADY_POUNDS = 1.0;
const STEADY_INCHES = 0.25;

/** Weigh-ins in a range before Progress says anything about the trend. */
export const ENOUGH_WEIGH_INS = 3;

/** The labels of the four usual combinations. The two letters: weight, then waist: d (down), s (steady), u (up). */
export const RECOMP = {
  dd: ['Weight ↓', 'Waist ↓'],
  sd: ['Weight =', 'Waist ↓'],
  uu: ['Weight ↑', 'Waist ↑'],
  us: ['Weight ↑', 'Waist ='],
};

/** 'd' (down), 's' (steady) or 'u' (up). */
function direction(change, steady) {
  if (Math.abs(change) < steady) return 's';
  return change < 0 ? 'd' : 'u';
}

/** "Log 2 more weigh-ins to see a trend", for a range with too few. */
export const moreWeighIns = count =>
  `Log ${plural(ENOUGH_WEIGH_INS - count, 'more weigh-in')} to see a trend`;

/**
 * What a change in weight and waist together says.
 * @param {number} pounds
 * @param {number} inches
 * @returns {{ key: string, head: string, line: string }} key: as in RECOMP
 */
export function recompWords(pounds, inches) {
  const key = direction(pounds, STEADY_POUNDS) + direction(inches, STEADY_INCHES);
  const weight = `${fmtNum(+showW(Math.abs(pounds)), 1)} ${weightUnit()}`;
  const waist = `${fmtNum(+showLen(Math.abs(inches)), 1)} ${lengthUnit()}`;
  const [head, line] = {
    dd: [`Weight down ${weight}, waist down ${waist}.`, "You're losing fat."],
    sd: [`Weight steady, waist down ${waist}.`, 'Likely losing fat and keeping muscle.'],
    ud: [`Weight up ${weight}, waist down ${waist}.`, 'Likely gaining muscle and losing fat.'],
    us: [`Weight up ${weight}, waist steady.`, 'Likely gaining muscle.'],
    uu: [`Weight up ${weight}, waist up ${waist}.`, 'Some of the gain is likely fat.'],
    ds: [`Weight down ${weight}, waist steady.`, 'Keep protein up to hold on to muscle.'],
    ss: ['Weight and waist both steady.', 'No change either way over this stretch.'],
    su: [`Weight steady, waist up ${waist}.`, 'Worth watching over the next few weeks.'],
    du: [
      `Weight down ${weight}, waist up ${waist}.`,
      'This mix is often how the tape was placed. Measure at the same spot each time.',
    ],
  }[key];
  return { key, head, line };
}
