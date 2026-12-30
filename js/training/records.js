import { SESS, blockExName, dayVersions } from '../program/sessions.js';
import { state } from '../store/state.js';
import { LIMITS, fmtLoad, fmtW } from '../store/units.js';
import { customKindLoad } from './exercises.js';
import { lineEx, logKind } from './logging-kinds.js';

// Epley estimate. Only used for sets of 1–12 reps with a weight; beyond 12 the estimate isn't meaningful.
// Only real loads count (finite, within the 2,000 lb typing limit), so a damaged value can never make an Infinity PR.
const e1rm = (w, r) =>
  w > 0 && w <= LIMITS.weight[1] && r >= 1 && r <= 12 ? (r === 1 ? w : w * (1 + r / 30)) : 0;

// Every logged set, from sessions and from extra lifts.
export function allSets() {
  const out = [];
  Object.entries(state.logs).forEach(([sid, o]) => {
    const names = o._names || {};
    Object.entries(o).forEach(([key, arr]) => {
      if (key.startsWith('_') || !Array.isArray(arr)) return;
      arr.forEach((x, k) => {
        if (x && +x.r > 0)
          out.push({
            name: names[key],
            w: Math.max(0, +x.w || 0),
            r: +x.r,
            date: o._date || '',
            sid,
            key,
            k,
          });
      });
    });
  });
  state.extra.forEach(e =>
    (e.sets || []).forEach((x, k) => {
      if (x && +x.r > 0)
        out.push({
          name: e.name,
          w: Math.max(0, +x.w || 0),
          r: +x.r,
          date: e.date,
          sid: 'x' + e.id,
          key: '',
          k,
        });
    }),
  );
  return out;
}

export const hasHistory = name => allSets().some(s => s.name === name);

// Movements the app only checks off (v1.9.2): reps logged for them before stay saved, but aren't Lift PRs.
// A movement the program ever gives boxes to counts, and so does any lift the user logged by hand (Log a lift).
let _progKinds = null;

function progKinds() {
  if (_progKinds) return _progKinds;
  _progKinds = new Map();
  const see = ex => {
    if (_progKinds.get(ex.name) !== true) _progKinds.set(ex.name, logKind(ex) !== 'done');
  };
  for (const id of Object.keys(SESS))
    for (const b of [SESS[id].day, ...dayVersions(SESS[id].was)].flatMap(d => d.blocks)) {
      if (b.type === 'exercise') see({ name: blockExName(b), reps: b.reps, load: b.load });
      (b.exercises || []).forEach(see);
      (b.lines || []).forEach(l => {
        const ex = lineEx(l);
        if (ex) see(ex);
      });
    }
  return _progKinds;
}

export function isTracked(name) {
  if (state.extra.some(e => e.name === name)) return true;
  const k = progKinds().get(name);
  return k != null
    ? k
    : logKind({ name, reps: '8', load: '', kindLoad: customKindLoad(name) }) !== 'done';
}

// The Lift PRs list. all: every movement with history, for its own chart.
export function prTable(all) {
  // keyed by Map, not a plain object: a lift the user names "toString" or "constructor" is just another lift
  const m = new Map();
  allSets().forEach(s => {
    if (!s.name || typeof s.name !== 'string') return;
    let p = m.get(s.name);
    if (!p)
      m.set(
        s.name,
        (p = {
          name: s.name,
          w: 0,
          wr: 0,
          wd: '',
          e: 0,
          ed: '',
          r: 0,
          rd: '',
          vol: 0,
          vd: '',
          n: 0,
          days: new Map(),
        }),
      );
    p.n++;
    if (s.w > p.w || (s.w === p.w && s.r > p.wr)) {
      p.w = s.w;
      p.wr = s.r;
      p.wd = s.date;
    }
    const e = e1rm(s.w, s.r);
    if (e > p.e) {
      p.e = e;
      p.ed = s.date;
    }
    if (!s.w && s.r > p.r) {
      p.r = s.r;
      p.rd = s.date;
    }
    const day = (p.days.get(s.sid) || 0) + s.w * s.r;
    p.days.set(s.sid, day);
    if (day > p.vol) {
      p.vol = day;
      p.vd = s.date;
    }
  });
  return [...m.values()]
    .filter(p => all || isTracked(p.name))
    .map(p => {
      delete p.days;
      return p;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Called when a set is checked. A new best as { msg, big, sub } (the short message, and the banner's two lines), or null.
const checkPR = (...a) => {
  const p = findPR(...a);
  return p ? p.msg : null;
};

export function findPR(name, w, r, sid, key, k) {
  if (!name || !(r > 0)) return null; // a set with no reps is never a PR
  const others = allSets().filter(
    s => s.name === name && !(s.sid === sid && s.key === key && s.k === k),
  );
  // a PR beats an earlier workout: the first time you log a lift, its ramp sets have nothing to beat
  if (!others.some(s => s.sid !== sid)) return null;
  if (w > 0) {
    if (others.every(s => w > s.w))
      return {
        msg: `New PR: ${name} ${fmtW(w)}`,
        big: `${fmtW(w)} × ${r}`,
        sub: `Heaviest yet. Last best: ${fmtW(Math.max(0, ...others.map(s => s.w)))}`,
      };
    const sameW = others.filter(s => s.w === w);
    if (sameW.length && sameW.every(s => r > s.r))
      return {
        msg: `Rep PR: ${name} ${fmtW(w)} × ${r}`,
        big: `${fmtW(w)} × ${r}`,
        sub: `Most reps at this weight. Last best: ${Math.max(...sameW.map(s => s.r))}`,
      };
    const e = e1rm(w, r),
      best = Math.max(0, ...others.map(s => e1rm(s.w, s.r)));
    if (e && best && e > best)
      return {
        msg: `New estimated 1RM: ${name} ${fmtLoad(e)}`,
        big: `${fmtW(w)} × ${r}`,
        sub: `Your one-rep max is now about ${fmtLoad(e)}`,
      };
    return null;
  }
  const bwSets = others.filter(s => !s.w);
  if (bwSets.length && bwSets.every(s => r > s.r))
    return {
      msg: `Rep PR: ${name} ${r} reps`,
      big: `${r} reps`,
      sub: `Last best: ${Math.max(...bwSets.map(s => s.r))}`,
    };
  return null;
}

// Per-day series for one exercise: best e1RM (or best reps for bodyweight work) and total volume.
export function series(name) {
  const byDay = {};
  allSets()
    .filter(s => s.name === name && s.date)
    .forEach(s => {
      const d = (byDay[s.date] = byDay[s.date] || { date: s.date, e: 0, w: 0, r: 0, vol: 0 });
      d.e = Math.max(d.e, e1rm(s.w, s.r));
      d.w = Math.max(d.w, s.w);
      d.r = Math.max(d.r, s.r);
      d.vol += s.w * s.r;
    });
  return Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
}
