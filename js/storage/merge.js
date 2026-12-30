import { badKey, isObj, own } from '../lib/objects.js';
import { REC_ARRAYS } from './records.js';

// Two states into one (v1.7.0): the "Merge" import, and a month this phone couldn't read while the old copy still exists.
// Records with the same id keep the newer u, and a tombstone wins when it's newer. Check marks and notes come from both,
// the newer side winning where both have one. Settings, profile, goals and timers stay as they are on this phone (a).
// Both states must come from hydrate(). The result goes through hydrate() again before use.
export function mergeState(a, b, bTime, aTime) {
  aTime = +aTime || +a._saved || 0;
  bTime = +bTime || 0;
  const out = { ...a },
    tomb = new Map();
  for (const t of [...a.tombs, ...b.tombs]) {
    const key = t.k + ' ' + t.id,
      w = tomb.get(key);
    if (!w || w.u < t.u) tomb.set(key, t);
  }
  const gone = (k, id, u) => {
    const t = tomb.get(k + ' ' + id);
    return !!t && t.u >= (+u || 0);
  };
  for (const k of REC_ARRAYS) {
    const m = new Map(),
      loose = [];
    for (const x of [...a[k], ...b[k]]) {
      if (!x.id) {
        loose.push(x);
        continue;
      }
      const w = m.get(x.id);
      if (!w || (+x.u || 0) > (+w.u || 0)) m.set(x.id, x);
    }
    out[k] = [...m.values()].filter(x => !gone(k, x.id, x.u)).concat(loose);
  }
  out.logs = {};
  for (const [src, side] of [
    [a.logs, 0],
    [b.logs, 1],
  ])
    for (const id of Object.keys(src)) {
      if (badKey(id)) continue;
      const x = src[id],
        w = own(out.logs, id) ? out.logs[id] : null;
      if (!w || (side && (+x._u || 0) > (+w._u || 0))) out.logs[id] = x;
    }
  for (const id of Object.keys(out.logs))
    if (gone('logs', id, out.logs[id]._u)) delete out.logs[id];
  for (const k of ['done', 'notes']) {
    out[k] = {};
    const first = bTime > aTime ? [a, aTime] : [b, bTime],
      then = bTime > aTime ? [b, bTime] : [a, aTime]; // the newer side goes last and wins
    for (const [st, t] of [first, then])
      for (const id of Object.keys(st[k]))
        if (!badKey(id) && !gone(k, id, t)) out[k][id] = st[k][id];
  }
  if (isObj(a.settings) && isObj(b.settings))
    out.settings = {
      ...a.settings,
      est: { ...b.settings.est, ...a.settings.est },
      feel: { ...b.settings.feel, ...a.settings.feel },
    }; // this phone's settings, plus 5-rep weights and "how do you feel" answers it doesn't have
  out.libDone = {};
  for (const st of [a, b])
    for (const id of Object.keys(st.libDone))
      if (!badKey(id) && Array.isArray(st.libDone[id]))
        out.libDone[id] = [
          ...new Set([...(own(out.libDone, id) ? out.libDone[id] : []), ...st.libDone[id]]),
        ];
  const live = new Set();
  for (const k of REC_ARRAYS) for (const x of out[k]) live.add(k + ' ' + x.id);
  for (const k of ['logs', 'done', 'notes'])
    for (const id of Object.keys(out[k])) live.add(k + ' ' + id);
  out.tombs = [...tomb.values()].filter(t => !live.has(t.k + ' ' + t.id));
  return out;
}
