import { dayFor, feelOf } from '../../training/readiness.js';

export const sessCtx = s => ({
  light: dayFor(s.id) !== s.day,
  sick: feelOf(s.id) === 'sick',
  missing: new Set(),
  askedAny: new Set(),
  asked: new Set(),
  wi: s.wi,
  lift: null,
});

export function sessHint(ctx) {
  ctx.askedAny.forEach(k => ctx.missing.delete(k)); // the block asks for these itself
  return ctx.missing.size
    ? `<p class="hint">${missingText(ctx.missing)} <a href="#progress">Add them</a></p>`
    : '';
}

export function missingText(m) {
  const w = [];
  if (m.has('1rm')) w.push('your one-rep maxes');
  if (m.has('goal')) w.push('your Strength Ladder goals');
  if (m.has('two')) w.push('a 2-mile time');
  if (m.has('pull')) w.push('a pull-up max');
  if (m.has('pt')) w.push('push-up and sit-up scores');
  if (m.has('combine')) w.push('a Combine result');
  if (m.has('bw')) w.push('your bodyweight');
  if (m.has('ruck')) w.push('a ruck test');
  if (m.has('ort')) w.push('your On-Ramp Week 1 tests');
  return `Log ${w.join(', ').replace(/, ([^,]*)$/, ' and $1')} and the app fills in the numbers for this workout.`;
}
