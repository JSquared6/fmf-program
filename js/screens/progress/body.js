import { lineChart2 } from '../../lib/charts.js';
import { addDays, eachDay, fmtDate, formDay, shortDay, today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { trimN } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import {
  fmtW,
  fromLen,
  fromW,
  inRange,
  isKg,
  lengthUnit,
  showLen,
  showW,
  weightUnit,
} from '../../store/units.js';
import { lastOf, rateWords, trendOf, weightRate } from '../../training/body.js';
import { dashData, weighIns } from '../../training/progress-data.js';
import { rangeOf } from '../../training/ranges.js';
import { fmtRatio, heightIn, whtr, whtrBand } from '../../training/standards.js';
import { go, render } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

const sheetTop = t =>
  `<div class="sheet-h"><h2>${esc(t)}</h2><button type="button" class="sheet-x" data-close aria-label="Close">✕</button></div>`;

let bodyRange = '12w',
  bodyAll = false; // for this visit

const fmtHeight = h => {
  if (isKg()) return `${Math.round(h * 2.54)} cm`;
  const r = Math.round(h * 2) / 2,
    ft = Math.floor(r / 12);
  return `${ft}′${trimN(r - ft * 12)}″`;
};

// "70", "5'10", "5 10" or "5-10" in inches; a plain number of centimetres in kg mode. '' when blank, null when it makes no sense.
function readHeight(v) {
  v = String(v || '')
    .trim()
    .replace(',', '.');
  if (!v) return '';
  const m =
    !isKg() && v.match(/^([4-7])\s*(?:'|′|’|-|\s|ft)\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|”|''|in)?$/);
  const h = m ? (+m[2] < 12 ? +m[1] * 12 + +m[2] : NaN) : +fromLen(v);
  return isFinite(h) && h > 0 && inRange(h, 'height') ? trimN(h) : null;
}

const heightErr = () =>
  isKg() ? 'Height must be 122–243 cm' : "Height must be 48–96 inches, like 70 or 5'10";

function bodyChart(k, r, D) {
  const run = addDays(r.from, -180),
    from = D.first && D.first > run ? D.first : run; // earlier weigh-ins settle the line before the chart starts
  const all = trendOf(weighIns({ from, to: r.to }, D, k)),
    at = new Map(all.map(p => [p.d, p]));
  const pts = [...eachDay(r.from, r.to)].map(d => {
    const p = at.get(d);
    return { v: p ? p.t : null, raw: p ? [p.v] : [], label: shortDay(d) };
  });
  return lineChart2(pts, {
    dp: 1,
    unit: ' ' + (k === 'bw' ? weightUnit() : lengthUnit()),
    plain: true,
  });
}

export function viewBody() {
  const D = dashData(),
    r = rangeOf(bodyRange, D),
    lw = lastOf('bw'),
    la = lastOf('waist'),
    h = heightIn(),
    ratio = la && h ? whtr(la.waist, h) : null;
  const inW = weighIns(r, D, 'bw'),
    inA = weighIns(r, D, 'waist');
  const dA = inA.length > 1 ? +trimN(inA[inA.length - 1].v - inA[0].v) : null;
  const list = [...state.body].sort((a, b) => b.date.localeCompare(a.date)),
    shown = bodyAll ? list : list.slice(0, 3);
  let o = `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Body</h2><button class="btn primary" id="weighBtn">Weigh in</button></div>
    <div class="seg seg3" role="group" aria-label="Range">${[
      ['4w', '4 weeks'],
      ['12w', '12 weeks'],
      ['yr', 'Year'],
    ]
      .map(
        ([k, l]) =>
          `<button type="button" data-br="${k}" aria-pressed="${k === bodyRange}">${l}</button>`,
      )
      .join('')}</div>
    <section class="card stack mt12 bd"><div class="bd-h"><b class="big">${lw ? esc(fmtW(lw.bw)) : 'Weight'}</b><span class="muted fs14">${rateWords(weightRate(D))}</span></div>
      ${!lw ? '<p class="muted m0">Weigh in once a week, before you eat or drink, to see your trend.</p>' : inW.length ? bodyChart('bw', r, D) : '<p class="muted m0">No weigh-ins in this range.</p>'}
      ${inW.length > 2 ? '<p class="muted fs12 m0">Dots are weigh-ins. The line smooths out the daily swings.</p>' : ''}</section>
    <section class="card stack mt12 bd"><div class="bd-h"><b class="big">${la ? `${esc(showLen(la.waist))} ${lengthUnit()} waist` : 'Waist'}</b><span class="muted fs14">${dA == null ? '' : dA ? `${dA < 0 ? 'Down' : 'Up'} ${trimN(Math.abs(dA))} ${lengthUnit()}` : 'No change'}</span></div>
      ${!la ? '<p class="muted m0">Add your waist when you weigh in.</p>' : inA.length ? bodyChart('waist', r, D) : '<p class="muted m0">No waist measurements in this range.</p>'}
      <div class="bd-f"><span>${ratio != null ? `Waist to height <b>${fmtRatio(ratio)}</b> <span class="${ratio < 0.5 ? 'c-ok' : 'muted'}">${esc(whtrBand(ratio).split(' · ')[0].toLowerCase())}</span>` : '<span class="muted">Waist to height</span>'}</span><button class="linkbtn" id="htBtn">${h ? `Height ${fmtHeight(h)}` : 'Add your height'}</button></div></section>`;
  if (list.length)
    o += `<div class="slots mt12">${shown.map(x => `<button class="slot wi" data-wi="${esc(x.id)}"><span>${esc(fmtDate(x.date))}</span><span class="num">${x.bw ? esc(fmtW(x.bw)) : '—'}</span><span class="num">${x.waist ? `${esc(showLen(x.waist))} ${lengthUnit()}` : '—'}</span><i aria-hidden="true">›</i></button>`).join('')}
    ${list.length > 3 ? `<button class="slot more" id="wiAll">${bodyAll ? 'Show fewer' : `See all ${list.length} weigh-ins`}</button>` : ''}</div>`;
  return o;
}

export const wireBody = () => {
  $('#view').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.back) go(b.dataset.back);
    else if (b.dataset.br) {
      bodyRange = b.dataset.br;
      render();
    } else if (b.dataset.wi) weighSheet(b.dataset.wi);
    else if (b.id === 'weighBtn') weighSheet();
    else if (b.id === 'htBtn') heightSheet();
    else if (b.id === 'wiAll') {
      bodyAll = !bodyAll;
      render();
    }
  });
};

function heightSheet() {
  const h = heightIn();
  sheet(`${sheetTop('Height')}<form class="stack" id="hForm" autocomplete="off"><label class="f">${isKg() ? 'Centimetres' : "Inches, or feet and inches like 5'10"}<input id="hV" type="text" inputmode="${isKg() ? 'decimal' : 'text'}" value="${h ? esc(isKg() ? String(Math.round(h * 2.54)) : trimN(h)) : ''}" placeholder="${isKg() ? '178' : '70'}"></label>
    <p class="muted fs14 m0">Used for your waist-to-height ratio and your broad jump target.</p><button class="btn primary wide">Save height</button></form>`);
  $('#hForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = readHeight($('#hV').value);
    if (!v) return toast(heightErr());
    state.profile.height = v;
    save();
    closeSheet();
    render();
    toast('Height saved');
  });
}

/* ---------- the weigh-in sheet, new or to fix an old one. Height is asked the first time, so the ratio can show. ---------- */
export function weighSheet(id) {
  const cur = id ? state.body.find(x => x.id === id) : null;
  if (id && !cur) return;
  const units = state.settings.units,
    needH = !cur && !heightIn(),
    lw = cur ? null : lastOf('bw'),
    la = cur ? null : lastOf('waist');
  const f = (i, l, v, last) =>
    `<label class="f">${l}<input id="${i}" class="lg" type="text" inputmode="decimal" value="${esc(v)}">${last ? `<span class="last">Last time ${esc(last)}</span>` : ''}</label>`;
  sheet(`${sheetTop(cur ? 'Edit Weigh-In' : 'Weigh In')}
  <form class="stack" id="bAdd" autocomplete="off"><div class="grid2">${f('bW', `Bodyweight (${weightUnit()})`, cur ? showW(cur.bw) : '', lw && showW(lw.bw))}${f('bWa', `Waist (${lengthUnit()})`, cur ? showLen(cur.waist) : '', la && showLen(la.waist))}</div>
    ${needH ? `<label class="f" id="bHw">Height (${isKg() ? 'cm' : "inches, or 5'10"})<input id="bH" type="text" inputmode="${isKg() ? 'decimal' : 'text'}" placeholder="${isKg() ? '178' : '70'}"></label><p class="muted fs14 m0">Asked once. It gives your waist-to-height ratio.</p>` : ''}
    <label class="f">Date<input type="date" id="bD" value="${cur ? esc(cur.date) : today()}" max="${today()}"></label>
    <button class="btn primary wide">Save weigh-in</button>${cur ? '<button type="button" class="btn small ghost" id="bDel">Delete this weigh-in</button>' : ''}</form>`);
  if (!cur) $('#bW').focus();
  const del = $('#bDel');
  if (del)
    del.addEventListener('click', () =>
      confirmTap(del, 'Tap again to delete', () => {
        state.body = state.body.filter(x => x.id !== id);
        save();
        closeSheet();
        render();
        toast('Weigh-in deleted');
      }),
    );
  $('#bAdd').addEventListener('submit', e => {
    e.preventDefault();
    if (state.settings.units !== units) {
      closeSheet();
      return toast('Units changed. Enter it again');
    } // changed in another tab
    const w = $('#bW').value.trim().replace(',', '.'),
      wa = $('#bWa').value.trim().replace(',', '.');
    if (!w && !wa) return toast('Enter a weight or a waist');
    if (w && (!isFinite(+w) || !inRange(+fromW(w), 'bw')))
      return toast(`Bodyweight must be ${showW(50)}–${showW(700)} ${weightUnit()}`);
    if (wa && (!isFinite(+wa) || !inRange(+fromLen(wa), 'waist')))
      return toast(`Waist must be ${showLen(15)}–${showLen(80)} ${lengthUnit()}`);
    const hv = needH ? readHeight($('#bH').value) : '';
    if (hv === null) return toast(heightErr());
    const bd = formDay($('#bD').value);
    if (!bd) return toast('Check the date');
    if (hv) state.profile.height = hv;
    // a box left as it was keeps its exact stored number (no drift from kg or cm rounding)
    const vals = {
      date: bd,
      bw: w ? (cur && w === showW(cur.bw) ? cur.bw : +fromW(w)) : null,
      waist: wa ? (cur && wa === showLen(cur.waist) ? cur.waist : +fromLen(wa)) : null,
    };
    if (cur) state.body = state.body.map(x => (x.id === id ? { ...x, ...vals } : x));
    else state.body.push({ id: uid(), ...vals });
    save();
    askPersist();
    closeSheet();
    render();
    toast('Weigh-in saved');
  });
}
