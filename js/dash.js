/* FMF Program · Progress dashboard (v1.9.0): range chips, focus metrics, KPI tiles, tap-for-chart screens and Edit.
   Everything here is worked out from the logs each time Progress opens. Nothing is saved except the user's own choices
   (settings.dash: focus and order, settings.ui: range and Daily / Weekly / Monthly).
   Missing-data rules: a day with nothing logged is a gap, never a zero. Averages say how many days they're based on.
   Trends need 3 points. Every number goes through safeNum() (charts.js). Deleted records never reach S (hydrate). */
'use strict';

/* ======================= DAYS AND RANGES ======================= */
const dayNum = d => { const [y, m, dd] = d.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, dd) / 864e5); };
const dayGap = (a, b) => dayNum(b) - dayNum(a);
const mondayOf = d => { const [y, m, dd] = d.split('-').map(Number), x = new Date(y, m - 1, dd); return addDays(d, -((x.getDay() + 6) % 7)); };
const shortDay = d => { const [, m, dd] = d.split('-'); return new Date(2000, +m - 1, +dd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const isWeekday = d => { const [y, m, dd] = d.split('-').map(Number), w = new Date(y, m - 1, dd).getDay(); return w > 0 && w < 6; };
function* eachDay(from, to) { for (let d = from, i = 0; d <= to && i < 4000; d = addDays(d, 1), i++) yield d; }
const RANGE_LBL = { wk: 'Week', '4w': '4 wk', '12w': '12 wk', cyc: 'Cycle', yr: 'Year', all: 'All' };
const RANGE_WORDS = { wk: 'this week', '4w': '4 weeks', '12w': '12 weeks', cyc: 'this cycle', yr: 'a year', all: 'all time' };
// The range a chip stands for: { k, from, to, days, note }. A note says when the app picked something by itself.
function rangeOf(k, D) {
  const t = today(); k = DASH_RANGES.includes(k) ? k : '4w';
  let from, note = '';
  if (k === 'wk') from = mondayOf(t);
  else if (k === '4w') from = addDays(t, -27);
  else if (k === '12w') from = addDays(t, -83);
  else if (k === 'yr') from = addDays(t, -364);
  else if (k === 'cyc') {
    const id = pickup(), tr = trackOf(id ? SESS[id].track : 'c7');
    const ds = tr.ids.map(x => S.done[x]).filter(x => typeof x === 'string' && isDay(x) && x <= t).sort();
    if (ds.length) from = ds[0]; else { from = addDays(t, -27); note = `${tr.name} hasn't started yet, so this shows 4 weeks.`; }
  } else { from = D.first && D.first < t ? D.first : addDays(t, -27); }
  if (from > t) from = t;
  return { k, from, to: t, days: dayGap(from, t) + 1, note };
}

/* ======================= EVERYTHING LOGGED, BY DAY ======================= */
// One pass over the logs, made once per screen: sessions done, training time and calories burned, fuel totals, weigh-ins.
function dashData() {
  const t = today(), D = { done: new Map(), train: new Map(), fuel: new Map(), body: new Map(), first: null };
  const seen = d => { if (!D.first || d < D.first) D.first = d; };
  const ok = d => typeof d === 'string' && isDay(d) && d <= t;
  // sessions done: program sessions and custom workouts
  for (const id of Object.keys(S.done)) { const d = S.done[id]; if (own(SESS, id) && ok(d)) { D.done.set(d, (D.done.get(d) || 0) + 1); seen(d); } }
  for (const r of S.runs) if (r.done && ok(r.date)) { D.done.set(r.date, (D.done.get(r.date) || 0) + 1); seen(r.date); }
  // training time and calories burned: every workout with sets or a check mark that day, plus runs and rucks
  const sids = new Map(), addS = (d, id) => { if (!ok(d)) return; if (!sids.has(d)) sids.set(d, new Set()); sids.get(d).add(id); };
  for (const id of Object.keys(S.done)) if (own(SESS, id)) addS(S.done[id], id);
  for (const id of Object.keys(S.logs)) if (own(SESS, id) || id.startsWith('u-')) addS(dayOfSession(S, id), id);
  const tr = d => { if (!D.train.has(d)) D.train.set(d, { sec: 0, kcal: 0, n: 0, need: false }); seen(d); return D.train.get(d); };
  for (const [d, set] of sids) for (const id of set) {
    const w = workoutBurn(id, d); if (!w) continue;
    const x = tr(d); x.sec += safeNum(w.sec) || 0;
    if (w.need) x.need = true; else { x.kcal += safeNum(w.kcal) || 0; x.n++; }
  }
  for (const c of S.cardio) if (ok(c.date)) {
    const w = cardioBurn(c), x = tr(c.date); x.sec += safeNum(c.sec) || 0;
    if (w.need) x.need = true; else { x.kcal += safeNum(w.kcal) || 0; x.n++; }
  }
  for (const r of S.fuel) if (ok(r.date) && hasFuel(r.date)) { D.fuel.set(r.date, dayTotalOf(r)); seen(r.date); }
  for (const b of S.body) if (ok(b.date)) {
    if (!D.body.has(b.date)) D.body.set(b.date, { bw: [], waist: [] });
    const x = D.body.get(b.date); if (safeNum(b.bw)) x.bw.push(+b.bw); if (safeNum(b.waist)) x.waist.push(+b.waist); seen(b.date);
  }
  for (const x of S.tests) if (ok(x.date)) seen(x.date);
  for (const x of S.extra) if (ok(x.date)) seen(x.date);
  return D;
}
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
// What one day holds for a metric, in the units shown on screen. null: nothing logged that day.
function dayVal(id, d, D) {
  if (id === 'sessions') return D.done.get(d) || 0;
  if (id === 'time') { const x = D.train.get(d); return x ? x.sec / 3600 : 0; }
  if (id === 'burn') { const x = D.train.get(d); return x && x.n ? x.kcal : x && x.need ? null : 0; }
  if (id === 'cal' || id === 'protein') { const x = D.fuel.get(d); const v = x ? (id === 'cal' ? x.cal : x.p) : null; return safeNum(v); }
  if (id === 'bw') { const x = D.body.get(d); const m = x && mean(x.bw); return m == null ? null : +showW(m); }
  if (id === 'waist') { const x = D.body.get(d); const m = x && mean(x.waist); return m == null ? null : m; }
  return null;
}
// Bodyweight 7-day average at a day: every weigh-in from 6 days before to that day.
function bw7(d, D) {
  const v = []; for (let i = 0; i < 7; i++) { const x = D.body.get(addDays(d, -i)); if (x) v.push(...x.bw); }
  const m = mean(v); return m == null ? null : +showW(m);
}

/* ======================= METRICS ======================= */
const METRIC = {
  sessions: { label: 'Sessions', grp: 'w', sum: true, bar: true },
  time: { label: 'Training time', grp: 'w', sum: true, bar: true, dp: 1, unit: ' h' },
  burn: { label: 'Burned (est.)', grp: 'w', sum: true, bar: true, unit: ' kcal' },
  bw: { label: 'Bodyweight', grp: 'd', line: true, dp: 1 },
  waist: { label: 'Waist and ratio', grp: 'd', line: true, dp: 1 },
  cal: { label: 'Calories eaten', grp: 'd', bar: true, gapDots: true, unit: ' kcal' },
  protein: { label: 'Protein', grp: 'd', bar: true, gapDots: true, unit: ' g' },
  prs: { label: 'PRs', grp: 'w', sum: true, bar: true },
  strength: { label: 'Strength vs bodyweight', grp: 'w' },
};
// The grouping a chart uses, and a note when the app changed it by itself.
function grpFor(id, r) {
  let g = S.settings.ui.grp[id] || METRIC[id].grp, note = '';
  if (r.k === 'wk' && g !== 'd') { g = 'd'; note = 'Showing daily because the range is one week.'; }
  else if (g === 'd' && r.days > 92) { g = 'w'; note = `Showing weekly because the range is ${r.k === 'yr' ? 'a year' : 'over 3 months'}.`; }
  if (g === 'w' && r.days > 730) { g = 'm'; note = 'Showing monthly because the range is over two years.'; }
  return { g, note };
}
// The days of a range cut into days, weeks (Monday to Sunday) or months: [{ from, to, label }].
function buckets(r, g) {
  const out = [];
  if (g === 'd') { for (const d of eachDay(r.from, r.to)) out.push({ from: d, to: d, label: shortDay(d) }); return out; }
  if (g === 'w') { for (let s = mondayOf(r.from), i = 0; s <= r.to && i < 600; s = addDays(s, 7), i++) out.push({ from: s < r.from ? r.from : s, to: addDays(s, 6) > r.to ? r.to : addDays(s, 6), label: shortDay(s) }); return out; }
  const multiYear = r.from.slice(0, 4) !== r.to.slice(0, 4);
  for (let s = r.from.slice(0, 8) + '01', i = 0; s <= r.to && i < 200; i++) {
    const [y, m] = s.split('-').map(Number), nx = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    out.push({ from: s < r.from ? r.from : s, to: addDays(nx, -1) > r.to ? r.to : addDays(nx, -1), label: new Date(y, m - 1, 1).toLocaleDateString('en-US', multiYear ? { month: 'short', year: '2-digit' } : { month: 'short' }) });
    s = nx;
  }
  return out;
}
// A chart's points: sums for training, averages over the days logged for fuel and the body. n: days with something logged.
function seriesOf(id, r, g, D) {
  const m = METRIC[id];
  return buckets(r, g).map(b => {
    const vals = []; let n = 0, raw = [];
    for (const d of eachDay(b.from, b.to)) {
      const v = dayVal(id, d, D); if (v == null) continue;
      vals.push(v); if (!m.sum || v > 0) n++;
      if (id === 'bw' && g === 'd') raw = [...(D.body.get(d) || { bw: [] }).bw.map(x => +showW(x))];
    }
    let v = m.sum ? (vals.length ? vals.reduce((a, x) => a + x, 0) : null) : mean(vals);
    if (id === 'bw' && g === 'd') v = vals.length ? bw7(b.from, D) : null;   // the 7-day average on days with a weigh-in
    if (id === 'waist' && v != null && heightIn()) v = whtr(v, heightIn());
    else if (id === 'waist' && v != null) v = +showLen(v);
    return { v: safeNum(v), n, label: b.label, raw, from: b.from, to: b.to };
  });
}
// Days with a value for an averaged metric, and the average over them.
function avgOver(id, r, D) {
  const v = []; for (const d of eachDay(r.from, r.to)) { const x = dayVal(id, d, D); if (x != null) v.push(x); }
  return { n: v.length, avg: mean(v), vals: v };
}
const sumOver = (id, r, D) => { let s = 0; for (const d of eachDay(r.from, r.to)) s += dayVal(id, d, D) || 0; return s; };
const weekdays = r => { let n = 0; for (const d of eachDay(r.from, r.to)) if (isWeekday(d)) n++; return n; };
const weeksIn = r => Math.max(1, r.days / 7);
const proteinTarget = () => { const b = bw(); return b ? [Math.round(b * 0.7), Math.round(b * 1.0)] : null; };
const arrow = (dv, unit, good) => { if (safeNum(dv) == null) return ''; const z = Math.abs(dv) < 0.05; return `<span class="chg ${z ? '' : (dv < 0) === (good === 'down') ? 'good' : 'warn'}">${z ? '=' : dv < 0 ? '▼' : '▲'} ${fmtNum(Math.abs(dv), 1)}${unit}</span>`; };
// Weigh-ins in a range, oldest first, in screen units.
function weighIns(r, D, k) { const out = []; for (const d of eachDay(r.from, r.to)) { const x = D.body.get(d); const m = x && mean(x[k]); if (m != null) out.push({ d, v: k === 'bw' ? +showW(m) : +showLen(m), lb: m }); } return out; }

// PR events: each time a lift's heaviest weight went up (one per lift per day), after the first day it was logged. Never saved.
function prEvents() {
  const by = new Map();
  for (const s of allSets()) if (s.name && typeof s.name === 'string' && isDay(s.date) && s.w > 0 && s.w <= LIMITS.weight[1]) { if (!by.has(s.name)) by.set(s.name, []); by.get(s.name).push(s); }
  const out = [];
  for (const [name, sets] of by) {
    if (!isTracked(name)) continue;
    sets.sort((a, b) => a.date.localeCompare(b.date)); let best = 0;
    const day = new Map();
    for (const s of sets) { if (best > 0 && s.w > best && s.date > sets[0].date) { const w = day.get(s.date); if (!w || s.w > w.w || (s.w === w.w && s.r > w.r)) day.set(s.date, { name, date: s.date, w: s.w, r: s.r }); } best = Math.max(best, s.w); }
    out.push(...day.values());
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
}
// The main lifts as multiples of bodyweight, against the Proven tier. target is null for a lift without tiers (deadlift).
const STRENGTH_LIFTS = [['squat', 'Back squat'], ['bench', 'Bench press'], ['dead', 'Deadlift'], ['hex', 'Hex bar deadlift']];
function strengthRows() {
  const b = bw(), g = S.settings.bracket === 'F' ? 'F' : 'M'; if (!b) return [];
  return STRENGTH_LIFTS.map(([k, label]) => { const l = latest(k); if (!l) return null; const x = safeNum(+l.value / b); return x == null ? null : { k, label, x: Math.round(x * 100) / 100, target: TESTS[k].tiers ? TESTS[k].tiers[g][1] : null, date: l.date }; }).filter(Boolean);
}

/* ======================= TILES ======================= */
// { v, unit, sub, mini } for one metric. v '—' with a hint when there's nothing to show.
function tileOf(id, r, D, big) {
  const wks = weeksIn(r);
  if (id === 'sessions') {
    const n = sumOver('sessions', r, D), plan = weekdays(r);
    const s = seriesOf('sessions', r, r.k === 'wk' ? 'd' : 'w', D);
    if (!n && !D.done.size) return { v: '—', sub: 'Finish a session to count it', mini: '' };
    return { v: fmtNum(n), unit: plan ? ` / ${plan}` : '', sub: plan ? `${fmtNum(n / plan * 100)}% of planned` : 'none planned yet this week', mini: sparkBars(s.map(p => p.v)) };
  }
  if (id === 'time') {
    const h = sumOver('time', r, D);
    if (!(h > 0)) return { v: '—', sub: 'Finish a workout to see your time', mini: '' };
    return { v: fmtNum(h, 1), unit: ' h', sub: r.days >= 14 ? `about ${fmtNum(h / wks, 1)} h a week` : `in ${RANGE_WORDS[r.k]}`, mini: sparkBars(seriesOf('time', r, r.k === 'wk' ? 'd' : 'w', D).map(p => p.v)) };
  }
  if (id === 'burn') {
    let k = 0, n = 0, need = false; for (const d of eachDay(r.from, r.to)) { const x = D.train.get(d); if (x) { k += x.kcal; n += x.n; need = need || x.need; } }
    if (!n) return { v: '—', sub: need ? 'Calories need a weigh-in' : 'Finish a workout to see an estimate', mini: '' };
    return { v: `~${fmtNum(Math.round((r.days >= 7 ? k / wks : k) / 10) * 10)}`, unit: r.days >= 7 ? ' /wk' : ' kcal', sub: `${n} timed workout${n === 1 ? '' : 's'}`, mini: sparkBars(seriesOf('burn', r, r.k === 'wk' ? 'd' : 'w', D).map(p => p.v)) };
  }
  if (id === 'bw') {
    const w = weighIns(r, D, 'bw');
    if (!w.length) return { v: '—', sub: D.body.size ? 'No weigh-in in this range' : 'Weigh in from the ＋ button', mini: '' };
    const last = bw7(w[w.length - 1].d, D), first = bw7(w[0].d, D);
    const sub = w.length >= 3 ? `${arrow(last - first, ' ' + U(), 'down')} in ${RANGE_WORDS[r.k]}` : `Log ${3 - w.length} more weigh-in${w.length === 2 ? '' : 's'} to see a trend`;
    return { v: fmtNum(last, 1), unit: ' ' + U(), sub, html: true, label: big ? 'Bodyweight · 7-day avg' : 'Bodyweight', mini: sparkLine(w.map(x => bw7(x.d, D))) };
  }
  if (id === 'waist') {
    const w = weighIns(r, D, 'waist');
    if (!w.length) return { v: '—', sub: D.body.size ? 'Add your waist at a weigh-in' : 'Weigh in from the ＋ button', mini: '' };
    const last = w[w.length - 1], h = heightIn(), ratio = h ? whtr(last.lb, h) : null;
    const chg = w.length >= 2 ? arrow(last.v - w[0].v, ' ' + LEN(), 'down') : '';
    return { v: fmtNum(last.v, 1), unit: ' ' + LEN(), sub: [ratio != null ? `ratio ${fmtRatio(ratio)}` : (h ? '' : 'add height for the ratio'), chg].filter(Boolean).join(' · '), html: true, mini: sparkLine(w.map(x => h ? whtr(x.lb, h) : x.v)) };
  }
  if (id === 'cal' || id === 'protein') {
    const a = avgOver(id, r, D);
    if (!a.n) return { v: '—', sub: id === 'cal' ? 'Log a meal to see your average' : 'Log protein to see your average', mini: '' };
    const s = seriesOf(id, r, r.days > 92 ? 'w' : 'd', D), tg = id === 'protein' ? proteinTarget() : calTarget() && [calTarget().lo, calTarget().hi];
    let sub = `avg on ${a.n} of ${r.days} days`;
    if (id === 'protein' && tg) { let hit = 0; for (const d of eachDay(r.from, r.to)) { const v = dayVal('protein', d, D); if (v != null && v >= tg[0]) hit++; } sub = `hit target ${hit} of ${a.n} days`; }
    return { v: fmtNum(a.avg), unit: id === 'protein' ? ' g' : '', sub, label: big ? `${METRIC[id].label} · daily avg` : METRIC[id].label, mini: sparkBars(s.map(p => p.v), tg) };
  }
  if (id === 'prs') {
    const ev = prEvents(), inR = ev.filter(e => e.date >= r.from && e.date <= r.to);
    if (!ev.length && !allSets().length) return { v: '—', sub: 'Log sets to track PRs', mini: '' };
    return { v: fmtNum(inR.length), unit: inR.length === 1 ? ' new' : ' new', sub: inR.length ? `Latest: ${inR[0].name} ${fmtW(inR[0].w)} × ${inR[0].r}` : `None in ${RANGE_WORDS[r.k]} yet`, mini: '' };
  }
  if (id === 'strength') {
    const rows = strengthRows();
    if (!rows.length) return { v: '—', sub: bw() ? 'Log a squat, bench or deadlift 1RM' : 'Log a 1RM test and a weigh-in', mini: '' };
    const T = rows.filter(x => x.target), at = T.filter(x => x.x >= x.target).length;
    return { v: T.length ? `${at}/${T.length}` : rows[0].x.toFixed(2) + '×', unit: T.length ? ' at Proven' : '', sub: rows.map(x => `${x.label.split(' ')[0]} ${x.x.toFixed(2)}×`).join(' · '), mini: '' };
  }
  return { v: '—', sub: '', mini: '' };
}
function tileHTML(id, r, D, big) {
  const t = tileOf(id, r, D, big);
  return `<a class="dash-tile${big ? ' big' : ''}" href="#progress/chart/${id}" data-metric="${id}"><div class="dt-txt"><span class="k">${esc(t.label || METRIC[id].label)}</span>
    <span class="v">${esc(t.v)}${t.unit && t.v !== '—' ? `<small>${esc(t.unit)}</small>` : ''}</span><span class="s">${t.html ? t.sub : esc(t.sub)}</span></div>${big && t.mini ? `<div class="dt-mini">${t.mini}</div>` : ''}</a>`;
}
const rangeChips = (k, id) => `<div class="chips range" role="group" aria-label="Range"${id ? ` id="${id}"` : ''}>${DASH_RANGES.map(x => `<button class="chip" data-range="${x}" aria-pressed="${x === k}">${RANGE_LBL[x]}</button>`).join('')}</div>`;
// The top of Progress: range chips, the focus metrics (large, with a mini chart), the other tiles, then the Insights card.
function dashTop(D) {
  const r = rangeOf(S.settings.ui.range, D), dash = S.settings.dash;
  const rest = dash.order.filter(x => !dash.focus.includes(x));
  return `${rangeChips(r.k)}${r.note ? `<p class="adapt">${esc(r.note)}</p>` : ''}
    ${dash.focus.length ? `<div class="eyebrow mt12 mb6">★ Your focus</div><div class="focus">${dash.focus.map(id => tileHTML(id, r, D, true)).join('')}</div>` : ''}
    ${rest.length ? `<details class="more-tiles mt8"${dash.focus.length ? '' : ' open'}><summary>All numbers</summary><div class="tiles mt8">${rest.map(id => tileHTML(id, r, D, false)).join('')}</div></details>` : ''}
    ${insightCard(D)}`;
}

/* ======================= CHART SCREEN (#progress/chart/<metric>) ======================= */
function viewChart(id) {
  if (!own(METRIC, id)) return viewProgress();
  const D = dashData(), r = rangeOf(S.settings.ui.range, D), m = METRIC[id];
  const back = `<button class="back" data-back="#progress">← Progress</button>`;
  let h = `${back}<div class="cyc-head"><h2>${esc(m.label)}</h2></div>`;
  if (id === 'strength') return h + strengthChart() + `<div class="mt12">${rangeChips(r.k)}</div>`;
  if (id === 'prs') return h + prChart(r, D);
  const { g, note } = grpFor(id, r), pts = seriesOf(id, r, g, D);
  const sum = chartSummary(id, r, D, g);
  h += `<p class="ch-sum">${sum.top}</p>${sum.sub ? `<p class="muted fs14 m0">${esc(sum.sub)}</p>` : ''}
    <div class="seg seg3 mt12" role="group" aria-label="Group by">${[['d', 'Daily'], ['w', 'Weekly'], ['m', 'Monthly']].map(([k, l]) => `<button type="button" data-grp="${k}" aria-pressed="${k === g}">${l}</button>`).join('')}</div>
    <div class="mt10">${rangeChips(r.k)}</div>${note || r.note ? `<p class="adapt">${esc(note || r.note)}</p>` : ''}`;
  const tg = id === 'cal' ? (calTarget() && [calTarget().lo, calTarget().hi]) : id === 'protein' ? proteinTarget() : null;
  if (m.bar) h += barChart(pts, { band: g === 'd' || !m.sum ? tg : null, ref: id === 'sessions' ? (g === 'w' ? 5 : null) : null, refLabel: 'planned', gapDots: m.gapDots, unit: m.unit, dp: m.dp, what: g === 'd' ? 'days' : g === 'w' ? 'weeks' : 'months' });
  else h += lineChart2(pts, { unit: id === 'bw' ? ' ' + U() : id === 'waist' && heightIn() ? '' : ' ' + LEN(), dp: id === 'waist' && heightIn() ? 2 : 1, ref: id === 'waist' && heightIn() ? 0.5 : null, refLabel: '0.50' });
  if (m.gapDots) h += `<p class="muted fs13 m0 mt6">${g === 'd' ? "Dots mark days with nothing logged. They don't count as zero." : 'Each bar is the average over the days logged in it.'}</p>`;
  else if (m.sum) h += `<p class="muted fs13 m0 mt6">Each bar is the ${g === 'd' ? "day's" : g === 'w' ? "week's" : "month's"} total.</p>`;
  else if (id === 'bw') h += `<p class="muted fs13 m0 mt6">${g === 'd' ? 'The line is the 7-day average. Faint dots are each weigh-in.' : 'Each point is the average of the weigh-ins in it.'}</p>`;
  h += chartExtra(id, r, D, pts);
  return h;
}
function chartSummary(id, r, D, g) {
  const days = `${r.days} day${r.days === 1 ? '' : 's'}`;
  if (id === 'cal' || id === 'protein') {
    const a = avgOver(id, r, D), u = id === 'cal' ? '' : ' g';
    const ct = calTarget(), pt = proteinTarget();
    const sub = id === 'cal' ? (ct ? `Target ${ct.lo.toLocaleString('en-US')} to ${ct.hi.toLocaleString('en-US')} (${ct.why})` : 'Set your maintenance calories in Settings to see a target.') : (pt ? `Target ${pt[0]} to ${pt[1]} g (0.7 to 1.0 g per lb of bodyweight)` : 'Log a weigh-in to see a protein target.');
    return { top: a.n ? `Average ${fmtNum(a.avg)}${u} a day, on ${a.n} of ${days} logged` : `Nothing logged in ${RANGE_WORDS[r.k]}`, sub };
  }
  if (id === 'sessions') { const n = sumOver('sessions', r, D), p = weekdays(r); return { top: `${fmtNum(n)} of ${p} planned session${p === 1 ? '' : 's'}${p ? ` (${fmtNum(n / p * 100)}%)` : ''}`, sub: 'Planned is 5 a week, Monday to Friday.' }; }
  if (id === 'time') { const h = sumOver('time', r, D); return { top: h > 0 ? `${fmtNum(h, 1)} h in all, about ${fmtNum(h / weeksIn(r), 1)} h a week` : `No timed workouts in ${RANGE_WORDS[r.k]}`, sub: 'From the times your sets were checked, or the minutes in a block\'s title.' }; }
  if (id === 'burn') {
    let k = 0, n = 0, need = false; for (const d of eachDay(r.from, r.to)) { const x = D.train.get(d); if (x) { k += x.kcal; n += x.n; need = need || x.need; } }
    return { top: n ? `About ${fmtNum(Math.round(k / weeksIn(r) / 10) * 10)} kcal a week, estimated, from ${n} workout${n === 1 ? '' : 's'}` : need ? 'Calories need a weigh-in' : `No timed workouts in ${RANGE_WORDS[r.k]}`, sub: 'An estimate from the time and type of work and your bodyweight. Never subtracted from what you eat.' };
  }
  if (id === 'bw') {
    const w = weighIns(r, D, 'bw');
    if (!w.length) return { top: `No weigh-ins in ${RANGE_WORDS[r.k]}`, sub: 'Weigh in from the ＋ button.' };
    const last = bw7(w[w.length - 1].d, D), first = bw7(w[0].d, D), dv = last - first;
    return { top: w.length >= 3 ? `7-day average ${fmtNum(last, 1)} ${U()}, ${Math.abs(dv) < 0.05 ? 'steady' : `${dv < 0 ? 'down' : 'up'} ${fmtNum(Math.abs(dv), 1)} ${U()}`} in ${RANGE_WORDS[r.k]}` : `7-day average ${fmtNum(last, 1)} ${U()}`, sub: w.length >= 3 ? `From ${w.length} weigh-ins.` : `Log ${3 - w.length} more weigh-in${w.length === 2 ? '' : 's'} to see a trend.` };
  }
  if (id === 'waist') {
    const w = weighIns(r, D, 'waist'), h = heightIn();
    if (!w.length) return { top: `No waist measurements in ${RANGE_WORDS[r.k]}`, sub: 'Add your waist at a weigh-in.' };
    const last = w[w.length - 1], ratio = h ? whtr(last.lb, h) : null;
    return { top: `Latest ${fmtNum(last.v, 1)} ${LEN()}${ratio != null ? `, ratio ${fmtRatio(ratio)}` : ''}`, sub: ratio != null ? `${whtrBand(ratio)}. The chart shows the ratio, with a line at 0.50.` : 'Add your height in Settings → Your profile to see the ratio.' };
  }
  return { top: '', sub: '' };
}
function chartExtra(id, r, D, pts) {
  if (id === 'sessions') { const n = sumOver('sessions', r, D), p = weekdays(r); return p ? `<div class="card row mt12">${ring(n / p * 100, `${fmtNum(n / p * 100)}% of planned sessions done`)}<div class="grow"><b>Done in ${esc(RANGE_WORDS[r.k])}</b><p class="muted fs13 m0">${fmtNum(n)} of ${p} planned</p></div></div>` : ''; }
  if (id === 'protein') {
    const pt = proteinTarget(), a = avgOver('protein', r, D); if (!pt || !a.n) return '';
    const hit = a.vals.filter(v => v >= pt[0]).length;
    return `<div class="card row mt12">${ring(hit / a.n * 100, `Target hit on ${hit} of ${a.n} days`)}<div class="grow"><b>Days at target</b><p class="muted fs13 m0">${hit} of ${a.n} days logged reached ${pt[0]} g</p></div></div>`;
  }
  if (id === 'cal') {
    let p = 0, c = 0, f = 0, n = 0;
    for (const d of eachDay(r.from, r.to)) { const x = D.fuel.get(d); if (x && x.p != null && x.c != null && x.f != null) { p += x.p * 4; c += x.c * 4; f += x.f * 9; n++; } }
    const tot = p + c + f; if (!(tot > 0)) return `<p class="muted fs13 mt12">Log protein, carbs and fat on the same day to see your macro split.</p>`;
    const pc = v => Math.round(v / tot * 100);
    return `<div class="card row mt12 macro"><div class="grow"><span class="eyebrow">Macro split · ${esc(RANGE_LBL[r.k])}</span><p class="m0 mt4">Protein ${pc(p)}% · Carbs ${pc(c)}% · Fat ${pc(f)}%</p><p class="muted fs12 m0">Shares of calories, from ${n} day${n === 1 ? '' : 's'} with all three logged.</p></div>${donut([{ v: p, cls: 'p' }, { v: c, cls: 'c' }, { v: f, cls: 'f' }])}</div>`;
  }
  return '';
}
function prChart(r, D) {
  const ev = prEvents(), inR = ev.filter(e => e.date >= r.from && e.date <= r.to);
  const { g, note } = grpFor('prs', r);
  const pts = buckets(r, g).map(b => ({ label: b.label, v: inR.filter(e => e.date >= b.from && e.date <= b.to).length }));
  return `<p class="ch-sum">${inR.length} new PR${inR.length === 1 ? '' : 's'} in ${esc(RANGE_WORDS[r.k])}</p><p class="muted fs14 m0">A PR here is a heavier weight than you'd lifted before on that exercise.</p>
    <div class="mt10">${rangeChips(r.k)}</div>${note ? `<p class="adapt">${esc(note)}</p>` : ''}
    ${inR.length ? barChart(pts, { what: g === 'd' ? 'days' : 'weeks' }) : ''}
    <div class="list mt12">${inR.slice(0, 30).map(e => `<button class="li" data-prog="${esc(e.name)}"><span class="pr-tag">PR</span><div class="t"><b>${esc(e.name)}</b><span>${fmtDate(e.date)}</span></div><span class="num">${esc(fmtW(e.w))} × ${esc(e.r)}</span></button>`).join('') || `<p class="empty">No new PRs in ${esc(RANGE_WORDS[r.k])}. Pick a longer range, or keep logging your sets.</p>`}</div>
    <p class="muted fs13">Tap a lift to see its estimated 1RM over time.</p>`;
}
function strengthChart() {
  const rows = strengthRows(), g = S.settings.bracket === 'F' ? 'women' : 'men';
  if (!rows.length) return `<p class="empty">${bw() ? 'Log a back squat, bench press or deadlift 1RM test' : 'Log a 1RM test and a weigh-in'} to see your lifts as multiples of bodyweight.</p>`;
  return `<p class="ch-sum">Your latest 1RMs ÷ your latest bodyweight</p><p class="muted fs14 m0">The mark is the book's Proven tier for ${g}.</p>${strengthBars(rows)}`;
}
function strengthBars(rows) {
  return `<div class="card stack mt12 sbars">${rows.map(x => { const top = Math.max(x.x, x.target || 0) * 1.15; return `<div><div class="row"><b class="grow">${esc(x.label)}</b><span class="num">${x.x.toFixed(2)}× ${x.target ? `<span class="muted">target ${x.target}×</span>` : ''}</span></div>
    <div class="sbar"><span class="${x.target && x.x >= x.target ? 'ok' : ''}" data-pct="${(x.x / top * 100).toFixed(1)}"></span>${x.target ? `<i class="mark" data-left="${(x.target / top * 100).toFixed(1)}"></i>` : ''}</div></div>`; }).join('')}</div>`;
}

/* ======================= EDIT PROGRESS (#progress/edit) ======================= */
function viewDashEdit() {
  const d = S.settings.dash;
  return `<div class="sec-h page-h mt4"><h2>Edit Progress</h2><a class="btn small primary" href="#progress" id="dashDone">Done</a></div>
    <p class="muted m0">Star up to ${DASH_FOCUS_MAX} to show them large at the top. Drag ≡ or use the arrows to reorder.</p>
    <div class="list edit-list mt12" id="dashList">${d.order.map((id, i) => `<div class="li ed-row" data-id="${id}">
      <button class="star" data-star="${id}" aria-pressed="${d.focus.includes(id)}" aria-label="Focus on ${esc(METRIC[id].label)}">${d.focus.includes(id) ? '★' : '☆'}</button>
      <b class="grow">${esc(METRIC[id].label)}</b>
      <button class="mv" data-mv="-1" aria-label="Move ${esc(METRIC[id].label)} up" ${i === 0 ? 'disabled' : ''}>▲</button><button class="mv" data-mv="1" aria-label="Move ${esc(METRIC[id].label)} down" ${i === d.order.length - 1 ? 'disabled' : ''}>▼</button>
      <span class="grip" aria-hidden="true">≡</span></div>`).join('')}</div>
    <p class="center mt12"><button class="linkbtn" id="dashReset">Reset to default</button></p>`;
}
function wireDashEdit() {
  const list = $('#dashList'), d = S.settings.dash;
  const commit = () => { d.order = $$('.ed-row', list).map(x => x.dataset.id); d.focus.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b)); save(); render(); };
  list.addEventListener('click', e => {
    const st = e.target.closest('[data-star]');
    if (st) {
      const id = st.dataset.star, on = d.focus.includes(id);
      if (!on && d.focus.length >= DASH_FOCUS_MAX) return toast(`Up to ${DASH_FOCUS_MAX}. Unstar one first.`);
      d.focus = on ? d.focus.filter(x => x !== id) : [...d.focus, id];
      // focus tiles show in the same order as the list
      d.focus.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b));
      save(); Haptic.tap(); render(); return;
    }
    const mv = e.target.closest('[data-mv]');
    if (mv) { const row = mv.closest('.ed-row'), i = d.order.indexOf(row.dataset.id), j = i + +mv.dataset.mv; if (j < 0 || j >= d.order.length) return; [d.order[i], d.order[j]] = [d.order[j], d.order[i]]; d.focus.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b)); save(); render(); $(`.ed-row[data-id="${row.dataset.id}"] [data-mv="${mv.dataset.mv}"]`)?.focus(); }
  });
  $('#dashReset').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to reset', () => { S.settings.dash = { focus: [...DASH_FOCUS], order: [...DASH_IDS] }; save(); render(); toast('Progress reset to the default order'); }));
  // Drag a row by its ≡ handle. Only here, in edit mode, so tiles never move while scrolling Progress.
  let drag = null;
  list.addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip'); if (!g) return;
    e.preventDefault(); const row = g.closest('.ed-row');
    drag = { row, id: e.pointerId }; row.classList.add('dragging');
    try { g.setPointerCapture(e.pointerId); } catch (x) { }
  });
  list.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const rows = $$('.ed-row', list).filter(x => x !== drag.row);
    const after = rows.find(x => { const b = x.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
    if (after) list.insertBefore(drag.row, after); else list.appendChild(drag.row);
  });
  const end = e => { if (!drag || e.pointerId !== drag.id) return; drag.row.classList.remove('dragging'); drag = null; commit(); };
  list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end);
}
