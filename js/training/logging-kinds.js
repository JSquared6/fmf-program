import { exIndex } from './exercises.js';

const REPS_TRACKED = /\b(?:pull|chin|push|sit)-ups?\b/i; // the 2-minute tests and the pull-up max

const NO_LOAD_TO_TRACK =
  /\b(?:jump|throw|slam|halo|band(?:ed)?|pull-apart|ab rollout|sprint|shuttle|burpee|leg blaster|complex|plate arc)\b/i;

export function logKind(ex) {
  if (ex.test) return 'r'; // On-Ramp's four tests: the result sets the reps of the weeks after it
  const kind = moveKind(ex),
    name = String(ex.name || ''),
    reps = String(ex.reps || '').toLowerCase(),
    load = String(ex.load || '').toLowerCase();
  if (kind === 'done' || /\b(?:sprint|shuttle|strides?)\b/i.test(name)) return 'done';
  if (/for time/i.test(name)) return 't';
  if (/^plank$/i.test(name)) return kind === 'wt' ? 'wt' : 't';
  if (/\bsandbag\b/i.test(name)) return 'done';
  if (/\brun\b|\bintervals?\b|\brepeats\b|\bjog\b/i.test(name)) {
    const d = /^(?:\d+ × )?(\d+)\s*(m|yd)\b/.exec(reps); // a short leg inside a circuit is only checked off
    return kind === 'r' || (d && +d[1] * (d[2] === 'yd' ? 0.9144 : 1) < 400) ? 'done' : 't';
  }
  if (/^farmer carry/i.test(name)) return 'w';
  if (kind === 'r')
    return (REPS_TRACKED.test(name) && !/clapping/i.test(name)) ||
      /combine (?:push press|deadlift) reps/.test(reps)
      ? 'r'
      : 'done';
  if (kind === 'wr' && !load && REPS_TRACKED.test(name) && !/weighted|vest/i.test(name)) return 'r'; // your own workout, load left blank
  if (kind === 'wr') return NO_LOAD_TO_TRACK.test(name) || /\b20 in\b/.test(load) ? 'done' : 'wr';
  return 'done';
}

export function moveKind(ex) {
  const name = String(ex.name || ''),
    reps = String(ex.reps || '').toLowerCase(),
    load = String(ex.kindLoad || ex.load || '').toLowerCase();
  const bw = !load || /^bodyweight|^no added|^none/.test(load);
  const weighted =
    !bw &&
    /\d|bell|sandbag|dumbbell|kettlebell|barbell|plate|vest|bag|pack|bar\b|choice|rpe|heavier|lighter/.test(
      load,
    );
  if (/for time/i.test(name) || /^\d+ total\b/.test(reps))
    return weighted && !/combine bracket|sandbag/.test(load) ? 'wt' : 't';
  if (
    /^\d+(?:\.\d+)?(?:[–-]\d+)?\s*(?:s|sec|seconds|min)\b|^\d+:\d{2}|s of continuous|\d+ s each|, then \d+ s/.test(
      reps,
    )
  )
    return weighted ? 'wt' : 't';
  if (/\d+\s*(?:yd|m)\b|suicide|trips|lengths|\d+ ?(?:mile|miles)\b/.test(reps))
    return weighted ? 'w' : 't';
  if (/\bvest\b/.test(load)) return 'wr'; // bodyweight, or a vest once you're strong enough
  if (/round(?! up)|squats, \d+ lunges|\bcomplex\b/.test(reps) || /leg blaster|complex/i.test(name))
    return weighted ? 'w' : 'done';
  if (bw || /combine pull-up max|push-up score|sit-up score|test max/.test(load + ' ' + reps))
    return 'r';
  if (/combine (?:push press|deadlift) reps/.test(reps)) return 'r'; // the bracket load is fixed; reps are the score
  return 'wr';
}

// On-Ramp and hand-written blocks: "Name · reps · load" lines become loggable when the name is a known exercise.
export function lineEx(line) {
  const parts = line.split(' · '),
    name = parts[0].replace(/^\d+\.\s*/, '');
  return parts.length > 1 && exIndex(name) != null
    ? { name, reps: parts[1], load: parts.slice(2).join(' · '), rpe: '' }
    : null;
}
