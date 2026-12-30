import { fmtDate, today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { cfgSummary } from '../../program/timer-config.js';
import { liftForm } from '../progress/lift-sheet.js';
import { showExercise, showFlow, showQuickFlow } from '../shared/how-to.js';
import { linkNames } from '../shared/links.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { timerBtn } from '../../timers/clock.js';
import { detectTimer } from '../../training/timer-text.js';
import { md } from '../../ui/markdown.js';
import { go, render } from '../../ui/router.js';

export const LIBS = {
  gut: { name: 'Gut Check Library', data: () => TY.gut },
  hotel: { name: 'Hotel WODs', data: () => TY.hotel },
  wod: { name: 'WOD Library', data: () => TY.wods },
};

// One timer per lettered part ("**C. 20 Leg Blasters · For Time**") that reads as timed, plus a stopwatch for the whole workout.
function libTimers(it, k) {
  const parts = it.md.split(/\n(?=\*\*[A-Z]\. )/).filter(p => /^\*\*[A-Z]\. /.test(p));
  const out = [];
  parts.forEach(p => {
    const title = (p.match(/^\*\*[A-Z]\. ([^*]+)\*\*/) || [])[1] || '';
    if (/warm-up|tribute|flow|cool/i.test(title)) return;
    const rounds = +((p.match(/Rounds?:\s*(\d+)/i) || [])[1] || 0) || null;
    const c = detectTimer(p.replace(/\*\*/g, ''), {
      rounds,
      rest: (p.match(/Rest:\s*([^\n]+)/i) || [])[1],
    });
    if (c && !(c.mode === 'up' && out.some(x => x.c.mode === 'up')))
      out.push({ c, title: title.trim() });
  });
  if (!out.some(x => x.c.mode === 'up'))
    out.push({
      c: { mode: 'up', label: 'Stopwatch' },
      title: k === 'gut' ? 'Whole gut check, for time' : 'Stopwatch',
    });
  out.forEach(x => {
    if (/^(how it works|the work|workout)$/i.test(x.title) || !x.title)
      x.title = k === 'gut' ? 'Whole gut check, for time' : 'Stopwatch';
  });
  return out
    .map(
      x =>
        `<div class="blk-timer">${timerBtn(x.c, x.title)}${cfgSummary(x.c) === x.title ? '' : `<span class="muted">${esc(cfgSummary(x.c))}</span>`}</div>`,
    )
    .join('');
}

// One line under a library group saying when it's for.
const GROUP_NOTES = {
  'The Scheduled Seven': 'Already in your plan. Each one comes up on its scheduled day.',
  'Additional Gut Checks':
    'Yours any time you want a hard benchmark: between programs, on a long weekend, or to go above and beyond.',
};

export function viewLib(k, gi, ii) {
  const L = LIBS[k];
  const D = L.data();
  if (gi != null && ii != null) {
    const g = D.groups[+gi],
      it = g && g.items[+ii];
    const id = `${k}-${gi}-${ii}`,
      dates = state.libDone[id] || [];
    const ctx = { missing: new Set(), wi: 0, lift: null };
    return `<button class="back" data-back="#lib/${k}">← ${esc(L.name)}</button>
      <header class="s-head"><div class="eyebrow">${esc(g.group)}</div><h1>${esc(it.title)}</h1>
      ${dates.length ? `<span class="pill">✓ Done ${dates.length}× · last ${fmtDate(dates[dates.length - 1])}</span>` : ''}</header>
      <div class="lib-timers">${libTimers(it, k)}</div>
      <div class="card">${linkNames(md(it.md, { ...ctx, links: true }))}</div>
      <div class="complete-bar"><div class="row"><button class="btn" id="libLift">+ Log a lift</button><button class="btn ok grow" id="libDone">✓ Done today</button></div></div>`;
  }
  return `<button class="back" data-back="#more/workouts">← Additional Workouts</button><div class="cyc-head"><h2>${esc(L.name)}</h2></div>
    <details class="card m0 mt10 mb10"><summary><b>How to use it</b></summary>${md(D.about)}</details>
    ${D.groups
      .map((g, gi) => ({ g, gi }))
      .filter(x => gi == null || x.gi === +gi)
      .map(
        ({ g, gi }) =>
          `<div class="sec-h"><h2 class="h-group">${esc(g.group)}</h2></div>${GROUP_NOTES[g.group] ? `<p class="muted group-note">${GROUP_NOTES[g.group]}</p>` : ''}<div class="list">${g.items
            .map((it, ii) => {
              const id = `${k}-${gi}-${ii}`,
                n = (state.libDone[id] || []).length;
              const m = it.md.match(/\*\*Expect:\*\*\s*([^\n]+)|\*\*Objective:\*\*\s*([^\n]+)/);
              return `<a class="li ${n ? 'done' : ''}" href="#lib/${k}/${gi}/${ii}"><div class="t"><b>${esc(it.title)}</b><span>${esc(m ? m[1] || m[2] : '')}</span></div><span class="chev">›</span></a>`;
            })
            .join('')}</div>`,
      )
      .join('')}`;
}

export const wireLibrary = (k, gi, ii) => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const b = e.target.closest('[data-back]');
    if (b) go(b.dataset.back);
    const x = e.target.closest('[data-ex]');
    if (x) showExercise(+x.dataset.ex);
    const f = e.target.closest('[data-flow]');
    if (f) showFlow(+f.dataset.flow);
    const q = e.target.closest('[data-qflow]');
    if (q) showQuickFlow(q.dataset.qflow);
  });
  const d = $('#libDone');
  if (d)
    d.addEventListener('click', () => {
      const id = `${k}-${gi}-${ii}`;
      (state.libDone[id] = state.libDone[id] || []).push(today());
      save();
      render();
      toast('Logged as done today');
    });
  const l = $('#libLift');
  if (l) l.addEventListener('click', liftForm);
};
