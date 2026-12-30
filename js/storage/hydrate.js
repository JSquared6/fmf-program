import { SCHEMA_VERSION } from '../config.js';
import { isDay } from '../lib/dates.js';
import { toast } from '../lib/feedback.js';
import { trimN } from '../lib/numbers.js';
import { isObj, own, uid } from '../lib/objects.js';
import { cbScore } from '../program/combine.js';
import { SESS } from '../program/sessions.js';
import { TESTS, testValue } from '../program/standards.js';
import { cleanFuel } from './clean-fuel.js';
import { cleanBt, cleanDash, cleanFeel, cleanSet, cleanUi, numText } from './clean-parts.js';
import { migrate, schemaOf } from './migrations.js';
import { REC_ARRAYS, TOMB_DAYS, TOMB_KINDS } from './records.js';
import { BLANK, EST_LIFTS } from '../store/defaults.js';
import { inRange } from '../store/units.js';

export function hydrate(d) {
  const b = BLANK();
  if (!d || typeof d !== 'object' || Array.isArray(d)) return b;
  if (schemaOf(d.schemaVersion) > SCHEMA_VERSION)
    toast(
      'This backup came from a newer version of the app. Update the app, then import it again.',
    );
  // Drop keys that could tamper with object prototypes, at any depth, before anything reads the data.
  // Long strings are cut (names and labels to 200 characters, anything else to 5000), so one bad value can't stall the app.
  // toString / valueOf keys are dropped too: an object carrying them can't be turned into text or a number.
  d = migrate(
    JSON.parse(JSON.stringify(d), (k, v) =>
      k === '__proto__' ||
      k === 'constructor' ||
      k === 'prototype' ||
      k === 'toString' ||
      k === 'valueOf'
        ? undefined
        : typeof v === 'string'
          ? v.slice(0, k === 'name' || k === 'label' ? 200 : 5000)
          : v,
    ),
  );
  for (const k of Object.keys(b)) {
    const v = d[k],
      def = b[k];
    if (v === undefined) continue;
    if (Array.isArray(def))
      b[k] = Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : def;
    else if (def && typeof def === 'object')
      b[k] = v && typeof v === 'object' && !Array.isArray(v) ? Object.assign(def, v) : def;
    else if (def === null) b[k] = v && typeof v === 'object' ? v : null;
    else b[k] = v;
  }
  const fin = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  // Rest timer: a real end time, a sane length and a text label, or no timer at all.
  if (b.timer)
    b.timer =
      fin(b.timer.end, 1, 8.64e15) && fin(b.timer.total, 0, 1e7)
        ? {
            end: b.timer.end,
            total: b.timer.total,
            label: typeof b.timer.label === 'string' ? b.timer.label : 'Rest',
          }
        : null;
  b.bt = cleanBt(b.bt, fin);
  b.clock = {
    start: fin(b.clock && b.clock.start, 0, 8.64e15) ? b.clock.start : null,
    acc: fin(b.clock && b.clock.acc, 0, 8.64e15) ? b.clock.acc : 0,
  };
  if (b.cbDraft && (typeof b.cbDraft !== 'object' || Array.isArray(b.cbDraft))) b.cbDraft = null;
  b.schemaVersion = SCHEMA_VERSION;
  if (!['lb', 'kg'].includes(b.settings.units)) b.settings.units = 'lb';
  if (!['M', 'F'].includes(b.settings.bracket)) b.settings.bracket = 'M';
  if (!['system', 'dark', 'light'].includes(b.settings.theme)) b.settings.theme = 'system';
  b.settings.maint = numText(b.settings.maint, 'cal', n => Math.round(n));
  // v1.6.0 settings: guide, tips, assessment prompt, reminders
  const st = b.settings,
    bool = (v, d) => (typeof v === 'boolean' ? v : d);
  st.guideSeen = bool(st.guideSeen, false);
  st.tips = bool(st.tips, true);
  st.assessDismissed = bool(st.assessDismissed, false);
  st.remindFuel = bool(st.remindFuel, true);
  st.remindWeigh = bool(st.remindWeigh, true);
  st.sound = bool(st.sound, true);
  st.tipShown = bool(st.tipShown, false);
  if (!['', 'entry', 'onramp', 'pick', 'free'].includes(st.start)) st.start = '';
  if (!own(SESS, st.from)) st.from = '';
  st.remindFuelHour =
    Number.isInteger(st.remindFuelHour) && st.remindFuelHour >= 5 && st.remindFuelHour <= 23
      ? st.remindFuelHour
      : 19;
  st.remindWeighDays = [1, 3, 7, 14].includes(st.remindWeighDays) ? st.remindWeighDays : 7;
  st.entriesAtBackup =
    Number.isInteger(st.entriesAtBackup) && st.entriesAtBackup >= 0 ? st.entriesAtBackup : 0;
  // v1.7.0 settings: What's new, its one-time tours, and the full opening animation on first launch only
  st.splashSeen = bool(st.splashSeen, false);
  st.lastSeenVersion =
    typeof st.lastSeenVersion === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(st.lastSeenVersion)
      ? st.lastSeenVersion
      : '';
  {
    const o = st.toursSeen;
    st.toursSeen = {};
    if (o && typeof o === 'object' && !Array.isArray(o))
      for (const [x, v] of Object.entries(o))
        if (/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(x) && v === true) st.toursSeen[x] = true;
  }
  for (const k of ['tipsSeen', 'nudged']) {
    const o = st[k];
    st[k] = {};
    if (o && typeof o === 'object' && !Array.isArray(o))
      for (const [x, v] of Object.entries(o))
        if (/^[a-z]{1,20}$/.test(x) && (v === true || isDay(v))) st[k][x] = v;
  }
  // profile: short text only, a real birthday, gender M / F or blank
  for (const k of ['preferred', 'first', 'middle', 'last'])
    b.profile[k] = typeof b.profile[k] === 'string' ? b.profile[k].slice(0, 40) : '';
  if (!isDay(b.profile.birthday)) b.profile.birthday = '';
  if (!['M', 'F'].includes(b.profile.gender)) b.profile.gender = '';
  for (const g of ['squat', 'dead', 'hex', 'bench'])
    b.goals[g] = numText(b.goals[g], 'weight', trimN);
  const nn = v => (v === '' || v == null || !isFinite(+v) || +v < 0 ? null : +v);
  if (b.settings.lastBackup !== '' && !isDay(b.settings.lastBackup)) b.settings.lastBackup = '';
  for (const k of Object.keys(b.done))
    if (b.done[k] !== true && !isDay(b.done[k])) delete b.done[k];
  for (const k of Object.keys(b.notes)) if (typeof b.notes[k] !== 'string') delete b.notes[k];
  b.fuel = cleanFuel(b.fuel);
  b.cardio = b.cardio
    .filter(r => r.del !== true && isDay(r.date) && (r.kind === 'run' || r.kind === 'ruck'))
    .map(r => {
      const o = r.id != null ? { id: r.id } : {};
      Object.assign(o, {
        date: r.date,
        kind: r.kind,
        mi: fin(+r.mi, 0.1, 100) ? Math.round(+r.mi * 100) / 100 : null,
        sec: fin(+r.sec, 60, 24 * 3600) ? Math.round(+r.sec) : null,
      });
      if (r.kind === 'ruck') o.pack = fin(+r.pack, 1, 200) ? Math.round(+r.pack * 10) / 10 : null;
      if ('u' in r) o.u = r.u;
      return o;
    })
    .filter(r => r.mi && r.sec);
  b.profile.height = numText(b.profile.height, 'height', trimN);
  st.fuelTotal = bool(st.fuelTotal, false);
  st.feel = cleanFeel(st.feel);
  st.dash = cleanDash(st.dash);
  st.ui = cleanUi(st.ui);
  {
    const o = st.est;
    st.est = {};
    if (isObj(o)) for (const k of EST_LIFTS) if (fin(o[k], 5, 1000)) st.est[k] = o[k];
  }
  b.body = b.body
    .map(x => ({
      ...x,
      bw: nn(x.bw) && inRange(+x.bw, 'bw') ? +x.bw : null,
      waist: nn(x.waist) && inRange(+x.waist, 'waist') ? +x.waist : null,
    }))
    .filter(x => x.bw || x.waist);
  b.body = b.body.filter(x => isDay(x.date));
  b.tests = b.tests
    .filter(t => own(TESTS, t.type) && isDay(t.date))
    .map(t => ({ ...t, value: testValue(TESTS[t.type].unit, t.value) }))
    .filter(t => t.value != null);
  // Custom workouts: every field is text, as the editor saves it (sets 1–10), so no screen meets an object or a number.
  const txt = v =>
    typeof v === 'string'
      ? v
      : typeof v === 'number' && Math.abs(v) < 1e6
        ? String(+v.toFixed(2))
        : ''; // never "5e-324" or "1e+21"
  b.routines = b.routines
    .filter(r => r.id && Array.isArray(r.items))
    .map(r => ({
      ...r,
      name: typeof r.name === 'string' && r.name ? r.name : 'Workout',
      notes: txt(r.notes),
      items: r.items
        .filter(i => i && typeof i === 'object' && typeof i.name === 'string' && i.name)
        .map(i => ({
          ...i,
          sets: String(Math.min(10, Math.max(1, parseInt(i.sets) || 3))),
          reps: txt(i.reps),
          rest: txt(i.rest),
          load: txt(i.load),
        })),
    }));
  b.runs = b.runs
    .filter(r => r.id && r.rid && isDay(r.date))
    .map(r => ('notes' in r ? { ...r, notes: txt(r.notes) } : r));
  // set arrays can have gaps (set 3 logged before set 2); keep the gaps as empty sets, never null
  for (const sid in b.logs) {
    const o = b.logs[sid];
    if (!o || typeof o !== 'object' || Array.isArray(o)) {
      delete b.logs[sid];
      continue;
    }
    if ('_date' in o && !isDay(o._date)) delete o._date;
    if ('_names' in o) {
      const n = o._names;
      if (!n || typeof n !== 'object' || Array.isArray(n)) o._names = {};
      else for (const k of Object.keys(n)) if (typeof n[k] !== 'string') delete n[k];
    }
    for (const k in o) {
      if (Array.isArray(o[k])) o[k] = Array.from(o[k], cleanSet);
      else if (!k.startsWith('_')) delete o[k];
    } // set lists are lists
    // v1.9.0: blocks marked done by hand, { A: true }. Block letters only.
    if ('_bd' in o) {
      const x = o._bd;
      o._bd = {};
      if (isObj(x))
        for (const k of Object.keys(x))
          if (/^[A-Z]{1,2}$/.test(k) && x[k] === true) o._bd[k] = true;
      if (!Object.keys(o._bd).length) delete o._bd;
    }
  }
  b.extra = b.extra
    .filter(e => typeof e.name === 'string' && e.name && Array.isArray(e.sets) && isDay(e.date))
    .map(e => ({ ...e, sets: e.sets.map(cleanSet) }));
  // a Combine total is recomputed from its scores, never trusted as saved
  b.combine = b.combine
    .filter(c => isDay(c.date))
    .map(c => ({
      ...c,
      tot:
        c.fields && typeof c.fields === 'object' && !Array.isArray(c.fields)
          ? cbScore(c.fields, ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket).tot
          : 0,
      br: ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket,
      fields: c.fields && typeof c.fields === 'object' && !Array.isArray(c.fields) ? c.fields : {},
    }));
  // Lists are capped (newest kept), so a giant file can't make every screen crawl.
  for (const k of [
    'extra',
    'tests',
    'combine',
    'fuel',
    'body',
    'routines',
    'runs',
    'cardio',
    'tombs',
  ])
    if (b[k].length > 20000) b[k] = b[k].slice(-20000);
  // Ids end up in links and attributes, so anything that isn't a plain token (as uid() makes) gets a fresh id.
  const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
  const okId = v => SAFE_ID.test(String(v)) && !(String(v) in Object.prototype); // never "constructor", "toString", …
  for (const k of ['extra', 'tests', 'combine', 'fuel', 'body', 'routines', 'cardio'])
    b[k].forEach(x => {
      if ('id' in x && !okId(x.id)) x.id = uid();
    });
  b.runs = b.runs.filter(r => okId(r.id) && okId(r.rid));
  // v1.7.0: a last-changed time is a real time or nothing. A deleted record lives only in tombs, never in a list the screens read.
  const okU = v => typeof v === 'number' && isFinite(v) && v >= 1 && v < 8.64e15;
  for (const k of REC_ARRAYS)
    b[k] = b[k]
      .filter(x => x.del !== true)
      .map(x => {
        if ('u' in x && !okU(x.u)) {
          const { u, ...r } = x;
          return r;
        }
        return x;
      });
  for (const o of Object.values(b.logs)) if ('_u' in o && !okU(o._u)) delete o._u;
  // Tombstones: one per record (the newest), dropped after 180 days.
  const cut = Date.now() - TOMB_DAYS * 864e5,
    tm = new Map();
  for (const t of b.tombs) {
    if (t.del !== true || !okU(t.u) || t.u < cut || !TOMB_KINDS.includes(t.k) || !okId(t.id))
      continue;
    const c = isDay(t.d)
      ? { id: String(t.id), del: true, u: t.u, k: t.k, d: t.d }
      : { id: String(t.id), del: true, u: t.u, k: t.k };
    const key = t.k + ' ' + c.id,
      was = tm.get(key);
    if (!was || was.u < c.u) tm.set(key, c);
  }
  b.tombs = [...tm.values()];
  return b;
}
