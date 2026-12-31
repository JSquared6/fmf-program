import { own } from '../lib/objects.js';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE, mmss } from '../lib/time.js';

/**
 * What a workout timer does. Which fields matter depends on the mode:
 * - `down`: counts down `secs` (`sides`: once per side)
 * - `up`: a stopwatch, with a beep at `cap` seconds
 * - `every`: a new round every `every` seconds, `rounds` times
 * - `int`: `rounds` of `work` and `rest` seconds, `sets` times with `between` seconds in between
 * - `laps`: a stopwatch per rep, `reps` times, with `rest` seconds counting down after each
 * @typedef {{ mode: 'down'|'up'|'every'|'int'|'laps', label?: string, secs?: number, cap?: number|null, every?: number,
 *   work?: number, rest?: number, between?: number, rounds?: number, sets?: number, reps?: number, sides?: number }} TimerConfig
 */

/**
 * One stretch of a timer: k is its kind, d its seconds (null for a stopwatch), n what the screen calls it.
 * @typedef {{ k: 'work'|'rest'|'up', d: number|null, n: string, cap?: number|null }} Segment
 */

const MODES = ['down', 'up', 'every', 'int', 'laps'];
const TIME_FIELDS = ['secs', 'cap', 'every', 'work', 'rest', 'between'];
const COUNT_FIELDS = ['rounds', 'sets', 'reps'];
const LONGEST_SECONDS = 24 * SECONDS_PER_HOUR;
const MOST_ROUNDS = 999;
const MOST_SETS = 20;
const MOST_ROUNDS_IN_ALL = 4000; // rounds × sets, so the list of segments stays short enough for any phone

/** True for a real number. NaN and infinity are not. */
const isNumber = value => typeof value === 'number' && isFinite(value);

/** A whole number between two limits. */
const clampWhole = (value, low, high) => Math.min(high, Math.max(low, Math.round(value)));

/** One field of a setup, inside its limits; undefined when a setup has no such field. */
function cleanField(name, value) {
  if (name === 'mode') return value;
  if (name === 'label') return typeof value === 'string' ? value : undefined;
  if (name === 'cap' && value == null) return null;
  if (TIME_FIELDS.includes(name))
    return isNumber(value) ? clampWhole(value, 0, LONGEST_SECONDS) : 0;
  if (COUNT_FIELDS.includes(name))
    return isNumber(value) ? clampWhole(value, 1, name === 'sets' ? MOST_SETS : MOST_ROUNDS) : 1;
  return undefined;
}

/**
 * A timer setup, checked, or null when it isn't one. Text from a custom workout ("EMOM 999999999") or a damaged backup can't
 * freeze the phone. Checking twice gives the same result and keeps the order of the fields, so a saved timer reads back
 * exactly as it was.
 * @param {any} setup
 * @returns {TimerConfig|null}
 */
export function cleanCfg(setup) {
  if (!setup || typeof setup !== 'object' || !MODES.includes(setup.mode)) return null;
  const clean = /** @type {TimerConfig} */ ({});
  for (const name of Object.keys(setup)) {
    const value = cleanField(name, setup[name]);
    if (value !== undefined) clean[name] = value;
  }
  const rounds = clean.rounds || 1;
  if (clean.sets && rounds * clean.sets > MOST_ROUNDS_IN_ALL)
    clean.sets = Math.max(1, Math.floor(MOST_ROUNDS_IN_ALL / rounds));
  return clean;
}

/** A rest of this many seconds. */
const restSegment = (seconds, name = 'Rest') => ({ k: 'rest', d: seconds, n: name });

/** `count` segments made by `make(i)`, with a rest between them when `rest` is more than 0. */
function withRests(count, rest, make) {
  const segments = [];
  for (let i = 0; i < count; i++) {
    segments.push(make(i));
    if (rest && i < count - 1) segments.push(restSegment(rest));
  }
  return segments;
}

/** Work and rest in turn, with a longer rest between sets. */
function intervalSegments(cfg) {
  const sets = cfg.sets || 1;
  const segments = [];
  for (let set = 0; set < sets; set++) {
    const setName = sets > 1 ? `Set ${set + 1} · ` : '';
    const rounds = withRests(cfg.rounds, cfg.rest, i => ({
      k: 'work',
      d: cfg.work || 0,
      n: `${setName}Work ${i + 1} of ${cfg.rounds}`,
    }));
    segments.push(...rounds);
    if (set < sets - 1)
      segments.push(restSegment(cfg.between || SECONDS_PER_MINUTE, `Rest before set ${set + 2}`));
  }
  return segments;
}

const SEGMENTS_BY_MODE = {
  /** One countdown. */
  down: cfg => [{ k: 'work', d: cfg.secs || 0, n: 'Go' }],
  /** One stopwatch, with a cap if there is one. */
  up: cfg => [{ k: 'up', d: null, n: 'Go', cap: cfg.cap || null }],
  /** A countdown for each round, with nothing between them. */
  every: cfg =>
    withRests(cfg.rounds, 0, i => ({
      k: 'work',
      d: cfg.every || 0,
      n: `Round ${i + 1} of ${cfg.rounds}`,
    })),
  int: intervalSegments,
  /** A stopwatch for each rep, with a rest after it. */
  laps: cfg =>
    withRests(cfg.reps, cfg.rest, i => ({ k: 'up', d: null, n: `Rep ${i + 1} of ${cfg.reps}` })),
};

/**
 * The stretches a timer runs through, in order. Empty for something that isn't a timer setup.
 * @param {any} setup
 * @returns {Segment[]}
 */
export function buildSegs(setup) {
  const cfg = cleanCfg(setup);
  return cfg ? SEGMENTS_BY_MODE[cfg.mode](cfg) : [];
}

const SUMMARY_BY_MODE = {
  /** How long it counts down, and for how many sides. */
  down: cfg => `Counts down ${mmss(cfg.secs)}${cfg.sides > 1 ? ` · ${cfg.sides} sides` : ''}`,
  /** A stopwatch, and when it beeps. */
  up: cfg => `Stopwatch${cfg.cap ? ` · beeps at the ${mmss(cfg.cap)} cap` : ''}`,
  /** The length of a round, how many there are, and the total. */
  every: cfg => {
    const total = mmss(cfg.every * cfg.rounds);
    return `A new round every ${mmss(cfg.every)}, ${cfg.rounds} rounds (${total} total). Beeps at each round.`;
  },
  /** The rounds, the work and the rest, and the sets when there is more than one. */
  int: cfg => {
    const sets = cfg.sets > 1 ? cfg.sets + ' sets of ' : '';
    const rest = cfg.rest ? ` / ${mmss(cfg.rest)} rest` : '';
    const between = cfg.sets > 1 ? `, ${mmss(cfg.between)} between sets` : '';
    return `${sets}${cfg.rounds} × ${mmss(cfg.work)} work${rest}${between}`;
  },
  /** The reps, what to tap, and the rest after each. */
  laps: cfg => {
    const rest = cfg.rest ? `, then ${mmss(cfg.rest)} rest counts down` : '';
    return `${cfg.reps} reps. Tap Finish rep at the line to log the time${rest}.`;
  },
};

/** One line that says what a timer will do. @param {TimerConfig} cfg */
export const cfgSummary = cfg =>
  own(SUMMARY_BY_MODE, cfg.mode) ? SUMMARY_BY_MODE[cfg.mode](cfg) : '';
