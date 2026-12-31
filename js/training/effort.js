import { state } from '../store/state.js';
import { moveKind } from './logging-kinds.js';

/* Plain words for effort. The book rates effort 1 to 10 (RPE). A new lifter can't read "RPE 8", so workouts say it in words, by
   what is being done:
     reps  "Hard: 2 reps left"      pace  "Hard: a few words at a time"      word  "Hard" (sprints, holds, carries, jumps)
   The numbers stay in data.js and in the glossary. */
const ALL_OUT = 10;
const EASIEST_WITH_WORDS = 5;

const EFFORT_WORDS = {
  5: { word: 'Easy', talk: 'you can chat' },
  6: { word: 'Fairly easy', talk: 'you can talk in full sentences' },
  7: { word: 'Medium', talk: 'short sentences only' },
  8: { word: 'Hard', talk: 'a few words at a time' },
  9: { word: 'Very hard', talk: 'no talking' },
  10: { word: 'All out', talk: 'no talking' },
};

/** What an effort feels like. Numbers outside the table get its nearest end. */
const wordsFor = rpe => EFFORT_WORDS[Math.min(ALL_OUT, Math.max(EASIEST_WITH_WORDS, rpe))];

/** How many reps are left at an effort: 7 to 8 gives "2–3 reps". */
function repsLeft(lowRpe, highRpe) {
  const fewest = ALL_OUT - highRpe;
  const most = ALL_OUT - lowRpe;
  if (fewest !== most) return `${fewest}–${most} reps`;
  return `${fewest} ${fewest === 1 ? 'rep' : 'reps'}`;
}

/**
 * The effort of an exercise in words.
 * @param {string|number} rpe "8", "7–8", or either with more text after it, which stays
 * @param {'reps'|'pace'|'word'} [wording] see effortKind()
 */
export function effort(rpe, wording = 'word') {
  const match = /^(\d+)(?:[–-](\d+))?(.*)$/.exec(String(rpe ?? '').trim());
  if (!match) return String(rpe ?? '');
  const [, first, last, rest] = match;
  const low = +first;
  const high = +(last || first);
  const { word, talk } = wordsFor(high);
  let detail = '';
  if (wording === 'pace') detail = `: ${talk}`;
  if (wording === 'reps' && high < ALL_OUT) detail = `: ${repsLeft(low, high)} left`;
  return word + detail + rest;
}

/** The style of words an exercise needs. Reps left in the tank only mean something for sets of reps. */
export function effortKind(exercise) {
  const name = String(exercise.name || '');
  if (/\b(?:run|jog|ruck|intervals?|repeats?|circuit|emom|amrap|cardio|race-pace)\b/i.test(name))
    return 'pace';
  if (/jump|sprint|shuttle|throw|slam|blaster|complex|for time/i.test(name)) return 'word';
  return ['wr', 'r'].includes(moveKind(exercise)) ? 'reps' : 'word';
}

/** A line without its " · RPE 8" part. */
export const noRpe = text => String(text || '').replace(/ · (?:ramp to )?RPE \d+(?:[–-]\d+)?/g, '');

const RPE = 'RPE (\\d+)(?:[–-](\\d+))?';

/** Rewrites every place that matches `pattern`, which holds RPE once, with words made from the reps left. */
const sayRepsLeft = (text, pattern, words) =>
  text.replace(new RegExp(pattern, 'g'), (_all, low, high) =>
    words(repsLeft(+low, +(high || low))),
  );

/** A sentence, or a "Name · RPE 6 · 10 reps" line, with its RPE in plain words. The order matters: longer wordings first. */
export function plainRpe(text) {
  if (!/RPE/.test(text)) return text;
  let plain = text.replace(
    /If it isn't RPE 7 or lighter/g,
    "If you don't have at least 3 reps left",
  );
  plain = sayRepsLeft(plain, `at ${RPE} or less`, reps => `with at least ${reps} left`);
  plain = plain
    .replace(/your choice for the target RPE/g, 'pick a weight that feels like this')
    .replace(/for the target RPE/g, 'that feels like this');
  plain = sayRepsLeft(plain, `ramp to ${RPE}`, reps => `add weight until you have ${reps} left`);
  plain = plain.replace(/steady work at RPE 5–7/g, 'steady, medium work');
  plain = sayRepsLeft(plain, `\\(${RPE}\\)`, reps => `(${reps} left)`);
  plain = plain.replace(
    new RegExp(`· ${RPE}`, 'g'),
    (_all, low, high) => '· ' + wordsFor(+(high || low)).word.toLowerCase(),
  );
  return sayRepsLeft(plain, `at ${RPE}`, reps => `with ${reps} left`);
}

/** The book's "% 1RM" and "% BW" in plain words, for the user's bracket. */
export const plainMax = text =>
  text
    .replace(
      /(\d+(?:\.\d+)?)% BW M \/ (\d+(?:\.\d+)?)% BW F/g,
      (_all, men, women) => `${state.settings.bracket === 'F' ? women : men}% of your bodyweight`,
    )
    .replace(/% BW\b(?! [MF]\b)/g, '% of your bodyweight')
    .replace(/% of (?:your )?1RM/g, '% of your max')
    .replace(/% of your (back squat|bench press|deadlift) 1RM/g, '% of your $1 max')
    .replace(/\b1RMs\b/g, 'one-rep maxes')
    .replace(/\b1RM\b/g, 'one-rep max');
