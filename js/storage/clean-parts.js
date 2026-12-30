import { isDay } from '../lib/dates.js';
import { isObj, own } from '../lib/objects.js';
import { SESS } from '../program/sessions.js';
import { buildSegs, cleanCfg } from '../program/timer-config.js';
import { DASH_FOCUS, DASH_FOCUS_MAX, DASH_IDS, DASH_RANGES, FEELS } from '../store/defaults.js';
import { inRange } from '../store/units.js';

// Logged sets keep weight, reps and time only when they're real numbers inside the same limits as typing them in.
// Weights keep 2 decimals; reps and seconds are whole numbers (so nothing like "3e-323 reps" can ever show).
const SET_NORM = {
  weight: n => +n.toFixed(2) || 0,
  reps: n => Math.round(n) || 0,
  time: n => Math.round(n) || 0,
};

export function cleanSet(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const ok = (v, k) =>
    v === '' || v == null
      ? v
      : isFinite(+v) && inRange(+v, k)
        ? typeof v === 'number'
          ? SET_NORM[k](v)
          : String(SET_NORM[k](+v))
        : '';
  const out = { ...x };
  if ('w' in out) out.w = ok(out.w, 'weight');
  if ('r' in out) out.r = ok(out.r, 'reps');
  if ('t' in out) out.t = ok(out.t, 'time');
  if ('id' in out && !/^[A-Za-z0-9_-]{1,64}$/.test(String(out.id))) delete out.id; // set rows get an id when first saved (v1.7.0)
  return out;
}

// v1.9.0: Progress focus and order hold known metric ids only, each once. Unknown ids are dropped; missing ones go at the end.
export function cleanDash(v) {
  const ids = a =>
    Array.isArray(a)
      ? [...new Set(a.filter(x => typeof x === 'string' && DASH_IDS.includes(x)))]
      : null;
  const o = isObj(v) ? v : {},
    f = ids(o.focus),
    ord = ids(o.order) || [];
  return {
    focus: f ? f.slice(0, DASH_FOCUS_MAX) : [...DASH_FOCUS],
    order: [...ord, ...DASH_IDS.filter(x => !ord.includes(x))],
  };
}

export function cleanUi(v) {
  const o = isObj(v) ? v : {},
    grp = {};
  if (isObj(o.grp))
    for (const k of Object.keys(o.grp))
      if (DASH_IDS.includes(k) && ['d', 'w', 'm'].includes(o.grp[k])) grp[k] = o.grp[k];
  const tag = x => (typeof x === 'string' && /^[A-Za-z -]{0,20}$/.test(x) ? x : '');
  const out = {
    range: DASH_RANGES.includes(o.range) ? o.range : '4w',
    grp,
    mus: tag(o.mus),
    eq: tag(o.eq),
  };
  // v1.17.0: the workout in progress { id, at: when Start was tapped, bk: the block left open }
  if (isObj(o.sess) && typeof o.sess.id === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(o.sess.id)) {
    out.sess = { id: o.sess.id };
    if (typeof o.sess.at === 'number' && o.sess.at > 0 && o.sess.at < 8.64e15)
      out.sess.at = o.sess.at;
    if (typeof o.sess.bk === 'string' && /^[A-Z]{1,2}$/.test(o.sess.bk)) out.sess.bk = o.sess.bk;
    if (Array.isArray(o.sess.rec))
      out.sess.rec = o.sess.rec.filter(x => typeof x === 'string' && x.length <= 80).slice(0, 60); // lifts and tests whose record banner was shown (v1.24.0)
  }
  return out;
}

// Saved answers: known sessions and known words only.
export function cleanFeel(v) {
  const o = {};
  if (isObj(v))
    for (const k of Object.keys(v))
      if (own(SESS, k) && isObj(v[k]) && own(FEELS, v[k].v) && isDay(v[k].d))
        o[k] = { v: v[k].v, d: v[k].d };
  return o;
}

// A typed number saved as text (maintenance calories, Strength Ladder goals): kept only inside its limits, else blank.
export function numText(v, k, norm) {
  if (v === '' || v == null || typeof v === 'object' || typeof v === 'boolean') return '';
  const n = +String(v).trim();
  return String(v).trim() !== '' && isFinite(n) && inRange(n, k) ? String(norm(n)) : '';
}

// The workout timer (clock.js) is rebuilt from its setup, never trusted as saved: bad numbers can't hang or crash it.
export function cleanBt(bt, fin) {
  if (!bt || typeof bt !== 'object' || Array.isArray(bt)) return null;
  const cfg = cleanCfg(bt.cfg);
  if (!cfg) return null;
  const segs = buildSegs(cfg);
  if (!segs.length) return null;
  const i = Number.isInteger(bt.i) && bt.i >= 0 && bt.i <= segs.length ? bt.i : 0;
  // the hold names a set to fill in when the timer ends; it must point at a real session slot, never at __proto__
  const h = bt.hold,
    slot = v =>
      typeof v === 'string' &&
      v &&
      v.length <= 200 &&
      !['__proto__', 'constructor', 'prototype'].includes(v);
  const hold =
    h &&
    typeof h === 'object' &&
    slot(h.sid) &&
    slot(h.key) &&
    Number.isInteger(h.k) &&
    h.k >= 0 &&
    h.k < 100
      ? {
          sid: h.sid,
          key: h.key,
          k: h.k,
          name: typeof h.name === 'string' ? h.name : '',
          ...(h.chk === true ? { chk: true } : {}),
        }
      : null;
  return {
    label: typeof bt.label === 'string' ? bt.label : cfg.label || 'Timer',
    cfg,
    segs,
    i,
    segStart: fin(bt.segStart, 0, 8.64e15) ? bt.segStart : null,
    segAcc: fin(bt.segAcc, 0, 8.64e15) ? bt.segAcc : 0,
    startedAt: fin(bt.startedAt, 0, 8.64e15) ? bt.startedAt : null,
    laps: Array.isArray(bt.laps)
      ? bt.laps.slice(0, segs.length).map(x => (fin(x, 0, 8.64e12) ? x : null))
      : [],
    done: bt.done === true || i >= segs.length,
    hold,
  };
}
