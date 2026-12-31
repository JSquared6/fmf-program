import { roundTo5, safeNum } from '../lib/numbers.js';
import { mmss } from '../lib/time.js';
import { TESTS, TIER_NAMES } from '../program/standards.js';
import { state } from '../store/state.js';
import { CM_PER_INCH, fmtLoad, fmtW, INCHES_PER_FOOT, inRange, isKg } from '../store/units.js';
import { bodyweight, latest } from './results.js';

const ROUNDING_SLACK = 1e-9; // so a result that is exact on paper isn't pushed over by the computer's arithmetic
const TOP_TIER = 2; // the place of Force Multiplier in TIER_NAMES

/** The user's height in inches, or null. It's asked once and kept in the profile. */
export const heightIn = () => {
  const height = +state.profile.height;
  return height && inRange(height, 'height') ? height : null;
};

/** The broad jump target for a height: the multiple × height, rounded UP to the next half inch. */
const jumpTarget = (multiple, height) => Math.ceil(multiple * height * 2 - ROUNDING_SLACK) / 2;

/** The tiers for men or for women. */
const bracketTiers = (test, bracket) => test.tiers[bracket === 'F' ? 'F' : 'M'];

/**
 * The three tier lines of a test, in its own unit (pounds, seconds, inches, reps). Null for a test without tiers, and when a
 * lift needs a bodyweight, or the jump a height, that isn't there yet.
 */
function tierLines(type, bracket) {
  const test = TESTS[type];
  if (!test || !test.tiers) return null;
  const tiers = bracketTiers(test, bracket);
  if (test.bwx) {
    const pounds = bodyweight();
    return pounds ? tiers.map(multiple => roundTo5(pounds * multiple)) : null;
  }
  if (test.htx) {
    const height = heightIn();
    return height ? tiers.map(multiple => jumpTarget(multiple, height)) : null;
  }
  return tiers;
}

/** The highest tier a result reaches (0, 1 or 2), -1 below Ready, or null when there's nothing to compare. */
export function tierOf(type, value, bracket) {
  const test = TESTS[type];
  const lines = tierLines(type, bracket);
  if (!lines || value == null || !isFinite(+value)) return null;
  /** True when the result reaches a tier. In a test for time, less is better. */
  const reaches = (line, tier) => {
    if (!test.lower) return +value >= line;
    return test.under && tier === TOP_TIER ? +value < line : +value <= line;
  };
  return lines.map(reaches).lastIndexOf(true);
}

/** One tier's line as text: the book's wording, or the number in the test's unit. */
function tierLineText(type, lines, tier) {
  const test = TESTS[type];
  if (test.txt) return test.txt[tier];
  return test.unit === 'lb' ? fmtLoad(lines[tier]) : fmtVal(type, lines[tier]);
}

/** One line for a test: the tier reached and the next one to chase, in the book's words. */
export function tierText(type, bracket, value) {
  const test = TESTS[type];
  if (!test || !test.tiers) return '';
  const lines = tierLines(type, bracket);
  const proven = bracketTiers(test, bracket)[1];
  if (!lines)
    return test.bwx
      ? `Proven ${proven}× bodyweight · log a weigh-in`
      : `Proven ${proven}× height · add your height`;
  /** What a tier takes, in words. */
  const show = tier => tierLineText(type, lines, tier);
  const reached = value == null ? null : tierOf(type, value, bracket);
  if (reached == null) return `Ready ${show(0)} · Proven ${show(1)}`;
  if (reached === TOP_TIER) return `${TIER_NAMES[TOP_TIER]} ✓`;
  if (reached < 0) return `Next: Ready ${show(0)}`;
  return `${TIER_NAMES[reached]} ✓ · next ${TIER_NAMES[reached + 1]} ${show(reached + 1)}`;
}

/* Waist-to-height ratio. The bands follow the Air Force fitness test's scoring chart: 0.49 or under earns full points, 0.55 is
   the high-risk line. */
const TOP_SCORE_BELOW = 0.5;
const HIGH_RISK_FROM = 0.55;
const LARGEST_RATIO = 2;
const HUNDREDTHS = 100;

/** Waist ÷ height, cut (not rounded) to 2 decimals, as the Air Force reads it. Null when it can't be real. */
export function whtr(waist, height) {
  if (!(+waist > 0) || !(+height > 0)) return null;
  const ratio = Math.floor((+waist / +height) * HUNDREDTHS + ROUNDING_SLACK) / HUNDREDTHS;
  return isFinite(ratio) && ratio > 0 && ratio < LARGEST_RATIO ? ratio : null;
}

/** What a waist-to-height ratio means, in words. */
export function whtrBand(ratio) {
  if (ratio == null) return '';
  if (ratio < TOP_SCORE_BELOW) return 'Under 0.50 · top score';
  return ratio < HIGH_RISK_FROM ? '0.50 to 0.54' : '0.55 or more · Air Force high-risk line';
}

/** A ratio as text with two decimals, or a dash. */
export const fmtRatio = ratio => (ratio == null ? '—' : ratio.toFixed(2));

/** Inches as feet and inches, to the half inch: "7 ft 6.5 in". */
function feetAndInches(total) {
  const feet = Math.floor(total / INCHES_PER_FOOT);
  const inches = Math.round((total - feet * INCHES_PER_FOOT) * 2) / 2;
  return inches === INCHES_PER_FOOT ? `${feet + 1} ft 0 in` : `${feet} ft ${inches} in`;
}

/** A test result as text, in its unit and the user's: "13:05", "225 lb", "7 ft 6 in", "42". */
export function fmtVal(type, value) {
  if (value == null || value === '') return '—';
  switch (TESTS[type].unit) {
    case 'time':
      return mmss(value);
    case 'in':
      return isKg() ? `${Math.round(value * CM_PER_INCH)} cm` : feetAndInches(value);
    case 'lb':
      return fmtW(value);
    default:
      return `${value}`;
  }
}

const MAIN_LIFTS = {
  squat: 'Back squat',
  bench: 'Bench press',
  dead: 'Deadlift',
  hex: 'Hex bar deadlift',
};

/**
 * The main lifts as multiples of bodyweight, against the Proven tier. Empty without a weigh-in.
 * @returns {{ k: string, label: string, x: number, target: number|null, date: string }[]} x: the multiple; target: null for a
 *   lift without tiers (deadlift)
 */
export function strengthRows() {
  const pounds = bodyweight();
  if (!pounds) return [];
  const rows = Object.entries(MAIN_LIFTS).map(([lift, label]) => {
    const test = latest(lift);
    const multiple = test ? safeNum(+test.value / pounds) : null;
    if (multiple == null) return null;
    const x = Math.round(multiple * HUNDREDTHS) / HUNDREDTHS;
    const tiers = TESTS[lift].tiers && bracketTiers(TESTS[lift], state.settings.bracket);
    return { k: lift, label, x, target: tiers ? tiers[1] : null, date: test.date };
  });
  return rows.filter(Boolean);
}
