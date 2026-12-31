import { parseTime, SECONDS_PER_MINUTE } from '../lib/time.js';
import { bookLoad } from '../store/units.js';

/**
 * The Phantoms Combine. Events: run (both 800m runs), dl (hex bar deadlift), carry (carry medley), pp (kettlebell push
 * press), gu (sandbag get-ups), pu (pull-ups).
 * - `LB`: loads in pounds by bracket
 * - `BANDS`: the line for 6, 5, 4, 3, 2 and 1 points. Runs and carries are seconds, and have to be under the line
 * - `BLOCKS`: the 45-minute clock, in seconds from the start
 */
export const CB = {
  LB: { M: { dl: 225, kb: 53, bag: 60 }, F: { dl: 155, kb: 35, bag: 40 } },
  BANDS: {
    M: {
      run: [360, 396, 432, 468, 504, 540],
      dl: [30, 25, 20, 16, 12, 8],
      carry: [100, 130, 160, 190, 220, 250],
      pp: [28, 24, 20, 16, 12, 8],
      gu: [28, 24, 20, 16, 12, 8],
      pu: [25, 21, 17, 12, 8, 3],
    },
    F: {
      run: [450, 480, 510, 540, 570, 600],
      dl: [30, 25, 20, 16, 12, 8],
      carry: [125, 160, 195, 230, 265, 300],
      pp: [28, 24, 20, 16, 12, 8],
      gu: [28, 24, 20, 16, 12, 8],
      pu: [12, 10, 8, 5, 3, 1],
    },
  },
  TYPES: { run: 'time', dl: 'reps', carry: 'time', pp: 'reps', gu: 'reps', pu: 'reps' },
  BLOCKS: [
    { at: 0, len: 600, name: 'Warm-up', ev: 'General warm-up and practice reps' },
    { at: 600, len: 300, name: 'Block 1', ev: '800m run' },
    { at: 900, len: 300, name: 'Block 2', ev: 'Hex bar deadlift' },
    { at: 1200, len: 300, name: 'Block 3', ev: 'Carry medley' },
    { at: 1500, len: 300, name: 'Block 4', ev: 'Double-kettlebell push press' },
    { at: 1800, len: 300, name: 'Block 5', ev: 'Sandbag get-ups' },
    { at: 2100, len: 300, name: 'Block 6', ev: 'Pull-ups' },
    { at: 2400, len: 300, name: 'Block 7', ev: '800m run' },
  ],
};

const MOST_POINTS = 6; // per event

/** How long the whole test takes, in seconds. */
export const COMBINE_SECONDS = 45 * SECONDS_PER_MINUTE;

/** Which block of the clock runs at a moment, as its place in CB.BLOCKS; -1 before the start and after the end. */
export const blockAt = seconds =>
  CB.BLOCKS.findIndex(({ at, len }) => seconds >= at && seconds < at + len);

/** The best possible score. */
export const COMBINE_MAX = Object.keys(CB.TYPES).length * MOST_POINTS;

/** Points for one event, 0 to 6, or null when it has no result yet. */
function cbPoints(event, value, bracket) {
  if (value === null || value === undefined || value === '' || Number.isNaN(value)) return null;
  const lines = CB.BANDS[bracket][event];
  const isTime = CB.TYPES[event] === 'time';
  const reached = lines.findIndex(line => (isTime ? value < line : value >= line));
  return reached < 0 ? 0 : MOST_POINTS - reached;
}

/** A typed count of reps: a whole number from 0, or null. */
const typedReps = value =>
  value === '' || value == null || isNaN(+value) ? null : Math.max(0, Math.floor(+value));

/** Both 800m runs together, in seconds, or null until both are in. */
function runTotal(fields) {
  const first = parseTime(fields.r1);
  const second = parseTime(fields.r2);
  return first && second ? first + second : null; // a time that can't be read is NaN, which counts as missing
}

/**
 * Scores a Phantoms Combine.
 * @param {Record<string, string>} fields what was typed: r1 and r2 (800m runs), dl, carry, pp, gu, pu
 * @param {string} bracket 'M' or 'F'
 * @returns {{ p: Record<string, number|null>, tot: number, vals: Record<string, number|null> }} points per event, the
 *   total, and the results as numbers
 */
export function cbScore(fields, bracket) {
  const vals = {
    run: runTotal(fields),
    dl: typedReps(fields.dl),
    carry: parseTime(fields.carry),
    pp: typedReps(fields.pp),
    gu: typedReps(fields.gu),
    pu: typedReps(fields.pu),
  };
  /** @type {Record<string, number|null>} */
  const points = {};
  for (const event of Object.keys(CB.TYPES)) points[event] = cbPoints(event, vals[event], bracket);
  const total = Object.values(points).reduce((sum, value) => sum + (value || 0), 0);
  return { p: points, tot: total, vals };
}

/** The loads of a bracket as text: the bar, each kettlebell, the sandbag. */
export function cbLoads(bracket) {
  const loads = CB.LB[bracket];
  return { dl: bookLoad(loads.dl), kb: bookLoad(loads.kb), bag: bookLoad(loads.bag) };
}
