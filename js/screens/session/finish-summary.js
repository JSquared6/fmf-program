import { $, esc } from '../../lib/dom.js';
import { SESS, isDone, seqOf, trackOf } from '../../program/sessions.js';
import { TESTS } from '../../program/standards.js';
import { sessPRs } from './check-set.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { weightUnit, showW } from '../../store/units.js';
import { workoutBurn } from '../../training/calories.js';
import { fmtVal } from '../../training/standards.js';
import { sessStart, sessVolume } from '../../training/workout-state.js';
import { sheet } from '../../ui/sheet.js';

// The finish summary (v1.9.0): time, about kcal, sets, new PRs, volume against the same day last week, notes, what's next.
export function celebrate(id) {
  const seq = seqOf(id),
    nx = seq[seq.indexOf(id) + 1],
    s = SESS[id],
    t = trackOf(s.track);
  const w = workoutBurn(id, state.done[id]),
    t0 = sessStart(id),
    el = t0 ? (Date.now() - t0) / 1000 : 0;
  const sec = el > 0 && el < 6 * 3600 ? el : 0,
    quick = sec > 0 && sec < 60; // the real time, never the planned one
  const v = sessVolume(id),
    prev = seq[seq.indexOf(id) - 5],
    pv = prev ? sessVolume(prev).vol : 0;
  const pct = v.vol && pv ? Math.round(((v.vol - pv) / pv) * 100) : null;
  const prs = [...(sessPRs.get(id) || new Map()).entries()];
  const res = state.tests
    .filter(x => x.sid === id)
    .map(x => [TESTS[x.type].label, fmtVal(x.type, x.value)])
    .concat(
      state.combine
        .filter(x => x.sid === id)
        .slice(-1)
        .map(x => ['Phantoms Combine', `${x.tot} / 36`]),
    );
  const stat = (big, unit, lbl) =>
    `<div class="sum-stat"><b class="big-v">${big}${unit ? `<small> ${unit}</small>` : ''}</b><span>${lbl}</span></div>`;
  sheet(`<div class="sheet-h"><h2>Workout done</h2><button class="btn small" data-close>Close</button></div><p class="saved-msg" role="status">Done. Saved on this phone.</p>${weekRow(id)}
    <section class="card sum-card"><div class="eyebrow">${esc(t.name)}${t.weeks.length > 1 ? ' · ' + esc(s.week.label) : ''} · Session ${s.n}</div><h3 class="m0">${esc(s.day.session)}</h3>
      <div class="sum-row">${stat(quick ? 'Under 1' : sec ? Math.round(sec / 60) : '—', sec ? 'min' : '', 'Time')}${stat(w && w.kcal && !quick ? '~' + w.kcal.toLocaleString('en-US') : '—', '', w && w.need ? 'kcal (needs a weigh-in)' : 'kcal (est.)')}${res.length && !v.sets ? stat(res.length, '', res.length === 1 ? 'Result' : 'Results') : stat(v.sets, '', 'Sets')}</div></section>
    ${res.length ? `<section class="card mt10"><span class="eyebrow">Saved to Progress</span><div class="list">${res.map(([n, x]) => `<div class="hrow"><div class="t"><b>${esc(n)}</b></div><span>${esc(x)}</span></div>`).join('')}</div></section>` : ''}
    ${prs.length ? `<section class="card mt10"><span class="eyebrow">New PRs</span><div class="list">${prs.map(([n, x]) => `<div class="hrow"><span class="pr-tag">PR</span><div class="t"><b>${esc(n)}</b></div><span>${x.w ? esc(showW(x.w)) + ' × ' : ''}${esc(x.r)}${x.w ? '' : ' reps'}</span></div>`).join('')}</div></section>` : ''}
    ${v.vol ? `<div class="card row mt10"><span>Volume</span><span class="spacer"></span><b>${esc(showW(v.vol))} ${weightUnit()}</b>${pct != null ? `<span class="${pct >= 0 ? 'c-ok' : 'muted'} ml8">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs last week</span>` : ''}</div>` : ''}
    <label class="f mt10">How did it go? (optional)<textarea class="notes" id="sumNotes">${esc(state.notes[id] || '')}</textarea></label>
    ${nx ? `<a class="btn primary wide" href="#s/${nx}" data-close>Next: ${esc(SESS[nx].day.day)} · ${esc(SESS[nx].day.session)}</a>` : ''}
    <a class="btn wide" href="#train" data-close>Back to Train</a>`);
  const n = $('#sumNotes');
  if (n)
    n.addEventListener('input', () => {
      state.notes[id] = n.value;
      save();
      const pn = $('#sNotes');
      if (pn) pn.value = n.value;
    });
}

// This week on the finish summary: one mark per day, and the day just done fills in.
function weekRow(id) {
  const w = SESS[id].week,
    n = w.ids.filter(isDone).length;
  if (w.ids.length < 2) return '';
  return `<div class="wk-fin"><div class="wk-pips" aria-hidden="true">${w.ids.map(x => `<i class="${isDone(x) ? 'ok' : ''}${x === id ? ' new' : ''}">${isDone(x) ? '✓' : ''}</i>`).join('')}</div><span>${n === w.ids.length ? 'Week done. Every session.' : `${n} of ${w.ids.length} this week`}</span></div>`;
}
