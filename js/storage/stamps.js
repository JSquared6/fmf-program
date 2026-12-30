import { isDay } from '../lib/dates.js';
import { isObj, uid } from '../lib/objects.js';
import { REC_ARRAYS, dayOfSession } from './records.js';

/* ---------- last-changed times and tombstones (v1.7.0) ----------
   Each save compares every record with how it looked at the last save. A new or changed record gets u = now;
   a record that's gone leaves a tombstone { id, del: true, u, k, d } in S.tombs. No screen reads either. */
const Stamp = { of: null, seen: new Map() }; // the state it describes, and "kind id" → { j: the record's JSON without u, d: its day }

const sansU = (x, f) =>
  JSON.stringify(x, function (k, v) {
    return this === x && k === f ? undefined : v;
  });

const hasSet = x => x && (x.w || x.r || x.t || x.ok);

export function stamp(s, now, fresh) {
  fresh = fresh || Stamp.of !== s; // a whole new state (import, erase, sample): no tombstones for what it replaced
  const seen = new Map();
  const see = (k, id, x, uf, d) => {
    const j = uf ? sansU(x, uf) : JSON.stringify(x),
      was = Stamp.seen.get(k + ' ' + id);
    if (uf && (!(x[uf] >= 1) || (!fresh && (!was || was.j !== j)))) x[uf] = now;
    seen.set(k + ' ' + id, { j, d: typeof d === 'string' ? d : '' });
  };
  for (const k of REC_ARRAYS)
    for (const x of s[k] || []) {
      if (!x.id) x.id = uid();
      see(k, x.id, x, 'u', x.date);
    }
  for (const id of Object.keys(s.logs || {})) {
    const o = s.logs[id];
    if (!isObj(o)) continue;
    for (const a of Object.values(o))
      if (Array.isArray(a)) for (const x of a) if (hasSet(x) && !x.id) x.id = uid(); // set rows get an id when first saved
    see('logs', id, o, '_u', o._date || dayOfSession(s, id));
  }
  for (const id of Object.keys(s.done || {}))
    see('done', id, s.done[id], null, typeof s.done[id] === 'string' ? s.done[id] : null);
  for (const id of Object.keys(s.notes || {}))
    see('notes', id, s.notes[id], null, dayOfSession(s, id));
  if (!fresh)
    for (const [key, w] of Stamp.seen)
      if (!seen.has(key)) {
        const sp = key.indexOf(' '),
          t = { id: key.slice(sp + 1), del: true, u: now, k: key.slice(0, sp) };
        if (isDay(w.d)) t.d = w.d;
        s.tombs.push(t);
      }
  if (s.tombs && s.tombs.length) s.tombs = s.tombs.filter(t => !seen.has(t.k + ' ' + t.id)); // a record that came back needs no tombstone
  Stamp.of = s;
  Stamp.seen = seen;
}

export const stampBase = s => stamp(s, Date.now(), true);
