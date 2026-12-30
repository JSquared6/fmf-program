import { r5 } from '../lib/numbers.js';
import { mmss } from '../lib/time.js';
import { TESTS, TIER_NAMES } from '../program/standards.js';
import { state } from '../store/state.js';
import { fmtLoad, fmtW, inRange, isKg } from '../store/units.js';
import { bw } from './results.js';

// The user's height in inches, or null. Height (v1.8.0) is asked once and kept in the profile.
export const heightIn = () => {
  const h = +state.profile.height;
  return h && inRange(h, 'height') ? h : null;
};

// Broad jump target for a height: the multiple × height, rounded UP to the next half inch (Jon, 2026-12-06).
const jumpTarget = (mult, h) => Math.ceil(mult * h * 2 - 1e-9) / 2;

// The three tier lines for a test, in the test's own unit (lb, seconds, inches, reps), or null when a lift needs
// a bodyweight or the jump needs a height that isn't logged yet.
function tierLines(type, br) {
  const t = TESTS[type];
  if (!t || !t.tiers) return null;
  const m = t.tiers[br === 'F' ? 'F' : 'M'];
  if (t.bwx) {
    const b = bw();
    return b ? m.map(x => r5(b * x)) : null;
  }
  if (t.htx) {
    const h = heightIn();
    return h ? m.map(x => jumpTarget(x, h)) : null;
  }
  return m;
}

// The highest tier a result reaches (0, 1 or 2), or -1 below Ready, or null when there's nothing to compare.
export function tierOf(type, value, br) {
  const t = TESTS[type],
    L = tierLines(type, br);
  if (!L || value == null || !isFinite(+value)) return null;
  let got = -1;
  const v = +value;
  L.forEach((x, i) => {
    if (t.lower ? (t.under && i === 2 ? v < x : v <= x) : v >= x) got = i;
  });
  return got;
}

// One line for a tile: the tier reached and the next one to chase, in the book's words.
export function tierText(type, br, value) {
  const t = TESTS[type],
    L = tierLines(type, br);
  if (!t || !t.tiers) return '';
  const m = t.tiers[br === 'F' ? 'F' : 'M'];
  if (!L)
    return t.bwx
      ? `Proven ${m[1]}× bodyweight · log a weigh-in`
      : t.htx
        ? `Proven ${m[1]}× height · add your height`
        : '';
  const show = i =>
    t.txt
      ? t.txt[i]
      : t.unit === 'time'
        ? mmss(L[i])
        : t.unit === 'in'
          ? fmtVal(type, L[i])
          : t.unit === 'lb'
            ? fmtLoad(L[i])
            : String(L[i]);
  const got = value == null ? null : tierOf(type, value, br);
  if (got == null) return `Ready ${show(0)} · Proven ${show(1)}`;
  if (got === 2) return `${TIER_NAMES[2]} ✓`;
  if (got < 0) return `Next: Ready ${show(0)}`;
  return `${TIER_NAMES[got]} ✓ · next ${TIER_NAMES[got + 1]} ${show(got + 1)}`;
}

/* Waist-to-height ratio (v1.8.0): waist ÷ height, cut (not rounded) to 2 decimals, as the Air Force reads it.
   Bands follow the Air Force PFRA scoring chart: 0.49 or under earns full points, 0.55 is the high-risk line. No points are shown. */
export function whtr(waist, h) {
  if (!(+waist > 0) || !(+h > 0)) return null;
  const r = Math.floor((+waist / +h) * 100 + 1e-9) / 100;
  return isFinite(r) && r > 0 && r < 2 ? r : null;
}

export function whtrBand(r) {
  if (r == null) return '';
  return r < 0.5
    ? 'Under 0.50 · top score'
    : r < 0.55
      ? '0.50 to 0.54'
      : '0.55 or more · Air Force high-risk line';
}

export const fmtRatio = r => (r == null ? '—' : r.toFixed(2));

export function fmtVal(type, v) {
  const t = TESTS[type];
  if (v == null || v === '') return '—';
  if (t.unit === 'time') return mmss(v);
  if (t.unit === 'in' && isKg()) return `${Math.round(v * 2.54)} cm`;
  if (t.unit === 'in') {
    const ft = Math.floor(v / 12),
      inch = Math.round((v - ft * 12) * 2) / 2;
    return inch === 12 ? `${ft + 1} ft 0 in` : `${ft} ft ${inch} in`;
  }
  if (t.unit === 'lb') return fmtW(v);
  return `${v}`;
}
