/* FMF Program · Fuel tab (v1.8.0): meal slots, extras, day-total mode, calories burned beside the targets,
   and the weigh-in card. Every number is optional. Entry happens in sheets, never in forms left open on the page. */
'use strict';

/* ======================= TARGETS ======================= */
function cycleNow() { const id = pickup(); return id ? SESS[id].track : 'c1'; }
function calTarget() {
  const m = +S.settings.maint; if (!m) return null;
  const t = cycleNow();
  if (['c2', 'c3', 'c4', 'c5'].includes(t)) return { lo: m - 500, hi: m - 300, why: 'Power through Speed & Peak: 300–500 below maintenance' };
  return { lo: m - 200, hi: m, why: t === 'c1' ? 'Hypertrophy: close to maintenance' : 'Close to maintenance' };
}
const MAC = [['cal', 'Calories', ''], ['p', 'Protein', ' g'], ['c', 'Carbs', ' g'], ['f', 'Fat', ' g']];
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;

/* ======================= FUEL DAYS ======================= */
const SLOT_NAMES = { b: 'Breakfast', l: 'Lunch', n: 'Dinner', s: 'Snack' };
const fuelDay = d => S.fuel.find(r => r.date === d) || null;
// The day's record, made when the first number goes in. Its id comes from the date, so one day is always one record.
function fuelDayMake(d) { let r = fuelDay(d); if (!r) { r = { id: 'fd' + d.replace(/-/g, ''), date: d }; S.fuel.push(r); } return r; }
// A day's record is dropped once nothing is left in it.
function fuelTidy(r) { if (r && !FUEL_SLOTS.some(k => r[k]) && !r.t && !(r.x && r.x.length)) S.fuel = S.fuel.filter(x => x !== r); }
// Sums of [cal, p, c, f] arrays; a number stays null until something was logged for it.
function sumMeals(list) {
  const t = [null, null, null, null];
  for (const m of list) if (Array.isArray(m)) m.forEach((v, i) => { if (v != null && isFinite(v)) t[i] = (t[i] || 0) + v; });
  return t;
}
const mealsOf = r => r ? [...FUEL_SLOTS.map(k => r[k]), ...(r.x || []).map(e => e.v)].filter(Boolean) : [];
// The day's totals as { cal, p, c, f }. Day-total mode reads the total row when it has one; meal mode reads the meals
// when there are any. Either way the other is the fallback, so switching modes never hides what was logged.
function dayTotalOf(r) {
  if (!r) return { cal: null, p: null, c: null, f: null };
  const meals = mealsOf(r), mt = sumMeals(meals), tt = r.t ? sumMeals([r.t]) : null;
  const use = S.settings.fuelTotal ? (tt || (meals.length ? mt : null)) : (meals.length ? mt : tt);
  const v = use || [null, null, null, null];
  return { cal: v[0], p: v[1], c: v[2], f: v[3] };
}
const hasFuel = d => { const r = fuelDay(d); return !!r && (mealsOf(r).length > 0 || !!r.t); };
// "650 cal · 45 P · 70 C · 18 F", leaving out what wasn't logged
function mealLine(m) {
  if (!m) return '';
  return [m[0] != null ? `<b>${Math.round(m[0]).toLocaleString('en-US')}</b> cal` : '', m[1] != null ? `${trimN(m[1])} P` : '', m[2] != null ? `${trimN(m[2])} C` : '', m[3] != null ? `${trimN(m[3])} F` : ''].filter(Boolean).join(' · ');
}
const addDays = (d, n) => { const [y, m, dd] = d.split('-').map(Number), x = new Date(y, m - 1, dd + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const dayName = d => d === today() ? 'Today' : d === addDays(today(), -1) ? 'Yesterday' : fmtDate(d);

/* ======================= WEIGH-IN ======================= */
const lastBody = () => [...S.body].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
const lastWaist = () => [...S.body].filter(x => x.waist).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
function weighLine() {
  const b = lastBody(); if (!b) return null;
  const w = b.waist ? b : lastWaist(), r = w && heightIn() ? whtr(w.waist, heightIn()) : null;
  const parts = [b.bw ? fmtW(b.bw) : '', w ? `waist ${showLen(w.waist)} ${LEN()}` : '', r != null ? `ratio ${fmtRatio(r)}` : ''].filter(Boolean);
  const ago = daysSince(b.date);
  return { txt: parts.join(' · '), ago: ago === 0 ? 'today' : ago === 1 ? 'yesterday' : `${ago} days ago`, r };
}

/* ======================= FUEL SCREEN ======================= */
function viewFood(day) {
  if (day === 'history') return viewFuelHistory();
  const d = isDay(day) && day <= today() ? day : today();
  const r = fuelDay(d), tot = dayTotalOf(r);
  const b = bw(); const pLo = b ? Math.round(b * 0.7) : null, pHi = b ? Math.round(b * 1.0) : null;
  const ct = calTarget();
  const pct = (v, t) => (t && v) ? Math.min(100, v / t * 100) : 0;
  const n0 = v => v == null ? '—' : Math.round(v).toLocaleString('en-US');
  const burn = dayBurn(d);
  let h = `<div class="sec-h mt4 fuel-h"><h2>Fuel</h2><div class="dayswitch" role="group" aria-label="Day">
      <button class="ds-btn" data-dd="-1" aria-label="Day before">‹</button>
      <label class="ds-lbl"><span>${esc(dayName(d))}</span><input type="date" id="fDay" value="${esc(d)}" max="${today()}" aria-label="Pick a day"></label>
      <button class="ds-btn" data-dd="1" aria-label="Day after" ${d >= today() ? 'disabled' : ''}>›</button></div></div>
  <section class="card fuel-tgt" aria-label="Today against your targets">
    <div class="ft"><span class="k">Calories</span><b>${n0(tot.cal)}${ct ? `<small> / ${ct.hi.toLocaleString('en-US')}</small>` : ''}</b><div class="bar"><span class="${ct && tot.cal >= ct.lo ? 'ok' : ''}" data-pct="${pct(tot.cal, ct && ct.hi)}"></span></div></div>
    <div class="ft"><span class="k">Protein</span><b>${n0(tot.p)}${pHi ? `<small> / ${pHi} g</small>` : '<small> g</small>'}</b><div class="bar"><span class="${pLo && tot.p >= pLo ? 'ok' : ''}" data-pct="${pct(tot.p, pHi)}"></span></div></div>
    <div class="ft"><span class="k">Carbs</span><b>${n0(tot.c)}<small> g</small></b><span class="muted fs12">Rough count</span></div>
    <div class="ft"><span class="k">Fat</span><b>${n0(tot.f)}<small> g</small></b><span class="muted fs12">Rough count</span></div>
    <div class="ft-burn">${burn && !burn.need ? `<span>Burned in training</span><b>${fmtKcal(burn.kcal)} <small>(est.)</small></b>` : burn && burn.need ? '<span class="muted">Add a weigh-in to see calories burned.</span>' : ''}</div>
  </section>
  ${ct ? `<p class="muted fs12 m0 mt6">${esc(ct.why)}. Target ${ct.lo.toLocaleString('en-US')}–${ct.hi.toLocaleString('en-US')}.</p>` : `<p class="muted fs12 m0 mt6">Set your maintenance calories in Settings to see a calorie target.${pLo ? '' : ' Log a weigh-in for a protein target.'}</p>`}`;
  if (!S.fuel.length && !S.body.length) h += `<p class="empty mt10">Nothing logged yet. Tap a meal below to start, or use the ＋ button from any screen.</p>`;
  if (S.settings.fuelTotal) {
    h += `<div class="slots mt12"><button class="slot" data-slot="t"><b>Day total</b><span>${r && r.t ? mealLine(r.t) : '<span class="muted">— Tap to add</span>'}</span><i aria-hidden="true">${r && r.t ? '›' : '+'}</i></button></div>
      <p class="muted fs12 m0 mt6">Day total only is on. Turn it off in Settings to log by meal.</p>`;
  } else {
    h += `<div class="slots mt12">${FUEL_SLOTS.map(k => `<button class="slot" data-slot="${k}"><b>${SLOT_NAMES[k]}</b><span>${r && r[k] ? mealLine(r[k]) : '<span class="muted">— Tap to add</span>'}</span><i aria-hidden="true">${r && r[k] ? '›' : '+'}</i></button>`).join('')}
      ${(r && r.x || []).map(e => `<button class="slot" data-extra="${esc(e.id)}"><b>${esc(e.name || 'Entry')}</b><span>${mealLine(e.v)}</span><i aria-hidden="true">›</i></button>`).join('')}
      ${!r || !r.x || r.x.length < FUEL_EXTRAS_MAX ? '<button class="slot add" data-extra="new">+ Add entry (shake, pre-workout…)</button>' : ''}</div>`;
  }
  const wl = weighLine();
  h += `<section class="card weigh mt12"><div class="t"><span class="eyebrow">${wl ? `Last weigh-in · ${esc(wl.ago)}` : 'Weigh-in'}</span><b>${wl ? esc(wl.txt) : 'Bodyweight and waist set your targets'}</b>${wl && wl.r != null ? `<span class="muted fs12">${esc(whtrBand(wl.r))}</span>` : ''}</div>
    <button class="btn primary small" id="weighBtn">Weigh in</button></section>
  <p class="center mt10"><a class="linkbtn" href="#food/history">See history and averages</a></p>`;
  return h;
}
AFTER.food = day => {
  const v = $('#view');
  if (day === 'history') return wireFuelHistory();
  const d = isDay(day) && day <= today() ? day : today();
  $('#fDay').addEventListener('change', e => { if (isDay(e.target.value)) go('#food/' + (e.target.value > today() ? today() : e.target.value)); });
  v.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dd) { const n = addDays(d, +b.dataset.dd); if (n <= today()) go('#food/' + n); }
    else if (b.dataset.slot) mealSheet(d, b.dataset.slot);
    else if (b.dataset.extra) extraSheet(d, b.dataset.extra);
    else if (b.id === 'weighBtn') weighSheet();
  });
};

/* ---------- the meal sheet: four numbers, Same as yesterday, Save ---------- */
const MEAL_PH = { cal: '600', p: 'optional', c: 'optional', f: 'optional' };
function mealFields(m) {
  return `<div class="grid2 meal-f">${MAC.map(([k, l, u], i) => `<label class="f">${l}${u ? ' (g)' : ''}<input id="m_${k}" type="text" inputmode="decimal" autocomplete="off" placeholder="${MEAL_PH[k]}" value="${m && m[i] != null ? esc(trimN(m[i])) : ''}"></label>`).join('')}</div>`;
}
// The four boxes as [cal, p, c, f], or a message when a number is out of range. null when every box is empty.
function readMeal() {
  const vals = MAC.map(([k]) => $('#m_' + k).value.trim().replace(',', '.'));
  if (!vals.some(Boolean)) return null;
  for (let i = 0; i < 4; i++) if (vals[i] && (!isFinite(+vals[i]) || !inRange(+vals[i], i ? 'macro' : 'cal'))) return { err: i ? 'Grams must be 0–2,000' : 'Calories must be 0–20,000' };
  return { m: vals.map((x, i) => x === '' ? null : roundFood(+x, i ? 'macro' : 'cal')) };
}
function mealSheet(d, slot) {
  if (slot !== 't' && !FUEL_SLOTS.includes(slot)) return;
  const r = fuelDay(d), cur = r && r[slot], name = slot === 't' ? 'Day total' : SLOT_NAMES[slot];
  const y = fuelDay(addDays(d, -1)), ym = y && y[slot];
  sheet(`<div class="sheet-h"><h2>${esc(name)}</h2><button class="btn small" id="mSame" ${ym ? '' : 'disabled'}>Same as yesterday</button></div>
    <form class="stack" id="mForm" autocomplete="off">${mealFields(cur)}
    <p class="muted fs12 m0">Calories alone is fine. ${esc(dayName(d))}.</p>
    <button class="btn primary wide">Save ${esc(name.toLowerCase())}</button>
    <div class="row">${cur ? '<button type="button" class="btn small ghost" id="mClear">Clear this meal</button>' : ''}<span class="spacer"></span><button type="button" class="btn small" data-close>Close</button></div></form>`);
  const sm = $('#mSame'); if (sm && ym) sm.addEventListener('click', () => { MAC.forEach(([k], i) => { $('#m_' + k).value = ym[i] != null ? trimN(ym[i]) : ''; }); Haptic.tap(); });
  const f = $('#m_cal'); if (f && !cur) setTimeout(() => { try { f.focus(); } catch (e) { } }, 50);
  const cl = $('#mClear'); if (cl) cl.addEventListener('click', () => confirmTap(cl, 'Tap again to clear', () => { const rr = fuelDay(d); if (rr) { delete rr[slot]; fuelTidy(rr); } save(); closeSheet(); render(); toast(`${name} cleared`); }));
  $('#mForm').addEventListener('submit', e => {
    e.preventDefault(); const got = readMeal();
    if (!got) return toast('Enter at least one number');
    if (got.err) return toast(got.err);
    const rr = fuelDayMake(d); rr[slot] = cleanMeal(got.m); if (!rr[slot]) delete rr[slot]; fuelTidy(rr);
    save(); askPersist(); closeSheet(); render(); toast(`${name} saved`);
  });
}
/* ---------- extras: a named entry (Shake, Pre-workout), at most 12 a day ---------- */
function extraSheet(d, id) {
  const r = fuelDay(d), cur = id === 'new' ? null : (r && (r.x || []).find(e => e.id === id));
  if (id !== 'new' && !cur) return;
  if (!cur && r && r.x && r.x.length >= FUEL_EXTRAS_MAX) return toast(`A day holds up to ${FUEL_EXTRAS_MAX} extra entries`);
  sheet(`<div class="sheet-h"><h2>${cur ? esc(cur.name || 'Entry') : 'Add an Entry'}</h2><button class="btn small" data-close>Close</button></div>
    <form class="stack" id="mForm" autocomplete="off"><label class="f">Name (optional)<input id="xNameF" maxlength="30" placeholder="Shake" value="${cur ? esc(cur.name) : ''}"></label>${mealFields(cur && cur.v)}
    <button class="btn primary wide">Save</button>${cur ? '<button type="button" class="btn small ghost" id="xDel">Delete this entry</button>' : ''}</form>`);
  const del = $('#xDel'); if (del) del.addEventListener('click', () => confirmTap(del, 'Tap again to delete', () => { const rr = fuelDay(d); if (rr) { rr.x = (rr.x || []).filter(e => e.id !== id); if (!rr.x.length) delete rr.x; fuelTidy(rr); } save(); closeSheet(); render(); toast('Entry deleted'); }));
  $('#mForm').addEventListener('submit', e => {
    e.preventDefault(); const got = readMeal();
    if (!got) return toast('Enter at least one number');
    if (got.err) return toast(got.err);
    const name = $('#xNameF').value.trim().slice(0, 30), rr = fuelDayMake(d); rr.x = rr.x || [];
    const ex = rr.x.find(x => x.id === id);
    if (ex) { ex.name = name; ex.v = cleanMeal(got.m); } else rr.x.push({ id: uid(), name, v: cleanMeal(got.m) });
    save(); askPersist(); closeSheet(); render(); toast('Saved');
  });
}
/* ---------- the weigh-in sheet. Height is asked here the first time, so the waist-to-height ratio can show. ---------- */
function weighSheet() {
  const needH = !heightIn();
  sheet(`<div class="sheet-h"><h2>Weigh In</h2><button class="btn small" data-close>Close</button></div>
  <form class="stack" id="bAdd" autocomplete="off"><div class="grid2"><label class="f">Bodyweight (${U()})<input id="bW" type="text" inputmode="decimal" placeholder="${isKg() ? '84' : '185'}"></label><label class="f">Waist (${LEN()})<input id="bWa" type="text" inputmode="decimal" placeholder="optional"></label></div>
    ${needH ? `<label class="f" id="bHw">Height (${isKg() ? 'cm' : 'inches'})<input id="bH" type="text" inputmode="decimal" placeholder="${isKg() ? '178' : '70'}"></label><p class="muted fs12 m0">Asked once. With your waist it gives your waist-to-height ratio, and it sets your broad jump target.</p>` : ''}
    <label class="f">Date<input type="date" id="bD" value="${today()}" max="${today()}"></label>
    <button class="btn primary wide">Save weigh-in</button><p class="muted fs12 m0">Weigh in every Sunday morning before you eat or drink. Watch the trend over 3–4 weeks.</p></form>`);
  setTimeout(() => { try { $('#bW').focus(); } catch (e) { } }, 50);
  $('#bAdd').addEventListener('submit', e => {
    e.preventDefault(); const w = $('#bW').value.trim().replace(',', '.'), wa = $('#bWa').value.trim().replace(',', '.'), hv = needH ? $('#bH').value.trim().replace(',', '.') : '';
    if (!w && !wa) return toast('Enter a weight or a waist');
    if (w && (!isFinite(+w) || !inRange(+fromW(w), 'bw'))) return toast(`Bodyweight must be ${showW(50)}–${showW(700)} ${U()}`);
    if (wa && (!isFinite(+wa) || !inRange(+fromLen(wa), 'waist'))) return toast(`Waist must be ${showLen(15)}–${showLen(80)} ${LEN()}`);
    if (hv && (!isFinite(+hv) || !inRange(+fromLen(hv), 'height'))) return toast(`Height must be ${showLen(48)}–${showLen(96)} ${isKg() ? 'cm' : 'in'}`);
    const bd = formDay($('#bD').value); if (!bd) return toast('Check the date');
    if (hv) S.profile.height = trimN(+fromLen(hv));
    S.body.push({ id: uid(), date: bd, bw: w ? +fromW(w) : null, waist: wa ? +fromLen(wa) : null }); save(); askPersist(); closeSheet(); render();
    const r = wa && heightIn() ? whtr(+fromLen(wa), heightIn()) : null;
    toast(r != null ? `Weigh-in saved · ratio ${fmtRatio(r)}` : 'Weigh-in saved');
  });
}

/* ======================= HISTORY (Fuel → See history) ======================= */
function viewFuelHistory() {
  const keys = S.fuel.filter(r => hasFuel(r.date)).map(r => r.date).sort().reverse();
  const days = Object.fromEntries(keys.map(k => [k, dayTotalOf(fuelDay(k))]));
  const cell = (v, u) => v == null ? '<span class="num muted">—</span>' : `<span class="num">${Math.round(v)}${u}</span>`;
  const shown = keys.slice(0, 30);
  let h = `<button class="back" data-back="#food">← Fuel</button><div class="cyc-head"><h2>Fuel History</h2><p>Daily totals, newest first. A dash means nothing was logged for it.</p></div>`;
  if (keys.length) {
    const w = keys.slice(0, 7).map(k => days[k]);
    const av = k => { const v = w.map(x => x[k]).filter(x => x != null); return v.length ? { n: v.length, a: Math.round(v.reduce((a, x) => a + x, 0) / v.length) } : null; };
    const parts = [['cal', ' cal'], ['p', ' g protein'], ['c', ' g carbs'], ['f', ' g fat']].map(([k, u]) => { const x = av(k); return x && `${x.a.toLocaleString('en-US')}${u}`; }).filter(Boolean);
    if (parts.length) h += `<div class="card mt10"><b>Average</b><p class="m0 mt6">${parts.join(' · ')}</p><p class="muted fs12 m0 mt6">On your last ${w.length} logged ${w.length === 1 ? 'day' : 'days'}. Each number counts only the days you logged it.</p></div>`;
  }
  h += `<div class="sec-h"><h2>Days</h2><span class="muted fs12">cal · protein · carbs · fat</span></div><div class="list">${shown.map(k => `<a class="day-row" href="#food/${esc(k)}"><span>${fmtDate(k)}</span>${cell(days[k].cal, '')}${cell(days[k].p, ' g')}${cell(days[k].c, ' g')}${cell(days[k].f, ' g')}</a>`).join('') || '<p class="empty">Log a meal and your daily totals show up here.</p>'}</div>`;
  const body = [...S.body].sort((a, b) => b.date.localeCompare(a.date)), hh = heightIn();
  h += `<div class="sec-h"><h2>Weigh-Ins</h2></div><div class="list">${body.slice(0, 60).map((x, i) => { const p = body[i + 1]; const dw = p && x.bw && p.bw ? (+showW(x.bw) - +showW(p.bw)).toFixed(1) : null; const dwa = p && x.waist && p.waist ? (+showLen(x.waist) - +showLen(p.waist)).toFixed(1) : null;
    const r = x.waist && hh ? whtr(x.waist, hh) : null;
    return `<div class="hrow"><div class="t">${fmtDate(x.date)}<span>${x.bw ? `${fmtW(x.bw)}${dw != null ? ` (${dw > 0 ? '+' : ''}${dw})` : ''}` : ''}${x.waist ? ` · waist ${showLen(x.waist)} ${LEN()}${dwa != null ? ` (${dwa > 0 ? '+' : ''}${dwa})` : ''}` : ''}${r != null ? ` · ratio ${fmtRatio(r)}` : ''}</span></div><button class="del" data-delb="${esc(x.id)}">Delete</button></div>`; }).join('') || '<p class="empty">No weigh-ins yet. Tap Weigh in on Fuel.</p>'}</div>`;
  if (!hh && S.body.some(x => x.waist)) h += `<p class="muted fs13">Add your height in Settings → Your profile to see your waist-to-height ratio.</p>`;
  return h;
}
function wireFuelHistory() {
  $('#view').addEventListener('click', e => {
    const bk = e.target.closest('[data-back]'); if (bk) return go(bk.dataset.back);
    const b = e.target.closest('[data-delb]'); if (b) confirmTap(b, 'Tap again', () => { S.body = S.body.filter(f => f.id !== b.dataset.delb); save(); render(); });
  });
}
