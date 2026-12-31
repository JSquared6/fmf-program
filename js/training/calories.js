import { today } from '../lib/dates.js';
import { wholeNumberIn } from '../lib/numbers.js';
import { own } from '../lib/objects.js';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE, SECOND_MS } from '../lib/time.js';
import { SESS } from '../program/sessions.js';
import { dayOfSession } from '../storage/records.js';
import { setLists } from '../store/sets.js';
import { state } from '../store/state.js';
import { KG_PER_LB } from '../store/units.js';
import { dayFor } from './readiness.js';
import { bwOn } from './results.js';
import { RUN_PREFIX, routineById } from './routines.js';
import { isOptional } from './workout-state.js';

/* Estimates of calories burned. A MET is how many times harder than resting an activity is: calories = MET × bodyweight in kg ×
   hours. The values and their codes are from the 2024 Compendium of Physical Activities (code in the comment). */
const MET = {
  heavy: 6.0, // 02050 resistance training, power lifting or body building, vigorous
  moderate: 3.5, // 02054 resistance training, multiple exercises, 8-15 reps
  circuit: 7.5, // 02040 circuit training incl. kettlebells, minimal rest, vigorous
  sprint: 11.0, // 02078 shuttle running (sprints, shuttles, intervals: work time only)
  mobility: 2.3, // 02101 stretching, mild (flows, warm-ups, cool-downs)
  jog: 7.5, // 12020 jogging, general, self-selected pace (a run with no pace)
  ruck: 6.3, // a loaded march without a known distance
};

/** Running by speed: [miles an hour, MET]. The last row at or below the speed counts. */
const RUN_MET = [
  [0, 6.0], // 12010
  [4, 6.5], // 12028
  [4.3, 7.8], // 12029
  [5, 8.5], // 12030
  [5.5, 9.0], // 12045
  [6, 9.3], // 12050
  [6.7, 10.5], // 12060
  [7, 11.0], // 12070
  [7.5, 11.8], // 12080
  [8, 12.0], // 12090
  [8.6, 12.5], // 12100
  [9, 13.0], // 12110
  [9.3, 14.8], // 12115
  [10, 14.8], // 12120
  [11, 16.8], // 12130
  [12, 18.5], // 12132
  [13, 19.8], // 12134
  [14, 23.0], // 12135
];

const SPRINT_REP_SECONDS = 15; // a checked sprint or shuttle rep with no time logged
const PLANNED_SET_SECONDS = 40; // one set of a lift, or one exercise of a superset round
const PLANNED_SECONDS_PER_METER = 100 / 400; // a planned interval at 1:40 per 400 m
const PLANNED_SECONDS_PER_MILE = 540;
const LONGEST_BLOCK_SECONDS = 4 * SECONDS_PER_HOUR; // longer than this, a set was checked off on another visit
const KCAL_STEP = 10; // an estimate isn't more exact than this
const PLAN_STEP_SECONDS = 5 * SECONDS_PER_MINUTE;
const METERS_PER_MILE = 1609.344;
const JOULES_PER_KCAL = 4184;

const SLOWEST_RUN_MET = 6.0;
const FASTEST_FIRST = [...RUN_MET].reverse();

/** How hard running at a speed is, in METs. The table goes from fast to slow. */
const runMet = milesPerHour =>
  FASTEST_FIRST.find(([speed]) => milesPerHour >= speed)?.[1] ?? SLOWEST_RUN_MET;

/** The calories: METs × kilograms × hours. */
const burnKcal = (met, pounds, seconds) => (met * pounds * KG_PER_LB * seconds) / SECONDS_PER_HOUR;

/** Rounds the estimate, so it doesn't look more exact than it is. */
const roundKcal = kcal => Math.round(kcal / KCAL_STEP) * KCAL_STEP;

/** The factors of Pandolf's equation: standing still, the load, the speed, and the ground. */
const PANDOLF = { stand: 1.5, load: 2.0, speed: 1.5, dirtRoad: 1.1 };
const RUCK_MET_RANGE = { low: 4.0, high: 8.0 }; // the Compendium's loaded marches

/** Calories for a walk with a pack, by Pandolf's equation (1977) on level ground, kept inside the Compendium's range. */
function pandolfKcal(pounds, packPounds, seconds, miles) {
  const body = pounds * KG_PER_LB;
  const load = (packPounds || 0) * KG_PER_LB;
  const speed = (miles * METERS_PER_MILE) / seconds;
  const standing = PANDOLF.stand * body + PANDOLF.load * (body + load) * (load / body) ** 2;
  const walking = PANDOLF.dirtRoad * (body + load) * (PANDOLF.speed * speed * speed);
  const kcal = ((standing + walking) * seconds) / JOULES_PER_KCAL;
  const { low, high } = RUCK_MET_RANGE;
  return Math.min(burnKcal(high, pounds, seconds), Math.max(burnKcal(low, pounds, seconds), kcal));
}

const EASY_TITLES = /flow|mobility|stretch|warm-?up|cool-?down|prep|walk|strides/i;
const SPRINT_TITLES = /sprint|shuttle|interval|repeat|800s|400s|\b(400|800)m\b/i;
const CIRCUIT_TITLES =
  /circuit|grind|gut check|emom|amrap|for time|clock sets|leg blaster|get-ups for time/i;
const HEAVY_TITLES =
  /\b(squat|deadlift|bench|press|clean|snatch|jerk|hex bar|1rm|set of 3|strength check|ladder)\b/i;

/**
 * The kind of effort a block is, from its type and title: a key of MET. Null for timed and max-rep tests, which are too short
 * to count.
 */
function blockKind(block) {
  const title = String(block.title || block.name || '');
  const type = block.type || '';
  if (EASY_TITLES.test(title) || ['mobility_flow', 'warm_up', 'cool_down'].includes(type))
    return 'mobility';
  if (/ruck/i.test(title)) return 'ruck';
  if (SPRINT_TITLES.test(title)) return 'sprint';
  if (type === 'run' || /\brun\b|jog/i.test(title)) return 'jog';
  if (type === 'circuit' || CIRCUIT_TITLES.test(title)) return 'circuit';
  if (type === 'test') return /1rm/i.test(title) ? 'heavy' : null;
  return HEAVY_TITLES.test(title) ? 'heavy' : 'moderate';
}

/** Minutes written into a block: "Hip Flow (10 min)", "Easy Run · 30 min". The longer one of a range. Null without any. */
function plannedMin(block) {
  for (const text of [block.title, block.distance_or_time, block.rounds]) {
    const match = /(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?\s*min\b/i.exec(String(text || ''));
    if (match) return +(match[2] || match[1]);
  }
  return null;
}

/** A written rest as seconds: "90 s", "2 min". 0 when there is none. */
function restSec(rest) {
  const match = /(\d+(?:\.\d+)?)\s*(s|sec|min|m)\b/i.exec(String(rest || ''));
  if (!match) return 0;
  return Math.round(+match[1] * (/^m/i.test(match[2]) ? SECONDS_PER_MINUTE : 1));
}

/** The time from the first to the last checked set, plus one rest; null with fewer than two, or when it can't be right. */
function spanOfSets(sets, rest) {
  const checkedAt = sets.map(set => +set.at).filter(at => at > 0 && isFinite(at));
  if (checkedAt.length < 2) return null;
  const span = (Math.max(...checkedAt) - Math.min(...checkedAt)) / SECOND_MS + restSec(rest);
  return span > 0 && span < LONGEST_BLOCK_SECONDS ? Math.round(span) : null;
}

/**
 * How long one block of a logged session took, in seconds: from its checked sets, else the minutes in its title. Sprints count
 * the work only. Null when there's nothing to go on.
 */
function blockSeconds(log, letter, block, kind) {
  const sets = setLists(log || {})
    .filter(([key]) => key === letter || key.startsWith(letter + ':'))
    .flatMap(([, list]) => list)
    .filter(set => set && set.ok);
  if (kind === 'sprint') {
    if (sets.length)
      return sets.reduce((sum, set) => sum + (+set.t > 0 ? +set.t : SPRINT_REP_SECONDS), 0) || null;
    return null;
  }
  const minutes = plannedMin(block);
  return spanOfSets(sets, block.rest) || (minutes ? minutes * SECONDS_PER_MINUTE : null);
}

const LETTERS = 26;
const FIRST_LETTER = 'A'.charCodeAt(0);

/** The blocks of a program session or a custom workout: [letter, block]. */
function burnBlocks(sid) {
  if (own(SESS, sid)) return dayFor(sid).blocks.map(block => [block.id || '', block]);
  const run = state.runs.find(other => RUN_PREFIX + other.id === sid);
  const routine = run && routineById(run.rid);
  if (!routine) return [];
  return routine.items.map((item, i) => [
    String.fromCharCode(FIRST_LETTER + (i % LETTERS)),
    { title: item.name, rest: item.rest },
  ]);
}

/**
 * What one workout burned.
 * @param {string} sid
 * @param {string} [day] the day it was done, if known
 * @returns {{ sec: number, kcal?: number, blocks?: number, need?: 'bw' }|null} `need` in place of the calories without a
 *   weigh-in; null when no block has a time
 */
export function workoutBurn(sid, day) {
  const log = own(state.logs, sid) ? state.logs[sid] : null;
  const pounds = bwOn(day || dayOfSession(state, sid) || today());
  let kcal = 0;
  let seconds = 0;
  let blocks = 0;
  for (const [letter, block] of burnBlocks(sid)) {
    const kind = blockKind(block);
    const isSkipped = isOptional(block) && !log?._bd?.[letter]; // an optional run counts when it is checked off
    const time = kind && !isSkipped ? blockSeconds(log, letter, block, kind) : null;
    if (!time) continue;
    blocks++;
    seconds += time;
    kcal += burnKcal(MET[kind], pounds || 0, time);
  }
  if (!blocks) return null;
  return pounds ? { kcal: roundKcal(kcal), sec: seconds, blocks } : { need: 'bw', sec: seconds };
}

/** What a run or ruck from the Log button burned. @returns {{ kcal?: number, sec?: number, need?: 'bw' }} `need` without a weigh-in */
export function cardioBurn({ kind, date, pack, sec: seconds, mi: miles }) {
  const pounds = bwOn(date);
  if (!pounds) return { need: 'bw' };
  const kcal =
    kind === 'ruck'
      ? pandolfKcal(pounds, pack, seconds, miles)
      : burnKcal(runMet(miles / (seconds / SECONDS_PER_HOUR)), pounds, seconds);
  return { kcal: roundKcal(kcal), sec: seconds };
}

/** A number of calories with a comma in the thousands. */
const kcalText = kcal => Math.round(kcal).toLocaleString('en-US');

/** "about 1,250 kcal" */
export const fmtKcal = kcal => `about ${kcalText(kcal)} kcal`;

/** Seconds as "58 min" or "1 h 5 min". */
export function fmtMin(seconds) {
  if (seconds < SECONDS_PER_HOUR)
    return `${Math.max(1, Math.round(seconds / SECONDS_PER_MINUTE))} min`;
  const minutes = Math.round((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  return `${Math.floor(seconds / SECONDS_PER_HOUR)} h ${minutes} min`;
}

/** "About 540 kcal · 58 min, estimated", the hint to add a weigh-in, or '' when there's nothing to estimate. */
export function burnLine(burn) {
  if (!burn) return '';
  if (burn.need) return 'Add a weigh-in to see calories burned.';
  const time = burn.sec ? ` · ${fmtMin(burn.sec)}` : '';
  return `About ${kcalText(burn.kcal)} kcal${time}, estimated`;
}

/** Planned seconds for a distance: "6 × 400m" with rests, "3 miles". Null when the text has none. */
function plannedDistanceSeconds(text, rest) {
  const reps = +(/(\d+)\s*[×x]\s*/i.exec(text)?.[1] ?? 1);
  const meters = /(\d+(?:\.\d+)?)\s*m\b/i.exec(text)?.[1];
  const miles = /(\d+(?:\.\d+)?)\s*(?:mi|mile)/i.exec(text)?.[1];
  if (!meters && !miles) return null;
  const work = meters ? +meters * PLANNED_SECONDS_PER_METER : +miles * PLANNED_SECONDS_PER_MILE;
  return Math.round(reps * work + (reps - 1) * restSec(rest));
}

/** How long a block should take: the minutes written in it, its distance, or its sets × (work + rest). Seconds. */
function blockPlanSec(block, kind) {
  const inLines = (block.lines || []).map(line => +(/(\d{1,3})\s*min\b/i.exec(line)?.[1] ?? 0));
  const minutes = plannedMin(block) || inLines.reduce((sum, count) => sum + count, 0);
  if (minutes) return minutes * SECONDS_PER_MINUTE;
  const distance = plannedDistanceSeconds(String(block.distance_or_time || ''), block.rest);
  if (distance != null) return distance;
  const rounds = Math.max(1, wholeNumberIn(block.rounds || block.sets) || 1);
  const exercises = Array.isArray(block.exercises) ? block.exercises.length : 1;
  const setSeconds = kind === 'sprint' ? SPRINT_REP_SECONDS : PLANNED_SET_SECONDS;
  return rounds * (setSeconds * exercises + restSec(block.rest));
}

/**
 * How long a program session should take, and what it should burn. The calories are null without a weigh-in.
 * @returns {{ sec: number, kcal: number|null }|null} null for a session with nothing to count
 */
export function plannedBurn(sid) {
  if (!own(SESS, sid)) return null;
  const pounds = bwOn(today());
  let seconds = 0;
  let kcal = 0;
  for (const block of dayFor(sid).blocks) {
    const kind = blockKind(block);
    if (!kind || isOptional(block)) continue;
    const time = blockPlanSec(block, kind);
    seconds += time;
    kcal += burnKcal(MET[kind], pounds || 0, time);
  }
  if (!seconds) return null;
  const rounded = Math.round(seconds / PLAN_STEP_SECONDS) * PLAN_STEP_SECONDS;
  return { sec: rounded || PLAN_STEP_SECONDS, kcal: pounds ? roundKcal(kcal) : null };
}
