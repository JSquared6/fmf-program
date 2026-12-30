import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { viewMyEdit, wireEditor } from './editor.js';
import { viewMyRun, wireRun } from './run.js';
import { state } from '../../store/state.js';
import { runsOf } from '../../training/routines.js';
import { go } from '../../ui/router.js';

export function viewMy(mode, id) {
  if (mode === 'edit') return viewMyEdit(id);
  if (mode === 'run') return viewMyRun(id);
  const list = state.routines;
  return `<button class="back" data-back="#more">← More</button>
    <div class="cyc-head"><div class="row"><h2>My Workouts</h2><span class="spacer"></span><a class="btn small primary" href="#my/edit/new">+ New workout</a></div>
    <p>Build your own sessions from the book's exercises. Use them on rest weeks, between programs, or when you need something the program doesn't have.</p></div>
    <div class="list mt12">${
      list
        .map(r => {
          const runs = runsOf(r.id),
            last = runs.find(x => x.done);
          return `<div class="li"><a class="t nodeco cinherit" href="#my/run/${esc(r.id)}"><b>${esc(r.name)}</b><span>${r.items.length} exercise${r.items.length === 1 ? '' : 's'}${last ? ` · last done ${fmtDate(last.date)}` : ''}${runs.filter(x => x.done).length ? ` · ${runs.filter(x => x.done).length}× done` : ''}</span></a>
        <a class="btn small" href="#my/edit/${esc(r.id)}">Edit</a><a class="btn small primary" href="#my/run/${esc(r.id)}">Start</a></div>`;
        })
        .join('') ||
      (state.tombs.some(t => t && t.k === 'routines')
        ? `<div class="card empty-card"><b>All your workouts were deleted</b><p class="m0 muted">Build a new one, or restore a backup from Settings.</p><a class="btn primary wide" href="#my/edit/new">Build a workout</a></div>`
        : `<div class="card"><p class="m0 mb10">No workouts yet. Tap <b>+ New workout</b>, name it, and pick exercises from the book's list, or add your own. Sets, reps, and rest are up to you.</p><a class="btn primary wide" href="#my/edit/new">Build my first workout</a></div>`)
    }</div>`;
}

export const wireMyWorkouts = (mode, id) => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  if (mode === 'edit') wireEditor(id);
  if (mode === 'run') wireRun(id);
};
