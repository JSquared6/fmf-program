/* FMF Program · Body (v1.15.0): bodyweight, waist, height and the waist-to-height ratio on one screen (#food/body),
   the weigh-in sheet, and the calorie target worked out from what you ate and how your weight moved.
   Trends and estimates are worked out on screen, never saved. */
'use strict';

/* ======================= WEIGHT TREND ======================= */
const lastOf = k => [...S.body].filter(x => x[k]).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
const agoWords = d => { const n = daysSince(d); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
// Pounds a week over the last 3 weeks, or null until there are 3 weigh-ins at least 2 weeks apart.
function weightRate(D) {
  const t = today(), w = weighIns({ from: addDays(t, -20), to: t }, D, 'bw');
  if (w.length < 3 || dayGap(w[0].d, w[w.length - 1].d) < 14) return null;
  const s = slope(w.map(p => ({ x: dayNum(p.d), y: p.lb }))); return s == null ? null : s * 7;
}
function rateWords(lb) {
  if (lb == null) return '';
  const v = +fmtNum(isKg() ? lb * KG : lb, 1);
  return !v ? 'Holding steady' : `${v < 0 ? 'Down' : 'Up'} ${Math.abs(v)} ${U()} a week`;
}
// The smoothed line: each weigh-in pulls it part of the way, more after a longer gap, so one odd day barely moves it.
function trendOf(list) {
  let t = null, prev = null;
  return list.map(p => { if (t == null) t = p.v; else t += (1 - Math.exp(-dayGap(prev, p.d) / 14)) * (p.v - t); prev = p.d; return { ...p, t }; });
}

/* ======================= MAINTENANCE AND THE TARGET ======================= */
// Maintenance from the last 3 weeks: average eaten, adjusted for the weight trend (about 3,500 kcal per lb).
// Today isn't finished, so it's left out. So is a day under half of a usual day: a meal was probably not logged.
function maintEstimate(D) {
  const t = today(), w = weighIns({ from: addDays(t, -20), to: t }, D, 'bw');
  const all = avgOver('cal', { from: addDays(t, -21), to: addDays(t, -1) }, D).vals.filter(v => v > 0).sort((a, b) => a - b);
  const mid = all.length ? all[Math.floor(all.length / 2)] : 0, days = all.filter(v => v >= mid / 2), n = days.length, rate = weightRate(D);
  const o = { ready: false, n, w: w.length, need: `Log calories on 14 of 21 days (${n} so far) and weigh in 3 times over 2 weeks (${w.length} so far).` };
  if (n < 14 || rate == null) return o;
  const avg = mean(days), est = Math.round((avg - rate * 500) / 50) * 50;
  if (est < 1000 || est > 6000) return { ...o, need: 'Your weigh-ins jump around too much to estimate yet. Weigh in at the same time of day.' };
  return { ready: true, n, w: w.length, avg, rate, est };
}
// After a weigh-in, at most once a week: offer a new target when the estimate is 100 or more off the saved one.
// Never offered when the target would be very low. That usually means meals are missing from the log.
const TARGET_FLOOR = { M: 1500, F: 1200 };
function targetOffer() {
  const e = maintEstimate(dashData()); if (!e.ready) return null;
  const cur = +S.settings.maint, asked = S.settings.nudged.target;
  if (isDay(asked) && daysSince(asked) < 7) return null;
  if (cur && Math.abs(e.est - cur) < 100) return null;
  const next = calTarget(e.est); return next.lo < TARGET_FLOOR[S.settings.bracket] ? null : { e, next, now: calTarget() };
}
function targetSheet(o) {
  const n = v => Math.round(v).toLocaleString('en-US'), { e, next, now } = o, dv = now ? next.hi - now.hi : 0;
  const row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  S.settings.nudged.target = today(); save();
  sheet(`${sheetTop(now ? 'Your New Target' : 'Your Calorie Target')}<div><b class="big">${n(next.lo)} to ${n(next.hi)}</b><p class="muted m0">calories a day${dv ? `, ${dv > 0 ? 'up' : 'down'} ${n(Math.abs(dv))} from now` : ''}</p></div>
    <dl class="tgt">${row('You ate, on average', `${n(e.avg)} a day`)}${row('Your weight', rateWords(e.rate).toLowerCase())}${row('So you burn about', `${n(e.est)} a day`)}</dl>
    <p class="muted fs14 m0">From ${e.n} days of meals and ${e.w} weigh-ins in the last 3 weeks. ${esc(next.why)}. An estimate, not medical advice.</p>
    <button class="btn primary wide" id="tgtUse">Use this target</button><button class="btn ghost wide" data-close>${now ? `Keep ${n(now.lo)} to ${n(now.hi)}` : 'Not now'}</button>`);
  $('#tgtUse').addEventListener('click', () => { S.settings.maint = String(e.est); save(); closeSheet(); render(); toast('Target updated'); });
}

/* ======================= BODY SCREEN (#food/body) ======================= */
let bodyRange = '12w', bodyAll = false;   // for this visit
const fmtHeight = h => { if (isKg()) return `${Math.round(h * 2.54)} cm`; const r = Math.round(h * 2) / 2, ft = Math.floor(r / 12); return `${ft}′${trimN(r - ft * 12)}″`; };
// "70", "5'10", "5 10" or "5-10" in inches; a plain number of centimetres in kg mode. '' when blank, null when it makes no sense.
function readHeight(v) {
  v = String(v || '').trim().replace(',', '.'); if (!v) return '';
  const m = !isKg() && v.match(/^([4-7])\s*(?:'|′|’|-|\s|ft)\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|”|''|in)?$/);
  const h = m ? (+m[2] < 12 ? +m[1] * 12 + +m[2] : NaN) : +fromLen(v);
  return isFinite(h) && h > 0 && inRange(h, 'height') ? trimN(h) : null;
}
const heightErr = () => isKg() ? 'Height must be 122–243 cm' : "Height must be 48–96 inches, like 70 or 5'10";
function bodyChart(k, r, D) {
  const run = addDays(r.from, -180), from = D.first && D.first > run ? D.first : run;   // earlier weigh-ins settle the line before the chart starts
  const all = trendOf(weighIns({ from, to: r.to }, D, k)), at = new Map(all.map(p => [p.d, p]));
  const pts = [...eachDay(r.from, r.to)].map(d => { const p = at.get(d); return { v: p ? p.t : null, raw: p ? [p.v] : [], label: shortDay(d) }; });
  return lineChart2(pts, { dp: 1, unit: ' ' + (k === 'bw' ? U() : LEN()), plain: true });
}
function viewBody() {
  const D = dashData(), r = rangeOf(bodyRange, D), lw = lastOf('bw'), la = lastOf('waist'), h = heightIn(), ratio = la && h ? whtr(la.waist, h) : null;
  const inW = weighIns(r, D, 'bw'), inA = weighIns(r, D, 'waist');
  const dA = inA.length > 1 ? +trimN(inA[inA.length - 1].v - inA[0].v) : null;
  const list = [...S.body].sort((a, b) => b.date.localeCompare(a.date)), shown = bodyAll ? list : list.slice(0, 3);
  let o = `<button class="back" data-back="#food">← Fuel</button><div class="sec-h page-h mt4"><h2>Body</h2><button class="btn primary" id="weighBtn">Weigh in</button></div>
    <div class="seg seg3" role="group" aria-label="Range">${[['4w', '4 weeks'], ['12w', '12 weeks'], ['yr', 'Year']].map(([k, l]) => `<button type="button" data-br="${k}" aria-pressed="${k === bodyRange}">${l}</button>`).join('')}</div>
    <section class="card stack mt12 bd"><div class="bd-h"><b class="big">${lw ? esc(fmtW(lw.bw)) : 'Weight'}</b><span class="muted fs14">${rateWords(weightRate(D))}</span></div>
      ${!lw ? '<p class="muted m0">Weigh in once a week, before you eat or drink, to see your trend.</p>' : inW.length ? bodyChart('bw', r, D) : '<p class="muted m0">No weigh-ins in this range.</p>'}
      ${inW.length > 2 ? '<p class="muted fs12 m0">Dots are weigh-ins. The line smooths out the daily swings.</p>' : ''}</section>
    <section class="card stack mt12 bd"><div class="bd-h"><b class="big">${la ? `${esc(showLen(la.waist))} ${LEN()} waist` : 'Waist'}</b><span class="muted fs14">${dA == null ? '' : dA ? `${dA < 0 ? 'Down' : 'Up'} ${trimN(Math.abs(dA))} ${LEN()}` : 'No change'}</span></div>
      ${!la ? '<p class="muted m0">Add your waist when you weigh in.</p>' : inA.length ? bodyChart('waist', r, D) : '<p class="muted m0">No waist measurements in this range.</p>'}
      <div class="bd-f"><span>${ratio != null ? `Waist to height <b>${fmtRatio(ratio)}</b> <span class="${ratio < 0.5 ? 'c-ok' : 'muted'}">${esc(whtrBand(ratio).split(' · ')[0].toLowerCase())}</span>` : '<span class="muted">Waist to height</span>'}</span><button class="linkbtn" id="htBtn">${h ? `Height ${fmtHeight(h)}` : 'Add your height'}</button></div></section>`;
  if (list.length) o += `<div class="slots mt12">${shown.map(x => `<button class="slot wi" data-wi="${esc(x.id)}"><span>${esc(fmtDate(x.date))}</span><span class="num">${x.bw ? esc(fmtW(x.bw)) : '—'}</span><span class="num">${x.waist ? `${esc(showLen(x.waist))} ${LEN()}` : '—'}</span><i aria-hidden="true">›</i></button>`).join('')}
    ${list.length > 3 ? `<button class="slot more" id="wiAll">${bodyAll ? 'Show fewer' : `See all ${list.length} weigh-ins`}</button>` : ''}</div>`;
  return o;
}
function wireBody() {
  $('#view').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back) go(b.dataset.back);
    else if (b.dataset.br) { bodyRange = b.dataset.br; render(); }
    else if (b.dataset.wi) weighSheet(b.dataset.wi);
    else if (b.id === 'weighBtn') weighSheet();
    else if (b.id === 'htBtn') heightSheet();
    else if (b.id === 'wiAll') { bodyAll = !bodyAll; render(); }
  });
}
function heightSheet() {
  const h = heightIn();
  sheet(`${sheetTop('Height')}<form class="stack" id="hForm" autocomplete="off"><label class="f">${isKg() ? 'Centimetres' : "Inches, or feet and inches like 5'10"}<input id="hV" type="text" inputmode="${isKg() ? 'decimal' : 'text'}" value="${h ? esc(isKg() ? String(Math.round(h * 2.54)) : trimN(h)) : ''}" placeholder="${isKg() ? '178' : '70'}"></label>
    <p class="muted fs14 m0">Used for your waist-to-height ratio and your broad jump target.</p><button class="btn primary wide">Save height</button></form>`);
  $('#hForm').addEventListener('submit', e => { e.preventDefault(); const v = readHeight($('#hV').value); if (!v) return toast(heightErr()); S.profile.height = v; save(); closeSheet(); render(); toast('Height saved'); });
}

/* ---------- the weigh-in sheet, new or to fix an old one. Height is asked the first time, so the ratio can show. ---------- */
function weighSheet(id) {
  const cur = id ? S.body.find(x => x.id === id) : null; if (id && !cur) return;
  const units = S.settings.units, needH = !cur && !heightIn(), lw = cur ? null : lastOf('bw'), la = cur ? null : lastOf('waist');
  const f = (i, l, v, last) => `<label class="f">${l}<input id="${i}" class="lg" type="text" inputmode="decimal" value="${esc(v)}">${last ? `<span class="last">Last time ${esc(last)}</span>` : ''}</label>`;
  sheet(`${sheetTop(cur ? 'Edit Weigh-In' : 'Weigh In')}
  <form class="stack" id="bAdd" autocomplete="off"><div class="grid2">${f('bW', `Bodyweight (${U()})`, cur ? showW(cur.bw) : '', lw && showW(lw.bw))}${f('bWa', `Waist (${LEN()})`, cur ? showLen(cur.waist) : '', la && showLen(la.waist))}</div>
    ${needH ? `<label class="f" id="bHw">Height (${isKg() ? 'cm' : "inches, or 5'10"})<input id="bH" type="text" inputmode="${isKg() ? 'decimal' : 'text'}" placeholder="${isKg() ? '178' : '70'}"></label><p class="muted fs14 m0">Asked once. It gives your waist-to-height ratio.</p>` : ''}
    <label class="f">Date<input type="date" id="bD" value="${cur ? esc(cur.date) : today()}" max="${today()}"></label>
    <button class="btn primary wide">Save weigh-in</button>${cur ? '<button type="button" class="btn small ghost" id="bDel">Delete this weigh-in</button>' : ''}</form>`);
  if (!cur) $('#bW').focus();
  const del = $('#bDel'); if (del) del.addEventListener('click', () => confirmTap(del, 'Tap again to delete', () => { S.body = S.body.filter(x => x.id !== id); save(); closeSheet(); render(); toast('Weigh-in deleted'); }));
  $('#bAdd').addEventListener('submit', e => {
    e.preventDefault(); if (S.settings.units !== units) { closeSheet(); return toast('Units changed. Enter it again'); }   // changed in another tab
    const w = $('#bW').value.trim().replace(',', '.'), wa = $('#bWa').value.trim().replace(',', '.');
    if (!w && !wa) return toast('Enter a weight or a waist');
    if (w && (!isFinite(+w) || !inRange(+fromW(w), 'bw'))) return toast(`Bodyweight must be ${showW(50)}–${showW(700)} ${U()}`);
    if (wa && (!isFinite(+wa) || !inRange(+fromLen(wa), 'waist'))) return toast(`Waist must be ${showLen(15)}–${showLen(80)} ${LEN()}`);
    const hv = needH ? readHeight($('#bH').value) : ''; if (hv === null) return toast(heightErr());
    const bd = formDay($('#bD').value); if (!bd) return toast('Check the date');
    if (hv) S.profile.height = hv;
    // a box left as it was keeps its exact stored number (no drift from kg or cm rounding)
    const vals = { date: bd, bw: w ? (cur && w === showW(cur.bw) ? cur.bw : +fromW(w)) : null, waist: wa ? (cur && wa === showLen(cur.waist) ? cur.waist : +fromLen(wa)) : null };
    if (cur) S.body = S.body.map(x => x.id === id ? { ...x, ...vals } : x); else S.body.push({ id: uid(), ...vals });
    save(); askPersist(); closeSheet(); render(); toast('Weigh-in saved');
    const o = !cur && w && targetOffer(); if (o) targetSheet(o);
  });
}
