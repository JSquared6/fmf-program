/* FMF Program · ＋ Quick log (v1.8.0): every common entry two taps from any screen.
   Log a meal, Weigh in, Log a run or ruck, Log a test, Start stopwatch, Run the Combine. */
'use strict';

const QL_ICO = {
  meal: '<path d="M7 3v8a3 3 0 0 0 3 3v7M10 3v6M4 3v6a3 3 0 0 0 3 3M17 21V3c-2 1-3 4-3 8h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  weigh: '<path d="M5 20h14l-2-11H7zM9 9a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  run: '<circle cx="13" cy="4" r="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 21l3-6 3 2v4M10 15l1-6 4 3h3M11 9l-4 2v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  test: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  watch: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};
// The meal "Log a meal" opens: the first empty slot today (Dinner after lunch is in), or the day total in day-total mode.
function nextSlot() {
  if (S.settings.fuelTotal) return 't';
  const r = fuelDay(today()); return FUEL_SLOTS.find(k => !(r && r[k])) || 's';
}
function quickLog() {
  const slot = nextSlot(), lb = lastBody();
  const row = (id, ic, t, s) => `<button class="ql-row" data-ql="${id}"><span class="ql-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${QL_ICO[ic]}</svg></span><span class="t"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span></button>`;
  sheet(`<div class="sheet-h"><h2>Quick Log</h2><button class="btn small" data-close>Close</button></div>
    <div class="ql">${row('meal', 'meal', 'Log a meal', slot === 't' ? 'Today\'s total' : `Next empty slot: ${SLOT_NAMES[slot]}`)}
    ${row('weigh', 'weigh', 'Weigh in', lb && lb.bw ? `Last: ${esc(fmtW(lb.bw))}, ${daysSince(lb.date) === 0 ? 'today' : daysSince(lb.date) === 1 ? 'yesterday' : daysSince(lb.date) + ' days ago'}` : 'Bodyweight and waist')}
    ${row('run', 'run', 'Log a run or ruck', 'Distance and time, no GPS')}
    ${row('test', 'test', 'Log a test', '2-mile, push-ups, plank, 1RM…')}
    ${row('watch', 'watch', 'Start stopwatch', '')}
    ${row('combine', 'star', 'Run the Combine', 'Clock and scorer')}</div>`);
  $('#sheetBody').querySelector('.ql').addEventListener('click', e => {
    const b = e.target.closest('[data-ql]'); if (!b) return;
    const k = b.dataset.ql; closeSheet(); Sfx.click();
    if (k === 'meal') mealSheet(today(), slot);
    else if (k === 'weigh') weighSheet();
    else if (k === 'run') cardioSheet();
    else if (k === 'test') testForm('two');
    else if (k === 'watch') Clock.start({ mode: 'up', label: 'Stopwatch' }, 'Stopwatch');
    else if (k === 'combine') go('#combine');
  });
}
document.addEventListener('click', e => { if (e.target.closest('#quickBtn')) { Haptic.tap(); quickLog(); } });

/* ---------- Log a run or ruck: distance and time (and the pack for a ruck), no GPS ---------- */
// "42:30", "1:05:00", "65" (minutes) → seconds, or null.
function parseDur(v) {
  v = String(v || '').trim(); if (!v) return null;
  let m = v.match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})$/); if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  m = v.match(/^(\d{1,3}):(\d{1,2})$/); if (m) return +m[1] * 60 + +m[2];
  m = v.match(/^\d{1,3}$/); if (m) return +v * 60;
  return null;
}
const KM = 1.609344;
function cardioSheet(kind) {
  kind = kind === 'ruck' ? 'ruck' : 'run';
  sheet(`<div class="sheet-h"><h2>Log a Run or Ruck</h2><button class="btn small" data-close>Close</button></div>
    <form class="stack" id="cForm" autocomplete="off"><div class="seg" id="cKind"><button type="button" data-v="run" aria-pressed="${kind === 'run'}">Run</button><button type="button" data-v="ruck" aria-pressed="${kind === 'ruck'}">Ruck</button></div>
    <div class="grid2"><label class="f">Distance (${isKg() ? 'km' : 'miles'})<input id="cDist" type="text" inputmode="decimal" placeholder="${isKg() ? '5' : '3.1'}"></label><label class="f">Time<input id="cTime" type="text" inputmode="numeric" placeholder="28:30"></label></div>
    <label class="f" id="cPackW" ${kind === 'ruck' ? '' : 'hidden'}>Pack weight (${U()})<input id="cPack" type="text" inputmode="decimal" placeholder="${isKg() ? '20' : '45'}"></label>
    <label class="f">Date<input type="date" id="cDate" value="${today()}" max="${today()}"></label>
    <p class="muted fs12 m0">Time as minutes and seconds (28:30) or hours (1:05:00). Calories burned are estimated from it.</p>
    <button class="btn primary wide">Save</button></form>`);
  let k = kind;
  $('#cKind').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; k = b.dataset.v; $$('#cKind button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#cPackW').hidden = k !== 'ruck'; });
  $('#cForm').addEventListener('submit', e => {
    e.preventDefault();
    const dv = +$('#cDist').value.trim().replace(',', '.'), mi = isKg() ? dv / KM : dv, sec = parseDur($('#cTime').value);
    if (!(mi >= 0.1 && mi <= 100)) return toast('Check the distance');
    if (!(sec >= 60 && sec <= 24 * 3600)) return toast('Check the time, for example 28:30');
    if (mi / (sec / 3600) > 16) return toast('That pace is faster than a world record. Check the time.');
    const pv = $('#cPack').value.trim().replace(',', '.'), pack = pv ? +fromW(pv) : null;
    if (k === 'ruck' && pv && !(pack >= 1 && pack <= 200)) return toast('Check the pack weight');
    const date = formDay($('#cDate').value); if (!date) return toast('Check the date');
    const c = { id: uid(), date, kind: k, mi: Math.round(mi * 100) / 100, sec: Math.round(sec) }; if (k === 'ruck') c.pack = pack;
    S.cardio.push(c); save(); askPersist(); closeSheet(); render();
    const w = cardioBurn(c);
    toast(`${k === 'ruck' ? 'Ruck' : 'Run'} saved${w.need ? '' : ` · ${fmtKcal(w.kcal)} (est.)`}`);
  });
}
// Progress → Runs and rucks: the latest five (all, or just one for its detail sheet), newest first, each with its pace and estimate.
// Rows open a detail sheet, where Delete lives (v1.9.0).
function cardioList(all, only) {
  const list = [...S.cardio].sort((a, b) => b.date.localeCompare(a.date)).filter(c => !only || c.id === only), shown = all ? list : list.slice(0, 5);
  const dist = mi => isKg() ? `${trimN(Math.round(mi * KM * 100) / 100)} km` : `${trimN(mi)} mi`;
  const pace = c => `${mmss(c.sec / (isKg() ? c.mi * KM : c.mi))}/${isKg() ? 'km' : 'mi'}`;
  return shown.map(c => { const w = cardioBurn(c); const t = c.sec >= 3600 ? `${Math.floor(c.sec / 3600)}:${String(Math.floor(c.sec % 3600 / 60)).padStart(2, '0')}:${String(c.sec % 60).padStart(2, '0')}` : mmss(c.sec);
    const inner = `<div class="t"><b>${c.kind === 'ruck' ? 'Ruck' : 'Run'} · ${esc(dist(c.mi))} in ${esc(t)}</b><span>${fmtDate(c.date)} · ${esc(pace(c))}${c.kind === 'ruck' && c.pack ? ` · ${esc(fmtW(c.pack))} pack` : ''}${w.need ? '' : ` · ${fmtKcal(w.kcal)} (est.)`}</span></div>`;
    return only ? `<div class="hrow">${inner}</div>` : `<button class="hrow li-btn" data-run="${esc(c.id)}">${inner}<span class="chev">›</span></button>`; }).join('');
}
