import { Haptic, Sfx } from '../../device/sound.js';
import { Awake } from '../../device/wake-lock.js';
import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { inline } from '../../lib/inline-text.js';
import { askWeight, checkSet, holdTimer, storeSet } from '../session/check-set.js';
import { exItem } from '../session/exercise-item.js';
import { missingText } from '../session/session-context.js';
import { askTyped } from '../session/typed-sets.js';
import { showExercise } from '../shared/how-to.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { customKindLoad } from '../../training/exercises.js';
import { currentRun, routineById, runSummary, runsOf } from '../../training/routines.js';
import { go, render } from '../../ui/router.js';

export function viewMyRun(rid) {
  const r = routineById(rid);
  const run = currentRun(rid),
    sid = 'u-' + run.id;
  const ctx = { missing: new Set(), wi: 0, lift: null };
  const blocks = r.items
    .map((it, i) => {
      const id = String.fromCharCode(65 + (i % 26));
      return `<section class="blk"><div class="blk-h"><span class="blk-id">${id}</span><h3>${esc(it.name)}</h3></div>
      <div class="meta"><span class="pill">${esc(it.sets)} sets</span>${it.rest ? `<span class="pill">Rest ${esc(it.rest)}</span>` : ''}</div>
      ${exItem(sid, id, { name: it.name, reps: it.reps, rpe: '', load: it.load, kindLoad: it.load || customKindLoad(it.name) }, it.sets, ctx, true, it.rest)}</section>`;
    })
    .join('');
  const past = runsOf(rid)
    .filter(x => x.done)
    .slice(0, 5);
  return `<button class="back" data-back="#my">← My Workouts</button>
    <header class="s-head"><div class="eyebrow">My Workout · ${fmtDate(run.date)}</div><h1>${esc(r.name)}</h1>
    ${r.notes ? `<p class="obj">${inline(r.notes)}</p>` : ''}
    <div class="row wrap6"><button class="pill tgl" id="awake" aria-pressed="${!!state.settings.keepAwake}">Screen stays on: ${state.settings.keepAwake ? 'On' : 'Off'}</button>
    <button class="pill tgl" id="autorest" aria-pressed="${!!state.settings.autoRest}">Auto rest timer: ${state.settings.autoRest ? 'On' : 'Off'}</button><a class="pill tgl nodeco" href="#my/edit/${esc(rid)}">Edit workout</a></div></header>
    ${ctx.missing.size ? `<p class="hint">${missingText(ctx.missing)} <a href="#progress">Add numbers</a></p>` : ''}
    <div class="blocks">${blocks}</div>
    <section class="blk mt10"><h3>Notes</h3><textarea class="notes" id="runNotes" placeholder="How did it go?">${esc(run.notes || '')}</textarea></section>
    <div class="complete-bar"><button class="btn ok wide" id="runDone">✓ Finish workout</button></div>
    ${past.length ? `<div class="sec-h"><h2>History</h2></div><div class="list">${past.map(x => `<div class="hrow"><div class="t">${fmtDate(x.date)}<span>${esc(runSummary(x))}</span></div></div>`).join('')}</div>` : ''}`;
}

export function wireRun(rid) {
  const v = $('#view');
  const run = currentRun(rid);
  if (state.settings.keepAwake) Awake.on('page');
  v.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tog !== undefined) {
      const w = v.querySelector(`.logwrap[data-for="${CSS.escape(b.dataset.tog)}"]`);
      w.hidden = !w.hidden;
      b.setAttribute('aria-expanded', !w.hidden);
    } else if (b.dataset.ex !== undefined) showExercise(+b.dataset.ex);
    else if (b.dataset.hold !== undefined) holdTimer(b);
    else if (b.dataset.f === 'ok') {
      if (!askWeight(b)) checkSet(b);
    } else if (b.id === 'awake') {
      state.settings.keepAwake = !state.settings.keepAwake;
      save();
      state.settings.keepAwake ? Awake.on('page') : Awake.off('page');
      render();
    } else if (b.id === 'autorest') {
      state.settings.autoRest = !state.settings.autoRest;
      save();
      render();
    } else if (b.id === 'runDone')
      askTyped('u-' + run.id, v, () => {
        run.done = true;
        save();
        Rest.stop(true);
        Sfx.triad();
        Haptic.win();
        toast('Workout logged');
        go('#my');
      });
  });
  v.addEventListener('change', e => {
    if (e.target.closest('.set')) storeSet(e.target.closest('.set'));
  });
  v.addEventListener('input', e => {
    if (e.target.closest('.set')) storeSet(e.target.closest('.set'), true);
    if (e.target.id === 'runNotes') {
      run.notes = e.target.value;
      save();
    }
  });
}
