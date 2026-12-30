import { today } from '../lib/dates.js';
import { uid } from '../lib/objects.js';
import { save } from '../storage/save.js';
import { S } from '../store/state.js';

export function routineById(id) {
  return S.routines.find(r => r.id === id);
}

export function runsOf(rid) {
  return S.runs
    .filter(r => r.rid === rid)
    .sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
}

/* ---------- run a workout ---------- */
function pruneRuns() {
  S.runs = S.runs.filter(
    r =>
      r.done ||
      r.date === today() ||
      (S.logs['u-' + r.id] && Object.keys(S.logs['u-' + r.id]).some(k => !k.startsWith('_'))),
  );
}

export function currentRun(rid) {
  pruneRuns();
  // today's unfinished run, or a new one
  let run = S.runs.find(x => x.rid === rid && x.date === today() && !x.done);
  if (!run) {
    run = { id: uid(), rid, date: today(), ts: Date.now(), done: false };
    S.runs.push(run);
    save();
  }
  return run;
}

export function runSummary(run) {
  const o = S.logs['u-' + run.id];
  if (!o) return 'No sets logged';
  const sets = Object.entries(o)
    .filter(([k, a]) => !k.startsWith('_') && Array.isArray(a))
    .reduce((n, [, a]) => n + a.filter(x => x && (x.w || x.r || x.t || x.ok)).length, 0);
  return `${sets} sets logged${run.notes ? ' · ' + run.notes.slice(0, 60) : ''}`;
}
