/* FMF Program · Fuel tab: calories, protein, carbs, fat, history, weigh-ins (bodyweight and waist). Every field is optional. */
'use strict';

/* ======================= FOOD + WEIGH-IN ======================= */
function cycleNow() { const id = pickup(); return id ? SESS[id].track : 'c1'; }
function calTarget() {
  const m = +S.settings.maint; if (!m) return null;
  const t = cycleNow();
  if (['c2', 'c3', 'c4', 'c5'].includes(t)) return { lo: m - 500, hi: m - 300, why: 'Power through Speed & Peak: 300–500 below maintenance' };
  return { lo: m - 200, hi: m, why: t === 'c1' ? 'Hypertrophy: close to maintenance' : 'Close to maintenance' };
}
// Every number is optional. A blank stays blank (null), so totals and averages only count what was logged.
const MAC = [['cal', 'Calories', ''], ['p', 'Protein', ' g'], ['c', 'Carbs', ' g'], ['f', 'Fat', ' g']];
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
function dayTotals(entries) {
  const t = { cal: null, p: null, c: null, f: null };
  entries.forEach(e => MAC.forEach(([k]) => { const v = num(e[k]); if (v != null) t[k] = (t[k] || 0) + v; }));
  return t;
}
function viewFood(day) {
  const d = isDay(day) ? day : today();
  const items = S.food.filter(f => f.date === d);
  const tot = dayTotals(items);
  const b = bw(); const pLo = b ? Math.round(b * 0.7) : null, pHi = b ? Math.round(b * 1.0) : null;
  const ct = calTarget();
  const pct = (v, t) => (t && v) ? Math.min(100, v / t * 100) : 0;
  const show = (v, unit) => v == null ? '<span class="muted">—</span>' : `${Math.round(v)}${unit ? `<small>${unit}</small>` : ''}`;
  let h = `<div class="sec-h" style="margin-top:4px"><h2>Fuel</h2><input type="date" id="fDay" value="${d}" style="width:auto" aria-label="Day"></div>
  <div class="rings">
    <div class="ring"><small>Calories</small><b>${show(tot.cal)}</b><div class="bar"><span class="${ct && tot.cal >= ct.lo ? 'ok' : ''}" style="width:${pct(tot.cal, ct && ct.hi)}%"></span></div><small>${ct ? `Target ${ct.lo}–${ct.hi}` : 'Set maintenance in Settings'}</small></div>
    <div class="ring"><small>Protein</small><b>${show(tot.p, ' g')}</b><div class="bar"><span class="${pLo && tot.p >= pLo ? 'ok' : ''}" style="width:${pct(tot.p, pHi)}%"></span></div><small>${pLo ? `Target ${pLo}–${pHi} g` : 'Log bodyweight for a target'}</small></div>
    <div class="ring"><small>Carbs</small><b>${show(tot.c, ' g')}</b><small>Rough count</small></div>
    <div class="ring"><small>Fat</small><b>${show(tot.f, ' g')}</b><small>Rough count</small></div>
  </div>
  ${ct ? `<p class="muted" style="font-size:13px;margin:8px 0 0">${esc(ct.why)}.</p>` : ''}
  <form class="card stack" id="fAdd" style="margin-top:12px" autocomplete="off">
    <p class="muted" style="margin:0;font-size:13px">Log whatever you track. Every box is optional.</p>
    <div class="grid4">${MAC.map(([k, l, u]) => `<label class="f">${l}${u ? ' (g)' : ''}<input id="f_${k}" type="number" min="0" step="any" inputmode="decimal" placeholder="${{ cal: '600', p: '40', c: '60', f: '20' }[k]}"></label>`).join('')}</div>
    <label class="f">What was it? (optional)<input id="fL" placeholder="Lunch"></label>
    <button class="btn primary wide">Add</button></form>
  <div class="list" style="margin-top:10px">${items.map(f => `<div class="hrow"><div class="t">${esc(f.label || 'Entry')}<span>${MAC.filter(([k]) => num(f[k]) != null).map(([k, l, u]) => `${num(f[k])}${u || ' cal'} ${k === 'cal' ? '' : l.toLowerCase()}`.trim()).join(' · ')}</span></div><button class="del" data-delf="${esc(f.id)}">Delete</button></div>`).join('') || '<p class="empty">Nothing logged for this day yet.</p>'}</div>`;
  // history: one row per day, a dash where nothing was logged
  const byDay = {}; S.food.forEach(f => (byDay[f.date] = byDay[f.date] || []).push(f));
  const keys = Object.keys(byDay).sort().reverse().slice(0, 30);
  const days = Object.fromEntries(keys.map(k => [k, dayTotals(byDay[k])]));
  const cell = (v, u) => v == null ? '<span class="num muted">—</span>' : `<span class="num">${Math.round(v)}${u}</span>`;
  h += `<div class="sec-h"><h2>History</h2><span class="muted" style="font-size:12px">cal · protein · carbs · fat</span></div><div class="list">${keys.map(k => `<button class="day-row" data-day="${esc(k)}"><span>${fmtDate(k)}</span>${cell(days[k].cal, '')}${cell(days[k].p, ' g')}${cell(days[k].c, ' g')}${cell(days[k].f, ' g')}</button>`).join('') || '<p class="empty">Your daily totals show up here.</p>'}</div>`;
  if (keys.length) {
    const w = keys.slice(0, 7).map(k => days[k]);
    const av = k => { const v = w.map(x => x[k]).filter(x => x != null); return v.length ? `${Math.round(v.reduce((a, x) => a + x, 0) / v.length)}` : null; };
    const parts = [['cal', ' cal'], ['p', ' g protein'], ['c', ' g carbs'], ['f', ' g fat']].map(([k, u]) => av(k) && av(k) + u).filter(Boolean);
    if (parts.length) h += `<p class="muted" style="font-size:13px">Average over your last ${w.length} logged days (each counts only the days you logged it): ${parts.join(' · ')}</p>`;
  }
  // weigh-in
  const body = [...S.body].sort((a, b) => b.date.localeCompare(a.date));
  h += `<div class="sec-h"><h2>Weigh-In</h2></div>
  <form class="card stack" id="bAdd" autocomplete="off"><div class="grid3"><label class="f">Date<input type="date" id="bD" value="${today()}"></label><label class="f">Bodyweight<input id="bW" type="number" min="0" step="any" inputmode="decimal" placeholder="${U()}"></label><label class="f">Waist<input id="bWa" type="number" min="0" step="any" inputmode="decimal" placeholder="${LEN()}"></label></div>
  <button class="btn wide">Save weigh-in</button><p class="muted" style="font-size:12px;margin:0">Weigh in every Sunday morning before you eat or drink. Watch the trend over 3–4 weeks.</p></form>
  <div class="list" style="margin-top:10px">${body.map((x, i) => { const p = body[i + 1]; const dw = p && x.bw && p.bw ? (+showW(x.bw) - +showW(p.bw)).toFixed(1) : null; const dwa = p && x.waist && p.waist ? (+showLen(x.waist) - +showLen(p.waist)).toFixed(1) : null;
    return `<div class="hrow"><div class="t">${fmtDate(x.date)}<span>${x.bw ? `${fmtW(x.bw)}${dw != null ? ` (${dw > 0 ? '+' : ''}${dw})` : ''}` : ''}${x.waist ? ` · waist ${showLen(x.waist)} ${LEN()}${dwa != null ? ` (${dwa > 0 ? '+' : ''}${dwa})` : ''}` : ''}</span></div><button class="del" data-delb="${esc(x.id)}">Delete</button></div>`; }).join('') || '<p class="empty">No weigh-ins yet.</p>'}</div>`;
  return h;
}
AFTER.food = day => {
  const v = $('#view'); const d = isDay(day) ? day : today();
  $('#fDay').addEventListener('change', e => go('#food/' + e.target.value));
  $('#fAdd').addEventListener('submit', e => {
    e.preventDefault();
    const vals = Object.fromEntries(MAC.map(([k]) => [k, $('#f_' + k).value.trim()]));
    if (!Object.values(vals).some(Boolean)) return toast('Enter at least one number');
    if (vals.cal && !inRange(+vals.cal, 'cal')) return toast('Calories must be 0–20,000');
    if (['p', 'c', 'f'].some(k => vals[k] && !inRange(+vals[k], 'macro'))) return toast('Grams must be 0–2,000');
    S.food.push({ id: uid(), date: d, ...Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, v === '' ? null : roundFood(+v, k === 'cal' ? 'cal' : 'macro')])), label: $('#fL').value.trim() });
    save(); render(); toast('Added');
  });
  $('#bAdd').addEventListener('submit', e => { e.preventDefault(); const w = $('#bW').value.trim(), wa = $('#bWa').value.trim(); if (!w && !wa) return toast('Enter a weight or a waist');
    if (w && !inRange(+fromW(w), 'bw')) return toast(`Bodyweight must be ${showW(50)}–${showW(700)} ${U()}`);
    if (wa && !inRange(+fromLen(wa), 'waist')) return toast(`Waist must be ${showLen(15)}–${showLen(80)} ${LEN()}`);
    const bd = formDay($('#bD').value); if (!bd) return toast('Check the date');
    S.body.push({ id: uid(), date: bd, bw: w ? +fromW(w) : null, waist: wa ? +fromLen(wa) : null }); save(); render(); toast('Weigh-in saved'); });
  v.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.delf) confirmTap(b, 'Tap again', () => { S.food = S.food.filter(f => f.id !== b.dataset.delf); save(); render(); });
    if (b.dataset.delb) confirmTap(b, 'Tap again', () => { S.body = S.body.filter(f => f.id !== b.dataset.delb); save(); render(); });
    if (b.dataset.day) go('#food/' + b.dataset.day);
  });
};
