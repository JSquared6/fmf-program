import { addDays, dayGap, dayNum, daysSince, today } from '../lib/dates.js';
import { fmtNum, safeNum } from '../lib/numbers.js';
import { state } from '../store/state.js';
import { KG_PER_LB, weightUnit, isKg } from '../store/units.js';
import { weighIns } from './progress-data.js';

export const lastBody = () =>
  [...state.body].sort((a, b) => b.date.localeCompare(a.date))[0] || null;

export const lastOf = k =>
  [...state.body].filter(x => x[k]).sort((a, b) => b.date.localeCompare(a.date))[0] || null;

const agoWords = d => {
  const n = daysSince(d);
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
};

// Pounds a week over the last 3 weeks, or null until there are 3 weigh-ins at least 2 weeks apart.
export function weightRate(D) {
  const t = today(),
    w = weighIns({ from: addDays(t, -20), to: t }, D, 'bw');
  if (w.length < 3 || dayGap(w[0].d, w[w.length - 1].d) < 14) return null;
  const s = slope(w.map(p => ({ x: dayNum(p.d), y: p.lb })));
  return s == null ? null : s * 7;
}

export function rateWords(lb) {
  if (lb == null) return '';
  const v = +fmtNum(isKg() ? lb * KG_PER_LB : lb, 1);
  return !v ? 'Holding steady' : `${v < 0 ? 'Down' : 'Up'} ${Math.abs(v)} ${weightUnit()} a week`;
}

// The smoothed line: each weigh-in pulls it part of the way, more after a longer gap, so one odd day barely moves it.
export function trendOf(list) {
  let t = null,
    prev = null;
  return list.map(p => {
    if (t == null) t = p.v;
    else t += (1 - Math.exp(-dayGap(prev, p.d) / 14)) * (p.v - t);
    prev = p.d;
    return { ...p, t };
  });
}

// Least-squares slope of [{ x: day number, y }], per day.
function slope(pts) {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / n,
    my = pts.reduce((a, p) => a + p.y, 0) / n;
  const num = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0),
    den = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return den ? safeNum(num / den) : null;
}
