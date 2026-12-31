import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { plural } from '../../lib/words.js';
import { state } from '../../store/state.js';
import { runsOf } from '../../training/routines.js';
import { viewMyEdit, wireEditor } from './editor.js';
import { viewMyRun, wireRun } from './run.js';
/* #my: the workouts the user built. #my/edit/<id> edits one and #my/run/<id> does one. */

/** One saved workout, with when it was last done. */
function workoutRow({ id, name, items }) {
  const done = runsOf(id).filter(run => run.done);
  const history = done.length ? ` · last done ${fmtDate(done[0].date)} · ${done.length}× done` : '';
  return `<div class="li"><a class="t nodeco cinherit" href="#my/run/${esc(id)}"><b>${esc(name)}</b><span>${plural(items.length, 'exercise')}${history}</span></a>
        <a class="btn small" href="#my/edit/${esc(id)}">Edit</a><a class="btn small primary" href="#my/run/${esc(id)}">Start</a></div>`;
}

const allDeletedCard = `<div class="card empty-card"><b>All your workouts were deleted</b><p class="m0 muted">Build a new one, or restore a backup from Settings.</p><a class="btn primary wide" href="#my/edit/new">Build a workout</a></div>`;

const noneYetCard = `<div class="card"><p class="m0 mb10">No workouts yet. Tap <b>+ New workout</b>, name it, and pick exercises from the book's list, or add your own. Sets, reps, and rest are up to you.</p><a class="btn primary wide" href="#my/edit/new">Build my first workout</a></div>`;

/** The list of saved workouts, or how to begin. */
function viewList() {
  const hadWorkouts = state.tombs.some(tomb => tomb?.k === 'routines');
  const rows = state.routines.map(workoutRow).join('');
  return `<button class="back" data-back="#more">← More</button>
    <div class="cyc-head"><div class="row"><h2>My Workouts</h2><span class="spacer"></span><a class="btn small primary" href="#my/edit/new">+ New workout</a></div>
    <p>Build your own sessions from the book's exercises. Use them on rest weeks, between programs, or when you need something the program doesn't have.</p></div>
    <div class="list mt12">${rows || (hadWorkouts ? allDeletedCard : noneYetCard)}</div>`;
}

/** @param {'edit'|'run'} [mode] @param {string} [id] a workout, or 'new' */
export function viewMy(mode, id) {
  if (mode === 'edit') return viewMyEdit(id);
  return mode === 'run' ? viewMyRun(id) : viewList();
}

/** Makes #my work. @param {string} [mode] 'edit' or 'run' @param {string} [id] of the workout */
export function wireMyWorkouts(mode, id) {
  if (mode === 'edit') wireEditor(id);
  if (mode === 'run') wireRun(id);
}
