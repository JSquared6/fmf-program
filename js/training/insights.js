import { fmtNum } from '../lib/numbers.js';
import { lengthUnit, weightUnit, showLen, showW } from '../store/units.js';

const LB_STEADY = 1.0,
  IN_STEADY = 0.25; // changes smaller than this count as steady (lb, inches)

export const RECOMP = {
  dd: ['Weight ↓', 'Waist ↓'],
  sd: ['Weight =', 'Waist ↓'],
  uu: ['Weight ↑', 'Waist ↑'],
  us: ['Weight ↑', 'Waist ='],
};

export function recompWords(dw, dwa) {
  const w = Math.abs(dw) < LB_STEADY ? 's' : dw < 0 ? 'd' : 'u',
    a = Math.abs(dwa) < IN_STEADY ? 's' : dwa < 0 ? 'd' : 'u';
  const W = `${fmtNum(Math.abs(+showW(Math.abs(dw))), 1)} ${weightUnit()}`,
    A = `${fmtNum(+showLen(Math.abs(dwa)), 1)} ${lengthUnit()}`;
  const say = {
    dd: [`Weight down ${W}, waist down ${A}.`, "You're losing fat."],
    sd: [`Weight steady, waist down ${A}.`, 'Likely losing fat and keeping muscle.'],
    ud: [`Weight up ${W}, waist down ${A}.`, 'Likely gaining muscle and losing fat.'],
    us: [`Weight up ${W}, waist steady.`, 'Likely gaining muscle.'],
    uu: [`Weight up ${W}, waist up ${A}.`, 'Some of the gain is likely fat.'],
    ds: [`Weight down ${W}, waist steady.`, 'Keep protein up to hold on to muscle.'],
    ss: ['Weight and waist both steady.', 'No change either way over this stretch.'],
    su: [`Weight steady, waist up ${A}.`, 'Worth watching over the next few weeks.'],
    du: [
      `Weight down ${W}, waist up ${A}.`,
      'This mix is often how the tape was placed. Measure at the same spot each time.',
    ],
  }[w + a];
  return { key: w + a, head: say[0], line: say[1] };
}
