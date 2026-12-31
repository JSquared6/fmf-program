import { dayFor, feelOf } from '../../training/readiness.js';

/**
 * A fresh context for one drawing of a session. The blocks add to it which numbers they needed and asked for.
 * @returns {import('../../training/loads.js').LoadContext & { light: boolean, sick: boolean }} light: a lighter day
 */
export const sessCtx = session => ({
  light: dayFor(session.id) !== session.day,
  sick: feelOf(session.id) === 'sick',
  missing: new Set(),
  askedAny: new Set(),
  asked: new Set(),
  wi: session.wi,
  lift: null,
});

/** The hint above a workout: the numbers it needs that no block asks for itself. */
export function sessHint(ctx) {
  ctx.askedAny.forEach(number => ctx.missing.delete(number));
  return ctx.missing.size
    ? `<p class="hint">${missingText(ctx.missing)} <a href="#progress">Add them</a></p>`
    : '';
}

/** What each missing number is called, in the order they are listed. */
const MISSING_NAMES = {
  '1rm': 'your one-rep maxes',
  goal: 'your Strength Ladder goals',
  two: 'a 2-mile time',
  pull: 'a pull-up max',
  pt: 'push-up and sit-up scores',
  combine: 'a Combine result',
  bw: 'your bodyweight',
  ruck: 'a ruck test',
  ort: 'your On-Ramp Week 1 tests',
};

/** "Log your bodyweight and a ruck test and the app fills in…" @param {Set<string>} missing keys of MISSING_NAMES */
export function missingText(missing) {
  const names = Object.entries(MISSING_NAMES)
    .filter(([number]) => missing.has(number))
    .map(([, name]) => name);
  const list = names.join(', ').replace(/, ([^,]*)$/, ' and $1');
  return `Log ${list} and the app fills in the numbers for this workout.`;
}
