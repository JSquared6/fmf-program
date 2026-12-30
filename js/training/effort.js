import { state } from '../store/state.js';
import { moveKind } from './logging-kinds.js';

/* ---------- plain words for effort (v1.17.0) ----------
   The book rates effort 1 to 10 (RPE). A new lifter can't read "RPE 8", so workouts say it in words, by what is being done:
     reps  "Hard: 2 reps left"      pace  "Hard: a few words at a time"      word  "Hard" (sprints, holds, carries, jumps)
   The numbers stay in data.js and in the glossary. */
const EFFORT = {
  5: 'Easy',
  6: 'Fairly easy',
  7: 'Medium',
  8: 'Hard',
  9: 'Very hard',
  10: 'All out',
};

const EFFORT_TALK = {
  5: 'you can chat',
  6: 'you can talk in full sentences',
  7: 'short sentences only',
  8: 'a few words at a time',
  9: 'no talking',
  10: 'no talking',
};

const repsLeft = (lo, hi) => {
  const a = 10 - hi,
    b = 10 - lo;
  return a === b ? `${a} ${a === 1 ? 'rep' : 'reps'}` : `${a}–${b} reps`;
};

export function effort(rpe, how = 'word') {
  const m = /^(\d+)(?:[–-](\d+))?(.*)$/.exec(String(rpe ?? '').trim());
  if (!m) return String(rpe ?? '');
  const lo = +m[1],
    hi = +(m[2] || m[1]),
    k = Math.min(10, Math.max(5, hi)),
    w = EFFORT[k];
  return (
    (how === 'pace'
      ? `${w}: ${EFFORT_TALK[k]}`
      : how === 'reps' && hi < 10
        ? `${w}: ${repsLeft(lo, hi)} left`
        : w) + m[3]
  );
}

// The kind of words a movement needs. Reps in the tank only mean something for sets of reps.
export function effortKind(ex) {
  const n = String(ex.name || '');
  if (/\b(?:run|jog|ruck|intervals?|repeats?|circuit|emom|amrap|cardio|race-pace)\b/i.test(n))
    return 'pace';
  if (/jump|sprint|shuttle|throw|slam|blaster|complex|for time/i.test(n)) return 'word';
  return ['wr', 'r'].includes(moveKind(ex)) ? 'reps' : 'word';
}

export const noRpe = t => String(t || '').replace(/ · (?:ramp to )?RPE \d+(?:[–-]\d+)?/g, '');

// RPE inside a sentence or a "Name · RPE 6 · 10 reps" line.
export function plainRpe(t) {
  if (!/RPE/.test(t)) return t;
  const N = '(\\d+)(?:[–-](\\d+))?',
    R = (a, b) => repsLeft(+a, +(b || a));
  return t
    .replace(/If it isn't RPE 7 or lighter/g, "If you don't have at least 3 reps left")
    .replace(new RegExp(`at RPE ${N} or less`, 'g'), (m, a, b) => `with at least ${R(a, b)} left`)
    .replace(/your choice for the target RPE/g, 'pick a weight that feels like this')
    .replace(/for the target RPE/g, 'that feels like this')
    .replace(
      new RegExp(`ramp to RPE ${N}`, 'g'),
      (m, a, b) => `add weight until you have ${R(a, b)} left`,
    )
    .replace(/steady work at RPE 5–7/g, 'steady, medium work')
    .replace(new RegExp(`\\(RPE ${N}\\)`, 'g'), (m, a, b) => `(${R(a, b)} left)`)
    .replace(
      new RegExp(`· RPE ${N}`, 'g'),
      (m, a, b) => '· ' + EFFORT[Math.min(10, Math.max(5, +(b || a)))].toLowerCase(),
    )
    .replace(new RegExp(`at RPE ${N}`, 'g'), (m, a, b) => `with ${R(a, b)} left`);
}

export const plainMax = t =>
  t
    .replace(
      /(\d+(?:\.\d+)?)% BW M \/ (\d+(?:\.\d+)?)% BW F/g,
      (m, a, b) => `${state.settings.bracket === 'F' ? b : a}% of your bodyweight`,
    )
    .replace(/% BW\b(?! [MF]\b)/g, '% of your bodyweight')
    .replace(/% of (?:your )?1RM/g, '% of your max')
    .replace(/% of your (back squat|bench press|deadlift) 1RM/g, '% of your $1 max')
    .replace(/\b1RMs\b/g, 'one-rep maxes')
    .replace(/\b1RM\b/g, 'one-rep max');
