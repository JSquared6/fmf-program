import { fmtDate, formDay, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { trimN } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { mmss, parseDur } from '../../lib/time.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, fromW, isKg } from '../../store/units.js';
import { cardioBurn, fmtKcal } from '../../training/calories.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

const KM = 1.609344;

export function cardioSheet(kind) {
  kind = kind === 'ruck' ? 'ruck' : 'run';
  sheet(`<div class="sheet-h"><h2>Log a Run or Ruck</h2><button class="btn small" data-close>Close</button></div>
    <form class="stack" id="cForm" autocomplete="off"><div class="seg" id="cKind"><button type="button" data-v="run" aria-pressed="${kind === 'run'}">Run</button><button type="button" data-v="ruck" aria-pressed="${kind === 'ruck'}">Ruck</button></div>
    <div class="grid2"><label class="f">Distance (${isKg() ? 'km' : 'miles'})<input id="cDist" type="text" inputmode="decimal" placeholder="${isKg() ? '5' : '3.1'}"></label><label class="f">Time<input id="cTime" type="text" inputmode="numeric" placeholder="28:30"></label></div>
    <label class="f" id="cPackW" ${kind === 'ruck' ? '' : 'hidden'}>Pack weight (${weightUnit()})<input id="cPack" type="text" inputmode="decimal" placeholder="${isKg() ? '20' : '45'}"></label>
    <label class="f">Date<input type="date" id="cDate" value="${today()}" max="${today()}"></label>
    <p class="muted fs12 m0">Time as minutes and seconds (28:30) or hours (1:05:00). Calories burned are estimated from it.</p>
    <button class="btn primary wide">Save</button></form>`);
  let k = kind;
  $('#cKind').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    k = b.dataset.v;
    $$('#cKind button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#cPackW').hidden = k !== 'ruck';
  });
  $('#cForm').addEventListener('submit', e => {
    e.preventDefault();
    const dv = +$('#cDist').value.trim().replace(',', '.'),
      mi = isKg() ? dv / KM : dv,
      sec = parseDur($('#cTime').value);
    if (!(mi >= 0.1 && mi <= 100)) return toast('Check the distance');
    if (!(sec >= 60 && sec <= 24 * 3600)) return toast('Check the time, for example 28:30');
    if (mi / (sec / 3600) > 16)
      return toast('That pace is faster than a world record. Check the time.');
    const pv = $('#cPack').value.trim().replace(',', '.'),
      pack = pv ? +fromW(pv) : null;
    if (k === 'ruck' && pv && !(pack >= 1 && pack <= 200)) return toast('Check the pack weight');
    const date = formDay($('#cDate').value);
    if (!date) return toast('Check the date');
    const c = { id: uid(), date, kind: k, mi: Math.round(mi * 100) / 100, sec: Math.round(sec) };
    if (k === 'ruck') c.pack = pack;
    state.cardio.push(c);
    save();
    askPersist();
    closeSheet();
    render();
    const w = cardioBurn(c);
    toast(`${k === 'ruck' ? 'Ruck' : 'Run'} saved${w.need ? '' : ` · ${fmtKcal(w.kcal)} (est.)`}`);
  });
}

// Progress → Runs and rucks: the latest five (all, or just one for its detail sheet), newest first, each with its pace and estimate.
// Rows open a detail sheet, where Delete lives (v1.9.0).
export function cardioList(all, only) {
  const list = [...state.cardio]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter(c => !only || c.id === only),
    shown = all ? list : list.slice(0, 5);
  const dist = mi => (isKg() ? `${trimN(Math.round(mi * KM * 100) / 100)} km` : `${trimN(mi)} mi`);
  const pace = c => `${mmss(c.sec / (isKg() ? c.mi * KM : c.mi))}/${isKg() ? 'km' : 'mi'}`;
  return shown
    .map(c => {
      const w = cardioBurn(c);
      const t =
        c.sec >= 3600
          ? `${Math.floor(c.sec / 3600)}:${String(Math.floor((c.sec % 3600) / 60)).padStart(2, '0')}:${String(c.sec % 60).padStart(2, '0')}`
          : mmss(c.sec);
      const inner = `<div class="t"><b>${c.kind === 'ruck' ? 'Ruck' : 'Run'} · ${esc(dist(c.mi))} in ${esc(t)}</b><span>${fmtDate(c.date)} · ${esc(pace(c))}${c.kind === 'ruck' && c.pack ? ` · ${esc(fmtW(c.pack))} pack` : ''}${w.need ? '' : ` · ${fmtKcal(w.kcal)} (est.)`}</span></div>`;
      return only
        ? `<div class="hrow">${inner}</div>`
        : `<button class="hrow li-btn" data-run="${esc(c.id)}">${inner}<span class="chev">›</span></button>`;
    })
    .join('');
}

export function runSheet(id) {
  const c = state.cardio.find(x => x.id === id);
  if (!c) return;
  const w = cardioBurn(c);
  sheet(`<div class="sheet-h"><h2>${c.kind === 'ruck' ? 'Ruck' : 'Run'}</h2><button class="btn small" data-close>Close</button></div>
    <div class="list">${cardioList(true, id)}</div>${w.need ? '<p class="muted fs13 m0">Add a weigh-in to see calories burned.</p>' : ''}
    <button class="btn wide" id="cDel" data-delc="${esc(id)}">Delete this ${c.kind === 'ruck' ? 'ruck' : 'run'}</button>`);
  $('#cDel').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to delete', () => {
      state.cardio = state.cardio.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
      toast('Deleted');
    }),
  );
}
