/* FMF Program · Fuel tab (v1.8.0, simpler in v1.12.0): what's left today, meals, and the way in to Body.
   Every number is optional. Entry happens in sheets, never in forms left open on the page. Body is in body.js. */
'use strict';

/* ======================= TARGETS ======================= */
function cycleNow() { const id = pickup(); return id ? SESS[id].track : 'c1'; }
function calTarget(m = +S.settings.maint) {
  if (!m) return null;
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

/* ======================= FUEL SCREEN ======================= */
const lastBody = () => [...S.body].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
// "1,155 calories left of 2,600". With no target it's what was eaten. Past the top of the target it says how far over.
function leftLine(v, top, one, unit, cls) {
  const n = x => Math.round(x).toLocaleString('en-US'), u = unit ? ' ' + unit : '';
  const [big, words] = top == null ? [v == null ? '—' : n(v) + u, `${one} eaten`] : v > top ? [n(v - top) + u, `${one} over`] : [n(top - (v || 0)) + u, `${one} left`];
  return `<div class="ft ${cls}"><div class="ft-l"><span><b>${big}</b> ${words}</span>${top == null ? '' : `<span class="muted fs14">of ${n(top)}${u}</span>`}</div>${top == null ? '' : `<div class="bar"><span data-pct="${Math.min(100, (v || 0) / top * 100).toFixed(1)}"></span></div>`}</div>`;
}
// A meal in one short line: calories and protein. The rest shows when the meal is opened.
function mealShort(m) {
  const parts = [m[0] != null ? `${Math.round(m[0]).toLocaleString('en-US')} <span class="muted">cal</span>` : '', m[1] != null ? `${trimN(m[1])} <span class="muted">g protein</span>` : ''].filter(Boolean);
  return parts.length ? parts.join(' · ') : mealLine(m);
}
function viewFood(day) {
  if (day === 'history') return viewFuelHistory();
  if (day === 'body') return viewBody();
  const d = isDay(day) && day <= today() ? day : today();
  const r = fuelDay(d), tot = dayTotalOf(r), b = bw(), ct = calTarget(), burn = dayBurn(d);
  const row = (attr, name, m) => `<button class="slot" ${attr}><b>${esc(name)}</b><span>${m ? mealShort(m) : ''}</span><i class="${m ? '' : 'ac'}" aria-hidden="true">${m ? '›' : '+'}</i></button>`;
  const rest = [tot.c != null ? `Carbs ${Math.round(tot.c)} g` : '', tot.f != null ? `Fat ${Math.round(tot.f)} g` : '', burn && !burn.need ? `Training burned ${fmtKcal(burn.kcal)} (est.)` : ''].filter(Boolean).join(' · ');
  let h = `<div class="sec-h mt4 fuel-h"><h2>Fuel</h2><div class="dayswitch" role="group" aria-label="Day">
      <button class="ds-btn" data-dd="-1" aria-label="Day before">‹</button>
      <label class="ds-lbl"><span>${esc(dayName(d))}</span><input type="date" id="fDay" value="${esc(d)}" max="${today()}" aria-label="Pick a day"></label>
      <button class="ds-btn" data-dd="1" aria-label="Day after" ${d >= today() ? 'disabled' : ''}>›</button></div></div>
  <section class="card fuel-tgt" aria-label="The day against your targets">
    ${leftLine(tot.cal, ct && ct.hi, 'calories', '', 'main')}${leftLine(tot.p, b ? Math.round(b) : null, 'protein', 'g', '')}
    ${rest ? `<p class="muted fs14 m0">${rest}</p>` : ''}${burn && burn.need ? '<p class="muted fs14 m0">Add a weigh-in to see calories burned.</p>' : ''}
    ${ct ? '' : '<p class="muted fs14 m0">Log your meals and weigh in for 3 weeks and the app works out your calorie target. Know it already? <a href="#settings">Set it in Settings</a>.</p>'}
  </section>`;
  if (S.settings.fuelTotal) h += `<div class="slots mt12">${row('data-slot="t"', 'Day total', r && r.t)}</div>`;
  else h += `<div class="slots mt12">${FUEL_SLOTS.map(k => row(`data-slot="${k}"`, SLOT_NAMES[k], r && r[k])).join('')}${(r && r.x || []).map(e => row(`data-extra="${esc(e.id)}"`, e.name || 'Other', e.v)).join('')}${!r || !r.x || r.x.length < FUEL_EXTRAS_MAX ? row('data-extra="new"', 'Other', null) : ''}</div>`;
  const D = dashData(), lw = lastOf('bw'), la = lastOf('waist'), rate = rateWords(weightRate(D));
  h += `<section class="card weigh mt12"><a class="t nodeco cinherit" href="#food/body"><span class="grow"><b>${lw || la ? [lw && esc(fmtW(lw.bw)), la && `${esc(showLen(la.waist))} ${LEN()} waist`].filter(Boolean).join(' · ') : 'Body'}</b><span class="muted fs14">${lw || la ? rate || `Last weigh-in ${esc(agoWords(lastBody().date))}` : 'Weight, waist and height'}</span></span><i aria-hidden="true">›</i></a>
    <button class="btn" id="weighBtn">Weigh in</button></section>
  <p class="center mt10"><a class="linkbtn" href="#food/history">Past days</a></p>`;
  return h;
}
AFTER.food = day => {
  const v = $('#view');
  if (day === 'history') return void $('[data-back]', v).addEventListener('click', e => go(e.currentTarget.dataset.back));
  if (day === 'body') return wireBody();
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

/* ---------- recent meals: the last 3 different ones, read from the log (nothing extra is saved) ---------- */
function recentMeals(d, slot) {
  const out = [], seen = new Set(), from = addDays(d, -60);
  for (const r of [...S.fuel].filter(r => r.date < d && r.date >= from).sort((a, b) => b.date.localeCompare(a.date))) {
    const list = slot === 'x' ? [...(r.x || [])].reverse().map(e => ({ name: e.name, v: e.v })) : r[slot] ? [{ name: '', v: r[slot] }] : [];
    for (const m of list) { const k = JSON.stringify([m.name, m.v]); if (seen.has(k)) continue; seen.add(k); out.push({ ...m, date: r.date }); if (out.length === 3) return out; }
  }
  return out;
}
// "Yesterday", "Tuesday" inside the last week, then the date
const nearDay = x => { const n = dayGap(x, today()); if (n < 0 || n > 6) return shortDay(x); if (n < 2) return dayName(x); const [y, m, dd] = x.split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString('en-US', { weekday: 'long' }); };
function recentList(list, what) {
  if (!list.length) return '';
  return `<div><p class="muted fs14 m0 mb6">Same as a recent ${what}? Tap to add it.</p><div class="slots recent">${list.map((m, i) => {
    const [cal, ...g] = m.v, gs = [['protein', g[0]], ['carbs', g[1]], ['fat', g[2]]].filter(x => x[1] != null).map(x => `${trimN(x[1])} ${x[0]}`).join(' · ');
    const top = [m.name ? esc(m.name) : '', cal != null ? `${Math.round(cal).toLocaleString('en-US')} cal` : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="slot" data-recent="${i}"><span><b>${top || gs}</b>${top && gs ? `<span class="muted">${gs}</span>` : ''}</span><small class="muted">${esc(nearDay(m.date))}</small><i class="ac" aria-hidden="true">+</i></button>`; }).join('')}</div></div>
    <p class="muted fs14 m0">Or type it in. Calories alone is fine.</p>`;
}
/* ---------- the meal sheet: recent meals, then four numbers ---------- */
// Grams in all three boxes add up to calories: 4 a gram for protein and carbs, 9 for fat.
function gramCal(p, c, f) { const v = [p, c, f]; if (v.some(x => x === '' || x == null || !isFinite(+x) || +x < 0)) return null; const k = Math.round(+p * 4 + +c * 4 + +f * 9); return inRange(k, 'cal') ? k : null; }
function mealFields(m) {
  const box = ([k, l, u], i) => `<label class="f">${l}${u ? ' (g)' : ''}<input id="m_${k}" type="text" inputmode="decimal" autocomplete="off" value="${m && m[i] != null ? esc(trimN(m[i])) : ''}"></label>`;
  return `<div class="stack meal-f">${box(MAC[0], 0)}<div class="grid3">${MAC.slice(1).map((x, i) => box(x, i + 1)).join('')}</div><p class="muted fs14 m0">Fill in all three grams and calories add up for you.</p></div>`;
}
// While calories is empty, it shows what the grams add up to.
function wireMealFields() {
  const g = ['p', 'c', 'f'].map(k => $('#m_' + k)), show = () => { const k = gramCal(...g.map(x => x.value.trim().replace(',', '.'))); $('#m_cal').placeholder = k == null ? '' : k.toLocaleString('en-US'); };
  g.forEach(x => x.addEventListener('input', show)); show();
}
// The four boxes as [cal, p, c, f], or a message when a number is out of range. null when every box is empty.
function readMeal() {
  const vals = MAC.map(([k]) => $('#m_' + k).value.trim().replace(',', '.'));
  if (!vals.some(Boolean)) return null;
  for (let i = 0; i < 4; i++) if (vals[i] && (!isFinite(+vals[i]) || !inRange(+vals[i], i ? 'macro' : 'cal'))) return { err: i ? 'Grams must be 0–2,000' : 'Calories must be 0–20,000' };
  if (vals[0] === '') { const k = gramCal(vals[1], vals[2], vals[3]); if (k != null) vals[0] = k; }
  return { m: vals.map((x, i) => x === '' ? null : roundFood(+x, i ? 'macro' : 'cal')) };
}
const sheetTop = t => `<div class="sheet-h"><h2>${esc(t)}</h2><button type="button" class="sheet-x" data-close aria-label="Close">✕</button></div>`;
function mealSheet(d, slot) {
  if (slot !== 't' && !FUEL_SLOTS.includes(slot)) return;
  const r = fuelDay(d), cur = r && r[slot], name = slot === 't' ? 'Day total' : SLOT_NAMES[slot], low = name.toLowerCase();
  const rec = cur ? [] : recentMeals(d, slot);
  const put = m => { const rr = fuelDayMake(d); rr[slot] = cleanMeal(m); if (!rr[slot]) delete rr[slot]; fuelTidy(rr); save(); askPersist(); closeSheet(); render(); toast(`${name} saved`); };
  sheet(`${sheetTop(d === today() ? name : `${name} · ${dayName(d)}`)}${recentList(rec, low)}
    <form class="stack" id="mForm" autocomplete="off">${mealFields(cur)}
    <button class="btn primary wide">Save ${esc(low)}</button>
    ${cur ? `<button type="button" class="btn small ghost" id="mClear">Clear ${esc(low)}</button>` : ''}</form>`);
  wireMealFields();
  $$('#sheetBody [data-recent]').forEach(b => b.addEventListener('click', () => { Haptic.tap(); put([...rec[+b.dataset.recent].v]); }));
  const f = $('#m_cal'); if (f && !cur && !rec.length) setTimeout(() => { try { f.focus(); } catch (e) { } }, 50);
  const cl = $('#mClear'); if (cl) cl.addEventListener('click', () => confirmTap(cl, 'Tap again to clear', () => { const rr = fuelDay(d); if (rr) { delete rr[slot]; fuelTidy(rr); } save(); closeSheet(); render(); toast(`${name} cleared`); }));
  $('#mForm').addEventListener('submit', e => {
    e.preventDefault(); const got = readMeal();
    if (!got) return toast('Enter at least one number');
    if (got.err) return toast(got.err);
    put(got.m);
  });
}
/* ---------- Other: a named entry (Shake, Pre-workout), at most 12 a day ---------- */
function extraSheet(d, id) {
  const r = fuelDay(d), cur = id === 'new' ? null : (r && (r.x || []).find(e => e.id === id));
  if (id !== 'new' && !cur) return;
  if (!cur && r && r.x && r.x.length >= FUEL_EXTRAS_MAX) return toast(`A day holds up to ${FUEL_EXTRAS_MAX} extra entries`);
  const rec = cur ? [] : recentMeals(d, 'x');
  const put = (name, m) => { const rr = fuelDayMake(d), v = cleanMeal(m); rr.x = rr.x || []; const ex = rr.x.find(x => x.id === id); if (ex) { ex.name = name; ex.v = v; } else rr.x.push({ id: uid(), name, v }); save(); askPersist(); closeSheet(); render(); toast('Saved'); };
  sheet(`${sheetTop(cur ? cur.name || 'Other' : 'Other')}${recentList(rec, 'entry')}
    <form class="stack" id="mForm" autocomplete="off"><label class="f">Name (optional)<input id="xNameF" maxlength="30" placeholder="Shake" value="${cur ? esc(cur.name) : ''}"></label>${mealFields(cur && cur.v)}
    <button class="btn primary wide">Save</button>${cur ? '<button type="button" class="btn small ghost" id="xDel">Delete this entry</button>' : ''}</form>`);
  wireMealFields();
  $$('#sheetBody [data-recent]').forEach(b => b.addEventListener('click', () => { const m = rec[+b.dataset.recent]; Haptic.tap(); put(m.name, [...m.v]); }));
  const del = $('#xDel'); if (del) del.addEventListener('click', () => confirmTap(del, 'Tap again to delete', () => { const rr = fuelDay(d); if (rr) { rr.x = (rr.x || []).filter(e => e.id !== id); if (!rr.x.length) delete rr.x; fuelTidy(rr); } save(); closeSheet(); render(); toast('Entry deleted'); }));
  $('#mForm').addEventListener('submit', e => {
    e.preventDefault(); const got = readMeal();
    if (!got) return toast('Enter at least one number');
    if (got.err) return toast(got.err);
    put($('#xNameF').value.trim().slice(0, 30), got.m);
  });
}
/* ======================= PAST DAYS (Fuel → Past days) ======================= */
function viewFuelHistory() {
  const keys = S.fuel.filter(r => hasFuel(r.date)).map(r => r.date).sort().reverse();
  const days = Object.fromEntries(keys.map(k => [k, dayTotalOf(fuelDay(k))]));
  const cell = (v, u) => v == null ? '<span class="num muted">—</span>' : `<span class="num">${Math.round(v)}${u}</span>`;
  const shown = keys.slice(0, 30);
  let h = `<button class="back" data-back="#food">← Fuel</button><div class="cyc-head"><h2>Past Days</h2><p>Daily totals, newest first. A dash means nothing was logged for it.</p></div>`;
  if (keys.length) {
    const w = keys.slice(0, 7).map(k => days[k]);
    const av = k => { const v = w.map(x => x[k]).filter(x => x != null); return v.length ? { n: v.length, a: Math.round(v.reduce((a, x) => a + x, 0) / v.length) } : null; };
    const parts = [['cal', ' cal'], ['p', ' g protein'], ['c', ' g carbs'], ['f', ' g fat']].map(([k, u]) => { const x = av(k); return x && `${x.a.toLocaleString('en-US')}${u}`; }).filter(Boolean);
    if (parts.length) h += `<div class="card mt10"><b>Average</b><p class="m0 mt6">${parts.join(' · ')}</p><p class="muted fs12 m0 mt6">On your last ${w.length} logged ${w.length === 1 ? 'day' : 'days'}. Each number counts only the days you logged it.</p></div>`;
  }
  h += `<div class="sec-h"><h2>Days</h2><span class="muted fs12">cal · protein · carbs · fat</span></div><div class="list">${shown.map(k => `<a class="day-row" href="#food/${esc(k)}"><span>${fmtDate(k)}</span>${cell(days[k].cal, '')}${cell(days[k].p, ' g')}${cell(days[k].c, ' g')}${cell(days[k].f, ' g')}</a>`).join('') || '<p class="empty">Log a meal and your daily totals show up here.</p>'}</div>`;
  return h;
}
