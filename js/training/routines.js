import { today } from '../lib/dates.js';
import { own, uid } from '../lib/objects.js';
import { save } from '../storage/save.js';
import { isFilledSet, setsOf } from '../store/sets.js';
import { state } from '../store/state.js';

const NOTE_PREVIEW = 60;

/** Logged sets of a custom workout are kept under the run's id with this in front. */
export const RUN_PREFIX = 'u-';

/** One of the user's own workouts, or undefined. */
export const routineById = id => state.routines.find(routine => routine.id === id);

/** Every time a workout was done, newest first. */
export const runsOf = routineId =>
  state.runs
    .filter(run => run.rid === routineId)
    .sort((one, two) => two.date.localeCompare(one.date) || two.ts - one.ts);

/** Forgets runs that were opened on another day and never logged anything. */
function pruneRuns() {
  /** True when at least one set of the run was logged. */
  const hasSets = run => {
    const id = RUN_PREFIX + run.id;
    return own(state.logs, id) && Object.keys(state.logs[id]).some(key => !key.startsWith('_'));
  };
  state.runs = state.runs.filter(run => run.done || run.date === today() || hasSets(run));
}

/** Today's unfinished run of a workout, or a new one. */
export function currentRun(routineId) {
  pruneRuns();
  let run = state.runs.find(
    other => other.rid === routineId && other.date === today() && !other.done,
  );
  if (!run) {
    run = { id: uid(), rid: routineId, date: today(), ts: Date.now(), done: false };
    state.runs.push(run);
    save();
  }
  return run;
}

/** One line about a run: how many sets, and the start of its note. */
export function runSummary(run) {
  if (!own(state.logs, RUN_PREFIX + run.id)) return 'No sets logged';
  const sets = setsOf(RUN_PREFIX + run.id).filter(isFilledSet);
  const note = run.notes ? ' · ' + run.notes.slice(0, NOTE_PREVIEW) : '';
  return `${sets.length} sets logged${note}`;
}
