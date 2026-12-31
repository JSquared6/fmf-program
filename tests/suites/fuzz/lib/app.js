// Shared plumbing for the fuzz suite: a reusable app instance with a controllable clock, state invariants,
// and generators for adversarial values and mutated backups.
import fc from 'fast-check';
import { boot } from '../../harness.js';

export { fc };

/**
 * Boot the real app once per worker. Storage is localStorage only (synchronous) so every step can be checked
 * immediately; IndexedDB atomicity is covered by tests/4-atomic-and-preservation.test.js.
 * `w.__off` shifts the app's clock (Date.now) to simulate clock jumps and a sleeping background tab.
 */
export async function fuzzApp() {
  const app = await boot();
  const w = app.w;
  const realNow = w.Date.now.bind(w.Date);
  w.__off = 0;
  w.Date.now = () => realNow() + w.__off;
  // tips and the install sheet run on their own timers and save a 'seen' flag; they are tested in the browser suite, not here
  w.eval('DB.db = null; state.settings.welcomed = true; localStorage.setItem("fmf-notip", "1");');
  app.OP = w.eval('Object.prototype');
  app.AP = w.eval('Array.prototype');
  app.reset = () => {
    w.__off = 0;
    w.eval(`Rest.stop(true); if (state.bt) Clock.close(); clearInterval(Rest.tick); clearInterval(Clock.tick); Rest.tick = Clock.tick = null;
      closeSheet(); endTour(false); state = BLANK(); state.settings.welcomed = true; localStorage.clear(); localStorage.setItem('fmf-notip', '1'); trainTrack = null;
      Store.last.clear(); Store.size.clear(); lastSave.state = null;`);
    w.document.querySelector('#toast').textContent = '';
    w.history.replaceState(null, '', '#train');
    w.eval('render()');
  };
  // a test runs without a pause, so what the app still waits for (how much space is left) arrives after it: close after that
  const closeNow = app.close.bind(app);
  app.close = () => setTimeout(closeNow);
  app.nav = hash => {
    w.history.replaceState(null, '', hash);
    w.eval('render()');
  };
  /** What localStorage holds (v1.7.0 layout: meta plus month chunks), joined into one state, as JSON. null when nothing is saved. */
  app.lsState = () =>
    w.eval(
      `(() => { const g = k => JSON.parse(localStorage.getItem('fmf-' + k)); const m = g('meta'); return m ? JSON.stringify(joinState(m, (m.months || []).map(g).filter(Boolean))) : null; })()`,
    );
  return app;
}

/** Every non-finite number, undefined value, or foreign prototype anywhere in a state object. */
export function badValues(app, root, label = 'S') {
  const out = [];
  const walk = (v, p, depth) => {
    if (out.length > 20 || depth > 40) return;
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) out.push(`${p} = ${v}`);
      return;
    }
    if (v === undefined) {
      out.push(`${p} = undefined`);
      return;
    }
    if (!v || typeof v !== 'object') return;
    const pr = Object.getPrototypeOf(v);
    if (pr !== app.OP && pr !== app.AP && pr !== Object.prototype && pr !== Array.prototype)
      out.push(`${p}: foreign prototype`);
    if (Object.prototype.hasOwnProperty.call(v, '__proto__')) out.push(`${p}: own __proto__ key`);
    for (const k of Object.keys(v)) walk(v[k], `${p}.${k}`, depth + 1);
  };
  walk(root, label, 0);
  return out;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = s =>
  typeof s === 'string' && DAY.test(s) && new Date(s).toISOString().slice(0, 10) === s;
const finiteIn = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const numStrIn = (v, lo, hi) =>
  (typeof v === 'string' || typeof v === 'number') &&
  v !== '' &&
  Number.isFinite(+v) &&
  +v >= lo &&
  +v <= hi;
const setField = (v, lo, hi) => v === '' || v == null || numStrIn(v, lo, hi);

/** Schema rules every saved/imported state must satisfy (what the screens rely on). Returns a list of violations. */
export function schemaViolations(app, state) {
  const v = [];
  const TESTS = app.get('TESTS');
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!['lb', 'kg'].includes(state.settings.units)) v.push('settings.units');
  if (!['M', 'F'].includes(state.settings.bracket)) v.push('settings.bracket');
  if (!['system', 'dark', 'light'].includes(state.settings.theme)) v.push('settings.theme');
  if (state.settings.lastBackup !== '' && !isDay(state.settings.lastBackup))
    v.push(`settings.lastBackup=${JSON.stringify(state.settings.lastBackup)}`);
  if (state.settings.maint !== '' && !numStrIn(state.settings.maint, 0, 20000))
    v.push(`settings.maint=${JSON.stringify(state.settings.maint).slice(0, 40)}`);
  for (const g of ['squat', 'dead', 'hex', 'bench'])
    if (state.goals[g] !== '' && !numStrIn(state.goals[g], 0, 2000))
      v.push(`goals.${g}=${JSON.stringify(state.goals[g]).slice(0, 40)}`);
  for (const [k, d] of Object.entries(state.done))
    if (!isDay(d) && d !== true) v.push(`done.${k}=${JSON.stringify(d).slice(0, 30)}`);
  if ('food' in state) v.push('food is still there (v1.8.0 moved it into fuel)');
  const meal = (m, where) => {
    if (!Array.isArray(m) || m.length !== 4 || m.every(x => x == null))
      return v.push(`${where} not a meal`);
    m.forEach((x, i) => {
      if (x != null && !finiteIn(x, 0, i ? 2000 : 20000)) v.push(`${where}[${i}]=${x}`);
    });
  };
  const days = new Set();
  for (const f of state.fuel) {
    if (!isDay(f.date)) v.push('fuel.date');
    if (days.has(f.date)) v.push(`fuel: two records for ${f.date}`);
    days.add(f.date);
    for (const k of ['b', 'l', 'n', 's', 't']) if (k in f) meal(f[k], `fuel.${k}`);
    if ('x' in f) {
      if (!Array.isArray(f.x) || f.x.length > 100) v.push('fuel.x');
      else
        for (const e of f.x) {
          meal(e.v, 'fuel.x.v');
          if (typeof e.name !== 'string' || e.name.length > 30) v.push('fuel.x.name');
        }
    }
    for (const k of Object.keys(f))
      if (!['id', 'date', 'u', 'b', 'l', 'n', 's', 't', 'x'].includes(k)) v.push(`fuel.${k}`);
  }
  for (const c of state.cardio) {
    if (!isDay(c.date)) v.push('cardio.date');
    if (!['run', 'ruck'].includes(c.kind)) v.push('cardio.kind');
    if (!finiteIn(c.mi, 0.1, 100)) v.push(`cardio.mi=${c.mi}`);
    if (!finiteIn(c.sec, 60, 86400)) v.push(`cardio.sec=${c.sec}`);
    if (c.kind === 'ruck' && c.pack != null && !finiteIn(c.pack, 1, 200))
      v.push(`cardio.pack=${c.pack}`);
  }
  if (state.profile.height !== '' && !numStrIn(state.profile.height, 48, 96))
    v.push(`profile.height=${JSON.stringify(state.profile.height)}`);
  if (typeof state.settings.fuelTotal !== 'boolean') v.push('settings.fuelTotal');
  for (const b of state.body) {
    if (!isDay(b.date)) v.push('body.date');
    if (b.bw != null && !finiteIn(b.bw, 50, 700)) v.push(`body.bw=${b.bw}`);
    if (b.waist != null && !finiteIn(b.waist, 15, 80)) v.push(`body.waist=${b.waist}`);
  }
  const TLIM = { lb: [1, 2000], time: [1, 14400], in: [12, 180], reps: [0, 2000] };
  for (const t of state.tests) {
    if (!has(TESTS, t.type)) {
      v.push(`tests.type=${t.type}`);
      continue;
    }
    const lim = TLIM[TESTS[t.type].unit] || [0, 2000];
    if (!finiteIn(t.value, lim[0], lim[1]))
      v.push(`tests.${t.type}.value=${JSON.stringify(t.value)}`);
    if (!isDay(t.date)) v.push('tests.date');
  }
  for (const [sid, o] of Object.entries(state.logs)) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) {
      v.push(`logs.${sid} not an object`);
      continue;
    }
    if (o._date !== undefined && !isDay(o._date))
      v.push(`logs.${sid}._date=${JSON.stringify(o._date).slice(0, 30)}`);
    if (
      o._names !== undefined &&
      (typeof o._names !== 'object' ||
        o._names === null ||
        Array.isArray(o._names) ||
        Object.values(o._names).some(n => typeof n !== 'string'))
    )
      v.push(`logs.${sid}._names not {key: string}`);
    for (const [k, arr] of Object.entries(o))
      if (!k.startsWith('_') && Array.isArray(arr))
        arr.forEach((x, i) => {
          if (!x || typeof x !== 'object' || Array.isArray(x))
            return v.push(`logs.${sid}.${k}[${i}] not an object`);
          if (!setField(x.w, 0, 2000))
            v.push(`logs.${sid}.${k}[${i}].w=${JSON.stringify(x.w).slice(0, 30)}`);
          if (!setField(x.r, 0, 1000))
            v.push(`logs.${sid}.${k}[${i}].r=${JSON.stringify(x.r).slice(0, 30)}`);
          if (!setField(x.t, 0, 14400))
            v.push(`logs.${sid}.${k}[${i}].t=${JSON.stringify(x.t).slice(0, 30)}`);
        });
  }
  for (const e of state.extra) {
    if (typeof e.name !== 'string' || !e.name) v.push('extra.name');
    if (!isDay(e.date)) v.push('extra.date');
    for (const x of e.sets || []) {
      if (!x || typeof x !== 'object') {
        v.push('extra.set');
        continue;
      }
      if (!setField(x.w, 0, 2000)) v.push(`extra.w=${x.w}`);
      if (!setField(x.r, 0, 1000)) v.push(`extra.r=${x.r}`);
    }
  }
  for (const r of state.routines) {
    if (typeof r.name !== 'string') v.push('routine.name');
    if (!Array.isArray(r.items)) v.push('routine.items');
    else for (const i of r.items) if (!i || typeof i.name !== 'string') v.push('routine.item.name');
  }
  for (const c of state.combine) {
    if (!isDay(c.date)) v.push('combine.date');
    if (!['M', 'F'].includes(c.br)) v.push('combine.br');
    if (!c.fields || typeof c.fields !== 'object' || Array.isArray(c.fields))
      v.push('combine.fields');
  }
  for (const r of state.runs) if (!isDay(r.date)) v.push('runs.date');
  if (
    state.timer &&
    !(
      finiteIn(state.timer.end, 1, 8.64e15) &&
      finiteIn(state.timer.total, 0, 1e7) &&
      typeof state.timer.label === 'string'
    )
  )
    v.push(`timer=${JSON.stringify(state.timer).slice(0, 80)}`);
  if (state.bt) {
    const b = state.bt;
    if (!Array.isArray(b.segs) || !b.segs.length) v.push('bt.segs');
    else {
      if (!(Number.isInteger(b.i) && b.i >= 0 && b.i <= b.segs.length)) v.push(`bt.i=${b.i}`);
      if (b.segs.length > 10000) v.push(`bt.segs.length=${b.segs.length}`);
      if (
        b.segs.some(s => !s || (s.d != null && !finiteIn(s.d, 0, 1e6)) || typeof s.n !== 'string')
      )
        v.push('bt.segs content');
    }
    if (!finiteIn(b.segAcc, 0, 8.64e15)) v.push(`bt.segAcc=${b.segAcc}`);
    if (b.segStart != null && !finiteIn(b.segStart, 0, 8.64e15))
      v.push(`bt.segStart=${b.segStart}`);
    if (!Array.isArray(b.laps) || b.laps.some(x => x != null && !finiteIn(x, 0, 8.64e12)))
      v.push('bt.laps');
    if (typeof b.label !== 'string') v.push('bt.label');
  }
  if (
    !state.clock ||
    !(state.clock.start == null || finiteIn(state.clock.start, 0, 8.64e15)) ||
    !finiteIn(state.clock.acc, 0, 8.64e15)
  )
    v.push(`clock=${JSON.stringify(state.clock).slice(0, 60)}`);
  for (const [k, n] of Object.entries(state.notes))
    if (typeof n !== 'string') v.push(`notes.${k} not a string`);
  // v1.6.0: profile, first-run guide, tips and reminders
  const P = state.profile;
  if (!P || typeof P !== 'object' || Array.isArray(P)) v.push('profile not an object');
  else {
    for (const k of ['preferred', 'first', 'middle', 'last'])
      if (typeof P[k] !== 'string' || P[k].length > 40)
        v.push(`profile.${k}=${JSON.stringify(P[k]).slice(0, 40)}`);
    if (P.birthday !== '' && !isDay(P.birthday))
      v.push(`profile.birthday=${JSON.stringify(P.birthday).slice(0, 30)}`);
    if (!['', 'M', 'F'].includes(P.gender))
      v.push(`profile.gender=${JSON.stringify(P.gender).slice(0, 20)}`);
  }
  const st = state.settings;
  for (const k of [
    'guideSeen',
    'tips',
    'assessDismissed',
    'remindFuel',
    'remindWeigh',
    'sound',
    'tipShown',
  ])
    if (typeof st[k] !== 'boolean') v.push(`settings.${k}=${JSON.stringify(st[k]).slice(0, 30)}`);
  if (!['', 'entry', 'onramp', 'pick', 'free'].includes(st.start))
    v.push(`settings.start=${JSON.stringify(st.start).slice(0, 30)}`);
  if (!(Number.isInteger(st.remindFuelHour) && st.remindFuelHour >= 5 && st.remindFuelHour <= 23))
    v.push(`settings.remindFuelHour=${JSON.stringify(st.remindFuelHour)}`);
  if (![1, 3, 7, 14].includes(st.remindWeighDays))
    v.push(`settings.remindWeighDays=${JSON.stringify(st.remindWeighDays)}`);
  if (!(Number.isInteger(st.entriesAtBackup) && st.entriesAtBackup >= 0))
    v.push(`settings.entriesAtBackup=${JSON.stringify(st.entriesAtBackup)}`);
  // v1.7.0: What's new, tours, opening animation, last-changed times and tombstones
  if (typeof st.splashSeen !== 'boolean')
    v.push(`settings.splashSeen=${JSON.stringify(st.splashSeen)}`);
  if (st.lastSeenVersion !== '' && !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(st.lastSeenVersion))
    v.push(`settings.lastSeenVersion=${JSON.stringify(st.lastSeenVersion).slice(0, 30)}`);
  if (
    !st.toursSeen ||
    typeof st.toursSeen !== 'object' ||
    Array.isArray(st.toursSeen) ||
    Object.entries(st.toursSeen).some(
      ([x, val]) => !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(x) || val !== true,
    )
  )
    v.push('settings.toursSeen');
  for (const k of ['fuel', 'body', 'extra', 'runs', 'tests', 'combine', 'routines', 'cardio'])
    for (const x of state[k]) {
      if ('u' in x && !finiteIn(x.u, 1, 8.64e15)) v.push(`${k}.u=${JSON.stringify(x.u)}`);
      if (x.del) v.push(`${k} holds a deleted record`);
    }
  if (!Array.isArray(state.tombs)) v.push('tombs not a list');
  else
    for (const t of state.tombs)
      if (
        !t ||
        t.del !== true ||
        !finiteIn(t.u, 1, 8.64e15) ||
        typeof t.id !== 'string' ||
        typeof t.k !== 'string'
      )
        v.push(`tombs: ${JSON.stringify(t).slice(0, 60)}`);
  for (const k of ['tipsSeen', 'nudged']) {
    const o = st[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) {
      v.push(`settings.${k} not an object`);
      continue;
    }
    for (const [x, val] of Object.entries(o))
      if (!/^[a-z]{1,20}$/.test(x) || !(val === true || isDay(val)))
        v.push(`settings.${k}.${x.slice(0, 20)}=${JSON.stringify(val).slice(0, 20)}`);
  }
  return v;
}

/** Visible text of the current #view and any open sheet / bars: must never show broken values. */
const BROKEN = /\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]|\d\.?\d*e[+-]\d+/;
// Numeric fields: anything here that looks broken on screen is a real bug, never "what the user typed".
const NUMERIC_KEYS = new Set([
  'w',
  'r',
  't',
  'value',
  'cal',
  'p',
  'c',
  'f',
  'bw',
  'waist',
  'maint',
  'squat',
  'dead',
  'hex',
  'bench',
  'end',
  'total',
  'secs',
  'cap',
  'every',
  'work',
  'rest',
  'rounds',
  'sets',
  'reps',
  'between',
  'segAcc',
  'segStart',
  'startedAt',
  'acc',
  'start',
  'i',
  'k',
  'd',
  'ts',
  'at',
  '_saved',
  'schemaVersion',
  'date',
  '_date',
  'lastBackup',
]);
/** Free text the user saved (names, notes, labels, custom workout wording) that itself looks like a broken value. */
function typedLookalikes(state) {
  const out = new Set(),
    seen = new Set();
  const walk = (v, key, depth, free) => {
    if (depth > 8 || out.size > 200) return;
    if (typeof v === 'string') {
      if ((free ? key !== 'sets' : !NUMERIC_KEYS.has(key)) && BROKEN.test(v)) out.add(v);
      return;
    }
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    for (const k of Object.keys(v))
      walk(v[k], Array.isArray(v) ? key : k, depth + 1, free || (depth === 0 && k === 'routines'));
  };
  walk(state, '', 0, false); // custom workouts are typed wording ("8-10", "75% of 1RM"): all free text but the set count
  return [...out].sort((a, b) => b.length - a.length);
}
export function brokenText(app) {
  const d = app.w.document;
  // only what is on screen: a closed sheet or a hidden bar keeps its old text but nobody sees it
  const sh = d.querySelector('#sheet'),
    rb = d.querySelector('#restBar'),
    bb = d.querySelector('#btBar');
  let text = [
    d.querySelector('#view'),
    sh && sh.open ? sh : null,
    rb && !rb.hidden ? rb : null,
    bb && !bb.hidden ? bb : null,
    d.querySelector('#toast'),
  ]
    .filter(Boolean)
    .map(e => e.textContent)
    .join(' ');
  if (BROKEN.test(text)) for (const s of typedLookalikes(app.state)) text = text.split(s).join(' '); // shown exactly as typed: fine
  const m = text.match(BROKEN);
  return m
    ? `"${m[0]}" in: …${text.slice(Math.max(0, m.index - 60), m.index + 40).replace(/\s+/g, ' ')}…`
    : null;
}

// ---------- adversarial values ----------
export const advNumber = fc.oneof(
  fc.constantFrom(
    -1,
    0,
    -0,
    1,
    5,
    2000,
    2000.01,
    1000,
    1001,
    14400,
    14401,
    Number.MAX_SAFE_INTEGER,
    -Number.MAX_SAFE_INTEGER,
    Number.MAX_VALUE,
    Number.MIN_VALUE,
    1e21,
    -1e21,
  ),
  fc.double({ noNaN: false }),
  fc.integer(),
);
export const advString = fc.oneof(
  fc.constantFrom(
    '',
    ' ',
    '0',
    '-0',
    '-1',
    '1e3',
    '1e309',
    '-1e309',
    'Infinity',
    '-Infinity',
    'NaN',
    '0x10',
    '0b11',
    '1,000',
    '1_000',
    '٣',
    '５',
    '🏋️💪',
    '\u0000',
    '￿',
    '‮',
    '<img src=x onerror=alert(1)>',
    '"><script>alert(1)</script>',
    '${7*7}',
    '__proto__',
    'constructor',
    'prototype',
    'toString',
    'hasOwnProperty',
    '2026-02-31',
    '2999-01-01',
    '1970-01-01',
    '0000-00-00',
    'not-a-date',
    'M',
    'F',
    'X',
    'kg',
    'lb',
    'dark',
    '1:30',
    '99:99',
    '4:00:01',
    String(Number.MAX_SAFE_INTEGER),
  ),
  fc.string({ maxLength: 30 }),
  fc.string({ unit: 'grapheme', maxLength: 12 }),
  fc.string({ unit: 'binary', maxLength: 20 }),
  fc.double().map(String),
  fc.integer().map(String),
);
export const advValue = fc.oneof(
  { weight: 4, arbitrary: advString },
  { weight: 4, arbitrary: advNumber },
  { weight: 1, arbitrary: fc.constantFrom(null, true, false, [], {}, [1], { a: 1 }) },
  { weight: 1, arbitrary: fc.jsonValue({ maxDepth: 2 }) },
);

/** Paths (arrays of keys) to every value in a JSON object, so mutations can land anywhere. */
export function paths(o, p = [], out = []) {
  out.push(p);
  if (o && typeof o === 'object') for (const k of Object.keys(o)) paths(o[k], [...p, k], out);
  return out;
}
const ATTACK_KEYS = [
  '__proto__',
  'constructor',
  'prototype',
  '_names',
  '_date',
  'w',
  'r',
  't',
  'ok',
  'date',
  'id',
  'value',
  'type',
  'fields',
  'segs',
  'cfg',
  'end',
  'total',
  'name',
  'items',
  'br',
  'schemaVersion',
  'data',
];
export const mutationArb = fc.record({
  at: fc.nat(),
  op: fc.constantFrom('set', 'set', 'set', 'del', 'add', 'wrap', 'retype', 'proto', 'dup'),
  val: advValue,
  key: fc.oneof(fc.constantFrom(...ATTACK_KEYS), fc.string({ maxLength: 6 })),
});

/** Apply mutations to a deep copy of `base` (a wrapped backup) and return JSON text (may include own __proto__ keys). */
// Inserted values are copied: the generated value must never be edited by a later mutation (or by the next run).
const cp = v =>
  Array.isArray(v)
    ? v.map(cp)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, cp(b)]))
      : v;
export function mutate(base, muts) {
  const o = JSON.parse(JSON.stringify(base));
  const protoAt = [];
  for (const m of muts) {
    const all = paths(o).filter(p => p.length);
    if (!all.length) break;
    const p = all[m.at % all.length];
    const parent = p.slice(0, -1).reduce((x, k) => x[k], o),
      k = p[p.length - 1];
    if (!parent || typeof parent !== 'object') continue;
    switch (m.op) {
      case 'set':
        parent[k] = cp(m.val);
        break;
      case 'del':
        if (Array.isArray(parent)) parent.splice(+k, 1);
        else delete parent[k];
        break;
      case 'add':
        if (Array.isArray(parent)) parent.push(cp(m.val));
        else if (m.key !== '__proto__') parent[m.key] = cp(m.val);
        else protoAt.push(m.at);
        break;
      case 'wrap':
        parent[k] = [parent[k]];
        break;
      case 'retype': {
        const x = parent[k];
        parent[k] =
          typeof x === 'number'
            ? String(x)
            : typeof x === 'string'
              ? Number.isFinite(+x)
                ? +x
                : x.length
              : typeof x === 'boolean'
                ? String(x)
                : Array.isArray(x)
                  ? Object.assign({}, x)
                  : x && typeof x === 'object'
                    ? Object.values(x)
                    : x;
        break;
      }
      case 'dup':
        if (Array.isArray(parent)) parent.push(JSON.parse(JSON.stringify(parent[k] ?? null)));
        break;
      case 'proto':
        protoAt.push(m.at);
        break;
    }
  }
  let text = JSON.stringify(o);
  // JSON.parse turns "__proto__" into an OWN key, which is exactly what a hostile file would contain.
  for (const at of protoAt) {
    const idx = [...text.matchAll(/\{"/g)].map(x => x.index);
    if (!idx.length) break;
    const i = idx[at % idx.length];
    text =
      text.slice(0, i + 1) +
      (at % 2
        ? '"__proto__":{"polluted":true},'
        : '"constructor":{"prototype":{"polluted":true}},') +
      text.slice(i + 1);
  }
  return text;
}

/** A rich, realistic backup made by the app itself: sample data plus a running rest timer, a workout clock, the Combine clock and draft, a routine run, notes, goals and an extra lift. */
export function makeBase(app, units = 'lb') {
  app.reset();
  return app.get(`(() => {
    loadSample(); state.settings.units = ${JSON.stringify(units)}; state.settings.maint = '2800';
    state.fuel.push({ id: uid(), date: today(), b: [600, 40, 60, 20], x: [{ id: uid(), name: 'Shake', v: [160, 30, 6, 3] }] });
    state.goals = { squat: '300', hex: '405', bench: '225' };
    state.notes['entry-0-0'] = 'Felt strong';
    state.extra.push({ id: uid(), name: 'Front Squat', date: today(), sets: [{ w: '185', r: '5' }, { w: '195', r: '3' }] });
    Rest.start(90, 'Bench Press');
    Clock.start({ mode: 'int', work: 20, rest: 10, rounds: 8, label: 'Tabata' }, 'Tabata'); Clock.play(); closeSheet();
    state.clock = { start: Date.now() - 65000, acc: 12000 };
    state.cbDraft = { date: today(), r1: '3:10', r2: '3:20', dl: '18', carry: '2:40', pp: '15', gu: '14', pu: '12' };
    const run = currentRun('sr'); state.logs['u-' + run.id] = { _date: today(), _names: { 'i0': 'Bench Press' }, i0: [{ w: '135', r: '8', t: '', ok: true, at: Date.now() }] };
    state.settings.lastBackup = today();
    return { app: 'fmf-program', appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, exported: new Date().toISOString(), data: JSON.parse(JSON.stringify(state)) };
  })()`);
}

/** Iteration counts. The default is 10% of the original sizes (a release run of about 10 minutes, capped in memory by
 *  vitest.fuzz.config.js). FUZZ_SCALE=1 is the full deep run; FUZZ_SCALE=0.01 is a quick check while developing. */
export const scale = n => Math.max(1, Math.round(n * Number(process.env.FUZZ_SCALE || 0.1)));
