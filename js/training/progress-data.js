import {
  addDays,
  dayGap,
  eachDay,
  isDay,
  isWeekday,
  mondayOf,
  shortDay,
  today,
} from '../lib/dates.js';
import { fmtNum, mean, safeNum } from '../lib/numbers.js';
import { own } from '../lib/objects.js';
import { SESS, pickup, trackOf } from '../program/sessions.js';
import { TESTS } from '../program/standards.js';
import { dayOfSession } from '../storage/records.js';
import { DASH_RANGES } from '../store/defaults.js';
import { state } from '../store/state.js';
import { LIMITS, showLen, showW } from '../store/units.js';
import { cardioBurn, workoutBurn } from './calories.js';
import { allSets, isTracked } from './records.js';
import { bw, latest } from './results.js';
import { heightIn, whtr } from './standards.js';

export const RANGE_LBL = {
  wk: 'Week',
  '4w': '4 wk',
  '12w': '12 wk',
  cyc: 'Cycle',
  yr: 'Year',
  all: 'All',
};

export const RANGE_WORDS = {
  wk: 'this week',
  '4w': '4 weeks',
  '12w': '12 weeks',
  cyc: 'this cycle',
  yr: 'a year',
  all: 'all time',
};

// The range a chip stands for: { k, from, to, days, note }. A note says when the app picked something by itself.
export function rangeOf(k, D) {
  const t = today();
  k = DASH_RANGES.includes(k) ? k : '4w';
  let from,
    note = '';
  if (k === 'wk') from = mondayOf(t);
  else if (k === '4w') from = addDays(t, -27);
  else if (k === '12w') from = addDays(t, -83);
  else if (k === 'yr') from = addDays(t, -364);
  else if (k === 'cyc') {
    const id = pickup(),
      tr = trackOf(id ? SESS[id].track : 'c7');
    const ds = tr.ids
      .map(x => state.done[x])
      .filter(x => typeof x === 'string' && isDay(x) && x <= t)
      .sort();
    if (ds.length) from = ds[0];
    else {
      from = addDays(t, -27);
      note = `${tr.name} hasn't started yet, so this shows 4 weeks.`;
    }
  } else {
    from = D.first && D.first < t ? D.first : addDays(t, -27);
  }
  if (from > t) from = t;
  return { k, from, to: t, days: dayGap(from, t) + 1, note };
}

// One pass over the logs, made once per screen: sessions done, training time and calories burned, weigh-ins.
export function dashData() {
  const t = today(),
    D = { done: new Map(), train: new Map(), body: new Map(), first: null };
  const seen = d => {
    if (!D.first || d < D.first) D.first = d;
  };
  const ok = d => typeof d === 'string' && isDay(d) && d <= t;
  // sessions done: program sessions and custom workouts
  for (const id of Object.keys(state.done)) {
    const d = state.done[id];
    if (own(SESS, id) && ok(d)) {
      D.done.set(d, (D.done.get(d) || 0) + 1);
      seen(d);
    }
  }
  for (const r of state.runs)
    if (r.done && ok(r.date)) {
      D.done.set(r.date, (D.done.get(r.date) || 0) + 1);
      seen(r.date);
    }
  // training time and calories burned: every workout with sets or a check mark that day, plus runs and rucks
  const sids = new Map(),
    addS = (d, id) => {
      if (!ok(d)) return;
      if (!sids.has(d)) sids.set(d, new Set());
      sids.get(d).add(id);
    };
  for (const id of Object.keys(state.done)) if (own(SESS, id)) addS(state.done[id], id);
  for (const id of Object.keys(state.logs))
    if (own(SESS, id) || id.startsWith('u-')) addS(dayOfSession(state, id), id);
  const tr = d => {
    if (!D.train.has(d)) D.train.set(d, { sec: 0, kcal: 0, n: 0, need: false });
    seen(d);
    return D.train.get(d);
  };
  for (const [d, set] of sids)
    for (const id of set) {
      const w = workoutBurn(id, d);
      if (!w) continue;
      const x = tr(d);
      x.sec += safeNum(w.sec) || 0;
      if (w.need) x.need = true;
      else {
        x.kcal += safeNum(w.kcal) || 0;
        x.n++;
      }
    }
  for (const c of state.cardio)
    if (ok(c.date)) {
      const w = cardioBurn(c),
        x = tr(c.date);
      x.sec += safeNum(c.sec) || 0;
      if (w.need) x.need = true;
      else {
        x.kcal += safeNum(w.kcal) || 0;
        x.n++;
      }
    }
  for (const b of state.body)
    if (ok(b.date)) {
      if (!D.body.has(b.date)) D.body.set(b.date, { bw: [], waist: [] });
      const x = D.body.get(b.date);
      if (safeNum(b.bw)) x.bw.push(+b.bw);
      if (safeNum(b.waist)) x.waist.push(+b.waist);
      seen(b.date);
    }
  for (const x of state.tests) if (ok(x.date)) seen(x.date);
  for (const x of state.extra) if (ok(x.date)) seen(x.date);
  return D;
}

// What one day holds for a metric, in the units shown on screen. null: nothing logged that day.
export function dayVal(id, d, D) {
  if (id === 'sessions') return D.done.get(d) || 0;
  if (id === 'time') {
    const x = D.train.get(d);
    return x ? x.sec / 3600 : 0;
  }
  if (id === 'burn') {
    const x = D.train.get(d);
    return x && x.n ? x.kcal : x && x.need ? null : 0;
  }
  if (id === 'bw') {
    const x = D.body.get(d);
    const m = x && mean(x.bw);
    return m == null ? null : +showW(m);
  }
  if (id === 'waist') {
    const x = D.body.get(d);
    const m = x && mean(x.waist);
    return m == null ? null : m;
  }
  return null;
}

// Bodyweight 7-day average at a day: every weigh-in from 6 days before to that day.
export function bw7(d, D) {
  const v = [];
  for (let i = 0; i < 7; i++) {
    const x = D.body.get(addDays(d, -i));
    if (x) v.push(...x.bw);
  }
  const m = mean(v);
  return m == null ? null : +showW(m);
}

export const METRIC = {
  sessions: { label: 'Sessions', grp: 'w', sum: true, bar: true },
  time: { label: 'Training time', grp: 'w', sum: true, bar: true, dp: 1, unit: ' h' },
  burn: { label: 'Burned (est.)', grp: 'w', sum: true, bar: true, unit: ' kcal' },
  bw: { label: 'Bodyweight', grp: 'd', line: true, dp: 1 },
  waist: { label: 'Waist and ratio', grp: 'd', line: true, dp: 1 },
  prs: { label: 'PRs', grp: 'w', sum: true, bar: true },
  strength: { label: 'Strength vs bodyweight', grp: 'w' },
};

// The grouping a chart uses, and a note when the app changed it by itself.
export function grpFor(id, r) {
  let g = state.settings.ui.grp[id] || METRIC[id].grp,
    note = '';
  if (r.k === 'wk' && g !== 'd') {
    g = 'd';
    note = 'Showing daily because the range is one week.';
  } else if (g === 'd' && r.days > 92) {
    g = 'w';
    note = `Showing weekly because the range is ${r.k === 'yr' ? 'a year' : 'over 3 months'}.`;
  }
  if (g === 'w' && r.days > 730) {
    g = 'm';
    note = 'Showing monthly because the range is over two years.';
  }
  return { g, note };
}

// The days of a range cut into days, weeks (Monday to Sunday) or months: [{ from, to, label }].
export function buckets(r, g) {
  const out = [];
  if (g === 'd') {
    for (const d of eachDay(r.from, r.to)) out.push({ from: d, to: d, label: shortDay(d) });
    return out;
  }
  if (g === 'w') {
    for (let s = mondayOf(r.from), i = 0; s <= r.to && i < 600; s = addDays(s, 7), i++)
      out.push({
        from: s < r.from ? r.from : s,
        to: addDays(s, 6) > r.to ? r.to : addDays(s, 6),
        label: shortDay(s),
      });
    return out;
  }
  const multiYear = r.from.slice(0, 4) !== r.to.slice(0, 4);
  for (let s = r.from.slice(0, 8) + '01', i = 0; s <= r.to && i < 200; i++) {
    const [y, m] = s.split('-').map(Number),
      nx = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    out.push({
      from: s < r.from ? r.from : s,
      to: addDays(nx, -1) > r.to ? r.to : addDays(nx, -1),
      label: new Date(y, m - 1, 1).toLocaleDateString(
        'en-US',
        multiYear ? { month: 'short', year: '2-digit' } : { month: 'short' },
      ),
    });
    s = nx;
  }
  return out;
}

// A chart's points: sums for training, averages over the days logged for the body. n: days with something logged.
export function seriesOf(id, r, g, D) {
  const m = METRIC[id];
  return buckets(r, g).map(b => {
    const vals = [];
    let n = 0,
      raw = [];
    for (const d of eachDay(b.from, b.to)) {
      const v = dayVal(id, d, D);
      if (v == null) continue;
      vals.push(v);
      if (!m.sum || v > 0) n++;
      if (id === 'bw' && g === 'd') raw = [...(D.body.get(d) || { bw: [] }).bw.map(x => +showW(x))];
    }
    let v = m.sum ? (vals.length ? vals.reduce((a, x) => a + x, 0) : null) : mean(vals);
    if (id === 'bw' && g === 'd') v = vals.length ? bw7(b.from, D) : null; // the 7-day average on days with a weigh-in
    if (id === 'waist' && v != null && heightIn()) v = whtr(v, heightIn());
    else if (id === 'waist' && v != null) v = +showLen(v);
    return { v: safeNum(v), n, label: b.label, raw, from: b.from, to: b.to };
  });
}

export const sumOver = (id, r, D) => {
  let s = 0;
  for (const d of eachDay(r.from, r.to)) s += dayVal(id, d, D) || 0;
  return s;
};

export const weekdays = r => {
  let n = 0;
  for (const d of eachDay(r.from, r.to)) if (isWeekday(d)) n++;
  return n;
};

export const weeksIn = r => Math.max(1, r.days / 7);

export const arrow = (dv, unit, good) => {
  if (safeNum(dv) == null) return '';
  const z = Math.abs(dv) < 0.05;
  return `<span class="chg ${z ? '' : dv < 0 === (good === 'down') ? 'good' : 'warn'}">${z ? '=' : dv < 0 ? '▼' : '▲'} ${fmtNum(Math.abs(dv), 1)}${unit}</span>`;
};

// Weigh-ins in a range, oldest first, in screen units.
export function weighIns(r, D, k) {
  const out = [];
  for (const d of eachDay(r.from, r.to)) {
    const x = D.body.get(d);
    const m = x && mean(x[k]);
    if (m != null) out.push({ d, v: k === 'bw' ? +showW(m) : +showLen(m), lb: m });
  }
  return out;
}

// PR events: each time a lift's heaviest weight went up (one per lift per day), after the first day it was logged. Never saved.
export function prEvents() {
  const by = new Map();
  for (const s of allSets())
    if (
      s.name &&
      typeof s.name === 'string' &&
      isDay(s.date) &&
      s.w > 0 &&
      s.w <= LIMITS.weight[1]
    ) {
      if (!by.has(s.name)) by.set(s.name, []);
      by.get(s.name).push(s);
    }
  const out = [];
  for (const [name, sets] of by) {
    if (!isTracked(name)) continue;
    sets.sort((a, b) => a.date.localeCompare(b.date));
    let best = 0;
    const day = new Map();
    for (const s of sets) {
      if (best > 0 && s.w > best && s.date > sets[0].date) {
        const w = day.get(s.date);
        if (!w || s.w > w.w || (s.w === w.w && s.r > w.r))
          day.set(s.date, { name, date: s.date, w: s.w, r: s.r });
      }
      best = Math.max(best, s.w);
    }
    out.push(...day.values());
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
}

// The main lifts as multiples of bodyweight, against the Proven tier. target is null for a lift without tiers (deadlift).
const STRENGTH_LIFTS = [
  ['squat', 'Back squat'],
  ['bench', 'Bench press'],
  ['dead', 'Deadlift'],
  ['hex', 'Hex bar deadlift'],
];

export function strengthRows() {
  const b = bw(),
    g = state.settings.bracket === 'F' ? 'F' : 'M';
  if (!b) return [];
  return STRENGTH_LIFTS.map(([k, label]) => {
    const l = latest(k);
    if (!l) return null;
    const x = safeNum(+l.value / b);
    return x == null
      ? null
      : {
          k,
          label,
          x: Math.round(x * 100) / 100,
          target: TESTS[k].tiers ? TESTS[k].tiers[g][1] : null,
          date: l.date,
        };
  }).filter(Boolean);
}
