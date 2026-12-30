/* FMF Program · The program as tracks, weeks, and sessions, plus the user's test numbers. */
'use strict';

/* ======================= BOOK TEXT, FOR THE APP ======================= */
// data.js is built from the book, so a few lines name old tabs, or lost their end when "in Chapter 17" was cut.
// They're put right here, once, before anything reads them, so a rebuilt data.js stays right too.
const BOOK_TEXT = [
  [
    /\bEstimate (your|each) 1RM on the Results tab and record (?:it|them) on the Results tab/g,
    'Estimate $1 1RM and record it on the Progress tab',
  ],
  [/\bResults tab\b/g, 'Progress tab'],
  [/\brecord both on the Fuel tab\b/g, 'log both with the ＋ button'], // v1.30.0: the Fuel tab is gone
  [/\bon the Combine tab\b/g, 'on the Combine screen'],
  [/\bEach movement is\. /g, 'Tap a movement to see how to do it. '],
  [/ Standards and test days are\.(?=\s|$)/g, ''],
  // flow doses read like the workout lines: "Dose: 6 each side" is 6 reps each side
  [
    /^\*\*Dose:\*\* .*$/gm,
    l => l.replace(/\b(\d+)(?= each side| front to back| side to side|,|$)/g, '$1 reps'),
  ],
];
// "Prone start", not "ground start" (Jon, v1.9.2): the same sprint, from face down at the line.
const proneStart = s =>
  s.replace(/\bGround(?=[ -]Start)/g, 'Prone').replace(/\bground(?=[ -]start)/g, 'prone');
function fixBookText(o) {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') {
      let s = v;
      for (const [re, to] of BOOK_TEXT) s = s.replace(re, to);
      s = proneStart(s);
      if (s !== v) o[k] = s;
    } else if (v && typeof v === 'object') fixBookText(v);
  }
}
fixBookText(TY);
for (const k of Object.keys(TY.exmap))
  if (proneStart(k) !== k) {
    TY.exmap[proneStart(k)] = TY.exmap[k];
    delete TY.exmap[k];
  }
// Dumbbell versions the book teaches with the barbell or kettlebell movement (Hotel Moves): same technique, same page.
for (const [n, of] of [
  ['Dumbbell Thruster', 'Thruster'],
  ['Dumbbell Push Press', 'Push Press'],
  ['Dumbbell Swing', 'Kettlebell Swing'],
  ['Dumbbell Snatch', 'Kettlebell Snatch'],
]) {
  const i = TY.exercises.findIndex(e => e.title === of);
  if (i >= 0 && !Object.prototype.hasOwnProperty.call(TY.exmap, n)) TY.exmap[n] = i;
}
/* ======================= PROGRAM MODEL ======================= */
const SHORTDAY = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};
const TRACKS = [];
const SESS = {}; // id -> session
const MAIN = []; // ordered ids: entry + cycles
function buildModel() {
  programFlows(); // js/flows.js: which flow each day gets
  const add = (key, name, short, objective, weeks) => {
    const t = { key, name, short, objective, weeks: [], ids: [] };
    let n = 0;
    weeks.forEach((w, wi) => {
      const wk = {
        label: w.label,
        type: w.type,
        running: w.running,
        notes: w.notes || [],
        weekend: w.weekend || [],
        ids: [],
      };
      (w.days || []).forEach((d, di) => {
        const id = `${key}-${wi}-${di}`;
        n++;
        SESS[id] = { id, track: key, wi, di, n, day: d, week: wk };
        // A day the program changed (js/program.js, js/hypertrophy.js) keeps its old versions for a workout logged before the change.
        if (d.was) {
          SESS[id].was = d.was;
          Object.defineProperty(SESS[id], 'day', { enumerable: true, get: () => loggedDay(id, d) });
        }
        wk.ids.push(id);
        t.ids.push(id);
      });
      t.weeks.push(wk);
    });
    TRACKS.push(t);
    if (key !== 'onramp') MAIN.push(...t.ids);
  };
  add(
    'onramp',
    'On-Ramp',
    'Optional',
    TY.onramp.intro
      ? TY.onramp.intro.split('\n')[0]
      : 'An optional 8-week build before the Entry Week.',
    TY.onramp.weeks.map(w => ({ ...w, label: w.label })),
  );
  add(
    'entry',
    'Entry Week',
    'Start here',
    'Test everything and learn the flows. Your numbers set every load that follows.',
    [{ ...TY.entry, label: 'Entry Week' }],
  );
  TY.cycles.forEach(c => add('c' + c.number, c.name, 'Cycle ' + c.number, c.objective, c.weeks));
}
// The movement each logging key of a day belongs to: { 'D': 'Back Squat', 'E:0': … }.
const _dayKeys = new WeakMap();
function dayKeys(d) {
  if (_dayKeys.has(d)) return _dayKeys.get(d);
  const m = new Map();
  for (const b of d.blocks) {
    const id = b.id || '';
    if (b.type === 'exercise') m.set(id, blockExName(b));
    (b.exercises || []).forEach((x, k) => m.set(`${id}:${k}`, x.name));
  }
  _dayKeys.set(d, m);
  return m;
}
// Every version of a day, newest first: the day, the one it replaced (was), and the one before that.
const dayVersions = d => {
  const out = [];
  for (; d; d = d.was) out.push(d);
  return out;
};
// The version of the day this session was logged with: the one that has the logged movements in their places. The newest wins a tie.
function loggedDay(id, d) {
  const o = own(S.logs, id) ? S.logs[id] : null;
  if (!o || !o._names) return d;
  const keys = Object.keys(o).filter(
    k =>
      !k.startsWith('_') &&
      Array.isArray(o[k]) &&
      own(o._names, k) &&
      o[k].some(x => x && (x.ok || x.w || x.r || x.t)),
  );
  if (!keys.length) return d;
  let best = d,
    most = -1;
  for (const v of dayVersions(d)) {
    const m = dayKeys(v),
      n = keys.filter(k => {
        const x = proneStart(o._names[k]),
          y = m.get(k) && proneStart(m.get(k));
        return x === y || (v !== d && x === 'Face Pull' && y === REAR_DELT);
      }).length;
    if (n > most) {
      best = v;
      most = n;
    }
  }
  return best;
}
const trackOf = k => TRACKS.find(t => t.key === k);
const isDone = id => !!S.done[id];
// Someone who joined partway through starts at the week they picked (settings.from, v1.19.0): the weeks before it are left out.
const mainIds = () => {
  const i = MAIN.indexOf(S.settings.from);
  return i > 0 ? MAIN.slice(i) : MAIN;
};
function nextMain() {
  return mainIds().find(id => !isDone(id)) || null;
}
function pickup() {
  const or = trackOf('onramp');
  const orDone = or.ids.filter(isDone).length,
    mainDone = MAIN.some(isDone);
  // On-Ramp was picked at the start, or is under way (v1.17.0: it no longer waits for the first finished day)
  const on =
    orDone ||
    S.settings.start === 'onramp' ||
    (S.settings.start !== 'entry' &&
      or.ids.some(id => own(S.logs, id)) &&
      !MAIN.some(id => own(S.logs, id)));
  if (on && !S.settings.from && orDone < or.ids.length && !mainDone)
    return or.ids.find(id => !isDone(id));
  return nextMain();
}
function seqOf(id) {
  return SESS[id].track === 'onramp' ? trackOf('onramp').ids : MAIN;
}
/* ======================= USER NUMBERS ======================= */
// Target Standards (v1.8.0): three tiers per test, Ready / Proven / Force Multiplier, as in the book's Chapter 6.
// tiers holds the line for each tier by gender. Lifts are a multiple of bodyweight (bwx), the broad jump a multiple of height (htx).
// Times are seconds; lower is better where lower: true. txt keeps the book's wording for each tier.
const TIER_NAMES = ['Ready', 'Proven', 'Force Multiplier'];
const TESTS = {
  squat: {
    label: 'Back Squat 1RM',
    unit: 'lb',
    kind: 'lift',
    bwx: true,
    tiers: { M: [1.25, 1.75, 2.0], F: [0.85, 1.15, 1.35] },
  },
  bench: {
    label: 'Bench Press 1RM',
    unit: 'lb',
    kind: 'lift',
    bwx: true,
    tiers: { M: [1.0, 1.35, 1.6], F: [0.6, 0.75, 0.9] },
  },
  dead: { label: 'Deadlift 1RM', unit: 'lb', kind: 'lift' }, // conventional (v1.16.0). The book has no tiers for it yet
  hex: {
    label: 'Hex Bar Deadlift 1RM',
    unit: 'lb',
    kind: 'lift',
    bwx: true,
    tiers: { M: [1.5, 2.25, 2.5], F: [1.05, 1.6, 1.8] },
  },
  ohp: { label: 'Overhead Press 1RM', unit: 'lb', kind: 'lift' },
  two: {
    label: '2-Mile Run',
    unit: 'time',
    lower: true,
    tiers: { M: [1185, 805, 725], F: [1523, 930, 840] },
  },
  pushups: {
    label: '2-Min Push-Ups',
    unit: 'reps',
    tiers: { M: [40, 80, 120], F: [40, 80, 120] },
    txt: ['40–50', '80–100', '120'],
  },
  situps: {
    label: '2-Min Sit-Ups',
    unit: 'reps',
    tiers: { M: [50, 80, 120], F: [50, 80, 120] },
    txt: ['50', '80–100', '120'],
  },
  plank: {
    label: 'Plank (Max Hold)',
    unit: 'time',
    tiers: { M: [90, 150, 220], F: [90, 150, 220] },
  },
  pullups: {
    label: 'Strict Pull-Ups',
    unit: 'reps',
    tiers: { M: [6, 15, 24], F: [6, 15, 24] },
    txt: ['6–10', '15–20', '24'],
  },
  run400: {
    label: '400m Run',
    unit: 'time',
    lower: true,
    tiers: { M: [72, 61, 55], F: [80, 68, 61] },
  },
  broad: {
    label: 'Broad Jump',
    unit: 'in',
    htx: true,
    tiers: { M: [1.25, 1.4, 1.5], F: [1.05, 1.2, 1.3] },
  },
  snatch: {
    label: '10-Min Snatch Test',
    unit: 'reps',
    tiers: { M: [100, 125, 150], F: [100, 125, 150] },
  },
  ruck: {
    label: '4-Mile Ruck Test',
    unit: 'time',
    lower: true,
    tiers: { M: [3600, 3120, 2640], F: [3600, 3120, 2640] },
    under: true,
    txt: ['60:00', '52:00', 'under 44:00'],
  },
};
// The user's height in inches, or null. Height (v1.8.0) is asked once and kept in the profile.
const heightIn = () => {
  const h = +S.profile.height;
  return h && inRange(h, 'height') ? h : null;
};
// Broad jump target for a height: the multiple × height, rounded UP to the next half inch (Jon, 2026-12-06).
const jumpTarget = (mult, h) => Math.ceil(mult * h * 2 - 1e-9) / 2;
// The three tier lines for a test, in the test's own unit (lb, seconds, inches, reps), or null when a lift needs
// a bodyweight or the jump needs a height that isn't logged yet.
function tierLines(type, br) {
  const t = TESTS[type];
  if (!t || !t.tiers) return null;
  const m = t.tiers[br === 'F' ? 'F' : 'M'];
  if (t.bwx) {
    const b = bw();
    return b ? m.map(x => r5(b * x)) : null;
  }
  if (t.htx) {
    const h = heightIn();
    return h ? m.map(x => jumpTarget(x, h)) : null;
  }
  return m;
}
// The highest tier a result reaches (0, 1 or 2), or -1 below Ready, or null when there's nothing to compare.
function tierOf(type, value, br) {
  const t = TESTS[type],
    L = tierLines(type, br);
  if (!L || value == null || !isFinite(+value)) return null;
  let got = -1;
  const v = +value;
  L.forEach((x, i) => {
    if (t.lower ? (t.under && i === 2 ? v < x : v <= x) : v >= x) got = i;
  });
  return got;
}
// One line for a tile: the tier reached and the next one to chase, in the book's words.
function tierText(type, br, value) {
  const t = TESTS[type],
    L = tierLines(type, br);
  if (!t || !t.tiers) return '';
  const m = t.tiers[br === 'F' ? 'F' : 'M'];
  if (!L)
    return t.bwx
      ? `Proven ${m[1]}× bodyweight · log a weigh-in`
      : t.htx
        ? `Proven ${m[1]}× height · add your height`
        : '';
  const show = i =>
    t.txt
      ? t.txt[i]
      : t.unit === 'time'
        ? mmss(L[i])
        : t.unit === 'in'
          ? fmtVal(type, L[i])
          : t.unit === 'lb'
            ? fmtLoad(L[i])
            : String(L[i]);
  const got = value == null ? null : tierOf(type, value, br);
  if (got == null) return `Ready ${show(0)} · Proven ${show(1)}`;
  if (got === 2) return `${TIER_NAMES[2]} ✓`;
  if (got < 0) return `Next: Ready ${show(0)}`;
  return `${TIER_NAMES[got]} ✓ · next ${TIER_NAMES[got + 1]} ${show(got + 1)}`;
}
/* Waist-to-height ratio (v1.8.0): waist ÷ height, cut (not rounded) to 2 decimals, as the Air Force reads it.
   Bands follow the Air Force PFRA scoring chart: 0.49 or under earns full points, 0.55 is the high-risk line. No points are shown. */
function whtr(waist, h) {
  if (!(+waist > 0) || !(+h > 0)) return null;
  const r = Math.floor((+waist / +h) * 100 + 1e-9) / 100;
  return isFinite(r) && r > 0 && r < 2 ? r : null;
}
function whtrBand(r) {
  if (r == null) return '';
  return r < 0.5
    ? 'Under 0.50 · top score'
    : r < 0.55
      ? '0.50 to 0.54'
      : '0.55 or more · Air Force high-risk line';
}
const fmtRatio = r => (r == null ? '—' : r.toFixed(2));
const latest = type =>
  S.tests
    .filter(t => t.type === type)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.ts - a.ts)[0];
const bw = () => {
  const b = [...S.body].filter(x => x.bw).sort((a, b) => b.date.localeCompare(a.date))[0];
  return b ? +b.bw : null;
};
const lastCombine = () =>
  [...S.combine].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
function fmtVal(type, v) {
  const t = TESTS[type];
  if (v == null || v === '') return '—';
  if (t.unit === 'time') return mmss(v);
  if (t.unit === 'in' && isKg()) return `${Math.round(v * 2.54)} cm`;
  if (t.unit === 'in') {
    const ft = Math.floor(v / 12),
      inch = Math.round((v - ft * 12) * 2) / 2;
    return inch === 12 ? `${ft + 1} ft 0 in` : `${ft} ft ${inch} in`;
  }
  if (t.unit === 'lb') return fmtW(v);
  return `${v}`;
}
function oneRM(lift) {
  const t = latest(lift);
  return t ? +t.value : null;
}
// v1.17.0: what loads are worked out from. A tested 1RM, or until there is one, an estimate from a weight they can lift for 5 reps.
const estMax = lift => (own(S.settings.est, lift) ? S.settings.est[lift] * (1 + 5 / 30) : null);
const maxFor = lift => oneRM(lift) || estMax(lift);
// On-Ramp's bodyweight test (Weeks 1, 4 and 8): the last result for a movement, up to and including session sid.
const ONRAMP_TESTS = ['onramp-0-0', 'onramp-3-0', 'onramp-7-0'],
  ONRAMP_TEST_KEYS = ['In-Place Lunge', 'Hand-Release Push-Up', 'Sit-Up', 'Strict Pull-Up'];
function onrampTest(name, sid, before) {
  const k = ONRAMP_TEST_KEYS.indexOf(name),
    ids = trackOf('onramp').ids,
    at = ids.indexOf(sid);
  if (k < 0) return null;
  for (const id of [...ONRAMP_TESTS].reverse()) {
    const i = ids.indexOf(id);
    if (at >= 0 && (before ? i >= at : i > at)) continue;
    const x = own(S.logs, id) && Array.isArray(S.logs[id][`C:${k}`]) && S.logs[id][`C:${k}`][0];
    if (x && x.r !== '' && x.r != null && +x.r >= 0)
      return { v: +x.r, date: S.logs[id]._date || '' };
  }
  return null;
}
function pullMax() {
  const c = lastCombine();
  const a = c && c.fields && c.fields.pu !== '' ? +c.fields.pu : null;
  const t = latest('pullups');
  const b = t ? +t.value : null;
  if (a == null) return b;
  if (b == null) return a;
  return (c.date || '') >= (t.date || '') ? a : b;
}
function paces() {
  const t = latest('two');
  if (!t) return null;
  const cur = t.value / 2;
  return { cur, mile: cur - 15, m800: cur - 25, thrLo: cur + 15, thrHi: cur + 30 };
}
function combinePace() {
  const c = lastCombine();
  if (!c) return null;
  const a = parseTime(c.fields.r1),
    b = parseTime(c.fields.r2);
  if (!a || !b || isNaN(a) || isNaN(b)) return null;
  return (a + b) / 2;
}
function ruckPace() {
  const t = latest('ruck');
  if (!t) return null;
  return Math.max(660, t.value / 4 - 30);
}
