import { esc } from '../../lib/dom.js';
import { wholeNumberIn } from '../../lib/numbers.js';
import { own } from '../../lib/objects.js';
import { mmss } from '../../lib/time.js';
import { REAR_DELT } from '../../program/flows/flow-list.js';
import { state } from '../../store/state.js';
import { timerBtn } from '../../timers/clock.js';
import { effort, effortKind, plainRpe } from '../../training/effort.js';
import { annotate, liftOf, loadsFor } from '../../training/loads.js';
import { lineEx, logKind } from '../../training/logging-kinds.js';
import { exLink } from '../shared/links.js';
import { askHTML } from './ask-numbers.js';
import { setRows } from './set-rows.js';

const USUAL_SETS = 3; // when the program doesn't say
const MOST_SETS = 12;
const MOST_SETS_UNCLEAR = 10; // when the number of sets is written with words around it

/** "5 / 5 / 3" as one text per set. */
const perSet = text =>
  String(text || '')
    .split('/')
    .map(part => part.trim());

/** How many set rows to show. A lighter day never hides a set that is already logged. */
function setCount(sid, key, rounds, ctx) {
  const most = /^\d+$/.test(rounds) ? MOST_SETS : MOST_SETS_UNCLEAR;
  const loggedSets = ctx.light && own(state.logs, sid) ? (state.logs[sid][key] || []).length : 0;
  return Math.min(most, Math.max(wholeNumberIn(rounds) || USUAL_SETS, loggedSets));
}

/** The reps and the effort of an exercise, in words. `rule` is the reps with the user's own number, when they're a share of a test. */
function repsAndEffort(exercise, kind, rule) {
  const isBareNumber = /^\d+(?:–\d+)?$/.test(exercise.reps);
  // a movement that is only checked off has no reps column to say what the number means
  const reps = kind === 'done' && isBareNumber ? `${exercise.reps} reps` : exercise.reps;
  return [
    reps && `<b>${rule || esc(plainRpe(reps))}</b>`,
    exercise.rpe && esc(effort(exercise.rpe, effortKind(exercise))),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The button that counts down a test, such as 2 minutes of push-ups. */
const testTimer = seconds =>
  `<div class="blk-timer">${timerBtn({ mode: 'down', secs: seconds, label: `${mmss(seconds)} test` }, '2-minute timer')}<span class="muted">Counts down ${mmss(seconds)}</span></div>`;

/** A small line under the exercise. */
const subLine = html => `<div class="ex-sub">${html}</div>`;

/**
 * One exercise of a workout: its name, the work, the user's weights, and the rows of sets.
 * @param {string} sid the session, or "u-…" for a run of an own workout
 * @param {string} key its place in the workout, "C" or "C:1"
 * @param {{ name: string, reps: string, load?: string, rpe?: string, how?: string, secs?: number, test?: boolean }} written
 *   as the program has it
 * @param {string|number} rounds how many sets
 * @param {import('../../training/loads.js').LoadContext} ctx
 * @param {string} [rest] the rest after each set, as written
 */
export function exItem(sid, key, written, rounds, ctx, rest) {
  // A workout where face pulls were logged before v1.13.0 keeps showing them, not the fly that replaced them.
  const loggedNames = own(state.logs, sid) && state.logs[sid]._names;
  const wasFacePull = written.name === REAR_DELT && loggedNames && loggedNames[key] === 'Face Pull';
  const exercise = wasFacePull ? { ...written, name: 'Face Pull' } : written;
  const { name, load, how, secs: testSeconds } = exercise;
  Object.assign(ctx, { lift: liftOf(name), name, sid });

  // reps written as a share of a test ("25% of your Combine pull-up max"): the number shows beside the rule and in the boxes
  const rule = /\d% of/.test(exercise.reps || '') ? annotate(exercise.reps, ctx) : '';
  const ruleReps = /→ (\d+) reps/.exec(rule);
  const kind = logKind(exercise);
  const loadLine = load && load !== 'bodyweight' ? subLine(annotate(load, ctx)) : '';
  const rows = {
    sid,
    key,
    name,
    count: setCount(sid, key, rounds, ctx),
    reps: ruleReps ? [ruleReps[1]] : perSet(exercise.reps),
    loads: loadsFor(load, ctx),
    rest,
    kind,
    isTest: exercise.test,
  };
  return `<div class="ex"><div class="ex-name">${exLink(name)}</div>
    ${subLine(repsAndEffort(exercise, kind, rule))}${loadLine}${how ? subLine(esc(how)) : ''}${testSeconds ? testTimer(testSeconds) : ''}${askHTML(exercise, ctx)}
    <div class="logwrap" data-for="${esc(key)}">${setRows(rows)}</div></div>`;
}

/** A written line as an exercise with sets, or null when it isn't one. "3 × 10" in its reps means 3 sets. */
export function lineItem(sid, key, line, ctx, rounds) {
  const exercise = lineEx(line);
  if (!exercise) return null;
  const sets = exercise.reps.match(/^(\d+) ×/)?.[1];
  return exItem(sid, key, exercise, sets || rounds || USUAL_SETS, ctx);
}

/** The rounds of a circuit written above its exercises, "4 rounds. Work steadily…": one check per round. 0 when it doesn't say. */
export function lineRounds(block) {
  for (const line of block.lines || []) {
    const rounds = /^(\d+) rounds?\./.exec(line);
    if (rounds) return rounds[1];
  }
  return 0;
}
