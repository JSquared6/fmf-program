import { wholeNumberIn } from '../lib/numbers.js';
import { SECONDS_PER_MINUTE, mmss } from '../lib/time.js';

/* Reads the workout's wording and works out what a timer should do: "8 rounds of 20 s work and 10 s rest", "EMOM 12",
   "6 × 400m" with a rest, "15 min cap". The rules are in RULES below; the first one that fits wins. */

/** @typedef {import('../program/timer-config.js').TimerConfig} TimerConfig */

const NUMBER_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};
const USUAL_TABATA_BREAK = 60; // seconds between Tabatas when the text doesn't say
const USUAL_INTERVAL_REST = 120; // seconds

/** @type {TimerConfig} */
const STOPWATCH = { mode: 'up', label: 'Stopwatch' };

/** Minutes to seconds. */
const minutesToSeconds = minutes => +minutes * SECONDS_PER_MINUTE;

/** @returns {TimerConfig} */
const forTime = minutes => ({
  mode: 'up',
  cap: minutesToSeconds(minutes),
  label: `For time · ${minutes} min cap`,
});

/** @returns {TimerConfig} */
const countdown = minutes => ({
  mode: 'down',
  secs: minutesToSeconds(minutes),
  label: `${minutes}:00 countdown`,
});

/** "2 min 30 s", "90 s", "2:30", "3 min" or "1 min 15 s" as seconds; null when there is no time in the text. */
function secsIn(text) {
  const lower = String(text || '').toLowerCase();
  const both = lower.match(/(\d+)\s*min(?:utes?)?\s*(\d+)\s*s/) || lower.match(/(\d+):(\d{2})/);
  if (both) return minutesToSeconds(both[1]) + +both[2];
  const minutes = lower.match(/(\d+(?:\.\d+)?)\s*min/);
  if (minutes) return Math.round(minutesToSeconds(minutes[1]));
  const seconds = lower.match(/(\d+)\s*(?:s|sec|seconds?)\b/);
  return seconds ? +seconds[1] : null;
}

/** Tabatas: "8 rounds of 20 s work and 10 s rest", with how many Tabatas and the rest between them when it says so. @returns {TimerConfig|null} */
function tabata(text) {
  const match = text.match(/(\d+) rounds? of (\d+) s(?:ec)? work and (\d+) s(?:ec)? rest/);
  if (!match) return null;
  const [, rounds, work, rest] = match;
  const count = text.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten) tabatas/)?.[1];
  const sets = count ? NUMBER_WORDS[count] || +count : 1;
  const between = text.match(/rest (\d+) min between/)?.[1];
  return {
    mode: 'int',
    work: +work,
    rest: +rest,
    rounds: +rounds,
    sets,
    between: between ? minutesToSeconds(between) : USUAL_TABATA_BREAK,
    label: sets > 1 ? `${sets} Tabatas` : 'Tabata',
  };
}

/** "30 s on, 30 s off × 4" or "30 s on, 30 s off, 4 rounds". @returns {TimerConfig|null} */
function onAndOff(text) {
  const match = text.match(/(\d+) s(?:ec)? on[, /]+(\d+) s(?:ec)? off\D{0,12}(\d+)/);
  if (!match) return null;
  const [, on, off, rounds] = match;
  return { mode: 'int', work: +on, rest: +off, rounds: +rounds, label: `${on} on / ${off} off` };
}

/** "Every minute on the minute for 12 min" or "EMOM 12". @returns {TimerConfig|null} */
function everyMinute(text) {
  const match =
    text.match(/every minute on the minute for (\d+) min/) || text.match(/\bemom\s*(\d+)/);
  if (!match) return null;
  return { mode: 'every', every: SECONDS_PER_MINUTE, rounds: +match[1], label: `EMOM ${match[1]}` };
}

/** "Start a round every 2 min 30 s", "start one every 30 s, for 10 min", "every 3 min, for 6 rounds". @returns {TimerConfig|null} */
function everyInterval(text, options) {
  const match = text.match(
    /every ((?:\d+\s*min(?:utes?)?\s*\d+\s*s)|(?:\d+:\d{2})|(?:\d+\s*(?:min(?:utes?)?|s(?:ec)?)))/,
  );
  const every = match && secsIn(match[1]);
  if (!every) return null;
  const written = text.match(/for (\d+) rounds/)?.[1];
  const minutes = text.match(/for (\d+) min/)?.[1];
  let rounds = options.rounds;
  if (written) rounds = +written;
  else if (minutes) rounds = Math.round(minutesToSeconds(minutes) / every);
  return rounds
    ? { mode: 'every', every, rounds, label: `Every ${mmss(every)} × ${rounds}` }
    : null;
}

/** Tempo work: "3 × 5 min" with a rest. @returns {TimerConfig|null} */
function timedReps(text, options) {
  const match = text.match(/(\d+) × (\d+(?:\.\d+)?) ?min\b/);
  if (!match || !options.rest) return null;
  const [, rounds, minutes] = match;
  return {
    mode: 'int',
    work: Math.round(minutesToSeconds(minutes)),
    rest: secsIn(options.rest) || USUAL_INTERVAL_REST,
    rounds: +rounds,
    label: `${rounds} × ${minutes} min`,
  };
}

/** Runs: "6 × 400m" with a rest, timed lap by lap. @returns {TimerConfig|null} */
function laps(text, options) {
  const match = text.match(/(\d+) × (\d+ ?(?:m|yd)\b|\d+(?:\.\d+)? mile)/);
  if (!match || !(options.rest || /interval|repeat|sprints?\b/.test(text))) return null;
  const [, reps, distance] = match;
  return {
    mode: 'laps',
    reps: +reps,
    rest: secsIn(options.rest) || 0,
    label: `${reps} × ${distance}`,
  };
}

/** "15-minute time cap". @returns {TimerConfig|null} */
function timeCap(text) {
  const match = text.match(/(\d+)[- ]min(?:ute)?s? (?:time )?cap/);
  return match && forTime(match[1]);
}

/** A fixed window: AMRAP, most reps in N minutes, an N-minute test, a grind. @returns {TimerConfig|null} */
function fixedWindow(text) {
  const match = text.match(
    /(\d+)[- ]min(?:ute)?s? amrap|amrap (?:in )?(\d+)|as many (?:rounds|reps) as possible in (\d+) min|max (?:reps|snatches|rounds)[^.]*? in (\d+) min|(\d+)-minute|^(\d+) min, steady/,
  );
  return match && countdown(+match.slice(1).find(Boolean));
}

/** Anything done for time, without a limit. */
const untimedWork = text =>
  /for time|record your (total )?time|all out|exactly as written in the gut check library/.test(
    text,
  )
    ? STOPWATCH
    : null;

/** Steady time: "22 min", "60 min", "20–30 min". @returns {TimerConfig|null} */
function steadyTime(text, options) {
  const match = options.timeOnly && text.match(/^(\d+)(?:[–-]\d+)? ?min\b/);
  return match ? countdown(match[1]) : null;
}

/** A stopwatch for a plain distance. */
const plainDistance = (text, options) =>
  options.distance && /\d+(\.\d+)? ?(mile|miles|m\b|km)/.test(text) ? STOPWATCH : null;

const RULES = [
  tabata,
  onAndOff,
  everyMinute,
  everyInterval,
  timedReps,
  laps,
  timeCap,
  fixedWindow,
  untimedWork,
  steadyTime,
  plainDistance,
];

/**
 * A timer setup for a piece of workout text, or null when nothing in it is timed.
 * @param {string} text
 * @param {{ rest?: string, rounds?: number|null, timeOnly?: boolean, distance?: boolean }} [options] what else the block says:
 *   its rest and rounds, whether a plain "30 min" counts, and whether a plain distance gets a stopwatch
 * @returns {TimerConfig|null}
 */
export function detectTimer(text, options = {}) {
  const lower = String(text || '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  for (const rule of RULES) {
    const setup = rule(lower, options);
    if (setup) return { ...setup };
  }
  return null;
}

/** Everything a block says, in one line. */
const wordingOf = block =>
  [block.title, block.rounds && String(block.rounds), block.rest && String(block.rest), block.note]
    .concat(block.lines || [])
    .filter(Boolean)
    .join(' · ');

/** True for a block that never gets a timer: warm-ups, flows, heavy sets, and lifts without a clock in them. */
function isUntimed(block, wording) {
  const isPlainLift =
    block.type === 'superset' ||
    (block.type === 'exercise' && !/clock sets|every|for time|suicide|shuttle/i.test(wording));
  if (isPlainLift && !/every|emom|amrap|cap|min, steady|on the minute/i.test(wording)) return true;
  return (
    ['warm_up', 'cool_down', 'mobility_flow'].includes(block.type) ||
    /flow\b/i.test(block.title) ||
    /strength check|sets of 3|set of 3|1RM/i.test(block.title)
  );
}

/**
 * What a whole block of a workout should time. Normal strength sets give null: the rest timer covers them.
 * @returns {TimerConfig|null}
 */
export function blockTimer(block) {
  if (block.type === 'run') {
    const distance = String(block.distance_or_time || '');
    const options = { rest: block.rest, timeOnly: true, distance: true };
    return detectTimer(distance, options) || { ...STOPWATCH };
  }
  const wording = wordingOf(block);
  if (isUntimed(block, wording)) return null;
  if (block.type === 'test') {
    // the Combine has its own 45-minute clock; jumps and pull-ups aren't timed
    if (/combine|broad jump|pull-ups \(max\)/i.test(block.title)) return null;
    return detectTimer(wording) || { ...STOPWATCH };
  }
  return detectTimer(wording, {
    rounds: wholeNumberIn(block.sets || block.rounds) || null,
    rest: block.rest,
    timeOnly: /walk|ruck|run/i.test(block.title),
    distance: true,
  });
}
