import { exIndex } from './exercises.js';

/* What a set asks for. The rule: an exercise gets boxes only when Progress tracks the result (a weight, a test, a run);
   everything else is one check mark per set, so logging stays quick.

   A kind is one of:
     wr  weight and reps      r  reps      t  time      w  weight      wt  weight and time      done  only a check mark */

const YARD_IN_METERS = 0.9144;
const SHORTEST_TIMED_RUN_M = 400; // a shorter leg inside a circuit is only checked off

const REPS_TRACKED = /\b(?:pull|chin|push|sit)-ups?\b/i; // the 2-minute tests and the pull-up max
const NO_LOAD_TO_TRACK =
  /\b(?:jump|throw|slam|halo|band(?:ed)?|pull-apart|ab rollout|sprint|shuttle|burpee|leg blaster|complex|plate arc)\b/i;
const COMBINE_REPS = /combine (?:push press|deadlift) reps/;
const WEIGHTED_LOAD =
  /\d|bell|sandbag|dumbbell|kettlebell|barbell|plate|vest|bag|pack|bar\b|choice|rpe|heavier|lighter/;
const TIMED_REPS =
  /^\d+(?:\.\d+)?(?:[–-]\d+)?\s*(?:s|sec|seconds|min)\b|^\d+:\d{2}|s of continuous|\d+ s each|, then \d+ s/;
const FOR_TIME_NAME = /for time/i;
const TOTAL_REPS = /^\d+ total\b/; // "100 total": as fast as you can
const FIXED_LOAD = /combine bracket|sandbag/; // the same weight every time, so there is nothing to type
const ROUNDS_OF_MOVES = /round(?! up)|squats, \d+ lunges|\bcomplex\b/;
const COMPLEX_NAME = /leg blaster|complex/i;
const TEST_WORDS = /combine pull-up max|push-up score|sit-up score|test max/;
const DISTANCE_REPS = /\d+\s*(?:yd|m)\b|suicide|trips|lengths|\d+ ?(?:mile|miles)\b/;

/** An exercise's words in the form the rules below read: name as written, reps and load in lower case. */
const wordsOf = (exercise, load) => ({
  name: String(exercise.name || ''),
  reps: String(exercise.reps || '').toLowerCase(),
  load: String(load || '').toLowerCase(),
});

/** True for a leg too short to time, such as "2 × 200 m". */
function isShortLeg(reps) {
  const leg = /^(?:\d+ × )?(\d+)\s*(m|yd)\b/.exec(reps);
  return !!leg && +leg[1] * (leg[2] === 'yd' ? YARD_IN_METERS : 1) < SHORTEST_TIMED_RUN_M;
}

/** The kind for exercises known by name, or null when the name says nothing. The order matters: the first match wins. */
function kindByName({ name, reps }, kind) {
  if (/\b(?:sprint|shuttle|strides?)\b/i.test(name)) return 'done';
  if (/for time/i.test(name)) return 't';
  if (/^plank$/i.test(name)) return kind === 'wt' ? 'wt' : 't';
  if (/\bsandbag\b/i.test(name)) return 'done';
  if (/\brun\b|\bintervals?\b|\brepeats\b|\bjog\b/i.test(name))
    return kind === 'r' || isShortLeg(reps) ? 'done' : 't';
  if (/^farmer carry/i.test(name)) return 'w';
  return null;
}

/**
 * Which boxes a set of this exercise gets in a workout.
 * @param {{ name: string, reps?: string, load?: string, kindLoad?: string, test?: boolean }} exercise
 * @returns {'wr'|'r'|'t'|'w'|'wt'|'done'}
 */
export function logKind(exercise) {
  if (exercise.test) return 'r'; // On-Ramp's four tests: the result sets the reps of the weeks after it
  const kind = moveKind(exercise);
  if (kind === 'done') return 'done';
  const words = wordsOf(exercise, exercise.load);
  const { name, reps, load } = words;
  const byName = kindByName(words, kind);
  if (byName) return byName;
  if (kind === 'r') {
    const isTracked = REPS_TRACKED.test(name) && !/clapping/i.test(name);
    return isTracked || COMBINE_REPS.test(reps) ? 'r' : 'done';
  }
  if (kind !== 'wr') return 'done';
  const isBlankPullUp = !load && REPS_TRACKED.test(name) && !/weighted|vest/i.test(name);
  if (isBlankPullUp) return 'r'; // your own workout, load left blank
  return NO_LOAD_TO_TRACK.test(name) || /\b20 in\b/.test(load) ? 'done' : 'wr';
}

/** The kind when the way the reps are written settles it, or null. The order matters: the first match wins. */
function kindOfRepsWording({ name, reps, load }, isWeighted) {
  /** The boxes, with or without a weight. */
  const pick = (weighted, unweighted) => (isWeighted ? weighted : unweighted);
  if (FOR_TIME_NAME.test(name) || TOTAL_REPS.test(reps))
    return FIXED_LOAD.test(load) ? 't' : pick('wt', 't');
  if (TIMED_REPS.test(reps)) return pick('wt', 't');
  if (DISTANCE_REPS.test(reps)) return pick('w', 't');
  if (/\bvest\b/.test(load)) return 'wr'; // bodyweight, or a vest once you're strong enough
  if (ROUNDS_OF_MOVES.test(reps) || COMPLEX_NAME.test(name)) return pick('w', 'done');
  return null;
}

/** What an exercise is by its wording alone, before the rule about what Progress tracks. Same kinds as logKind(). */
export function moveKind(exercise) {
  const { name, reps, load } = wordsOf(exercise, exercise.kindLoad || exercise.load);
  const isBodyweight = !load || /^bodyweight|^no added|^none/.test(load);
  const isWeighted = !isBodyweight && WEIGHTED_LOAD.test(load);

  const kind = kindOfRepsWording({ name, reps, load }, isWeighted);
  if (kind) return kind;
  if (isBodyweight || TEST_WORDS.test(`${load} ${reps}`)) return 'r';
  return COMBINE_REPS.test(reps) ? 'r' : 'wr'; // the Combine's load is fixed; reps are the score
}

/**
 * Reads a written line, "Name · reps · load", as an exercise that can be logged. Null when the name isn't a known exercise.
 * On-Ramp and hand-written blocks use such lines.
 */
export function lineEx(line) {
  const [first, reps, ...load] = line.split(' · ');
  const name = first.replace(/^\d+\.\s*/, '');
  if (reps === undefined || exIndex(name) == null) return null;
  return { name, reps, load: load.join(' · '), rpe: '' };
}
