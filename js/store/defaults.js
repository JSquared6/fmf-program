import { SCHEMA_VERSION } from '../config.js';

// Progress metrics (v1.9.0), in their default order. Default focus: Bodyweight and Sessions.
export const DASH_IDS = ['sessions', 'time', 'burn', 'bw', 'waist', 'prs', 'strength'];

export const DASH_FOCUS = ['bw', 'sessions'],
  DASH_FOCUS_MAX = 4;

export const DASH_RANGES = ['wk', '4w', '12w', 'cyc', 'yr', 'all'];

// v1.9.0: the Progress range, the Daily / Weekly / Monthly choice per chart, and the Exercise Guide filters.
export const EST_LIFTS = ['squat', 'bench', 'dead', 'hex', 'ohp'];

export const FEELS = { good: 'Good', worn: 'Worn out', sick: 'Sick' };

export const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION,
  done: {},
  logs: {},
  notes: {},
  libDone: {},
  extra: [],
  tests: [],
  combine: [],
  fuel: [],
  body: [],
  routines: [],
  runs: [],
  cardio: [],
  // fuel (v1.8.0): meals. No screen shows them since v1.30.0 (food moved to the FMF Calorie Counter), but they stay saved and
  // go into every backup, so the settings that went with them (maint, protein, remindFuel, remindFuelHour, fuelTotal) stay too.
  // One record per day { id, u, date, b, l, n, s: [cal, p, c, f] per meal slot, x: [{ id, name, v }] extras, t: day total }
  // cardio (v1.8.0): runs and rucks logged from Quick log { id, u, date, kind: 'run' | 'ruck', mi, sec, pack (lb, rucks) }
  tombs: [], // deleted records: { id, del: true, u, k: kind, d: date }, kept 180 days (v1.7.0)
  goals: { squat: '', dead: '', hex: '', bench: '' },
  profile: { preferred: '', first: '', middle: '', last: '', birthday: '', gender: '', height: '' }, // height in inches (v1.8.0)   // optional, all on this phone
  settings: {
    bracket: 'M',
    theme: 'system',
    maint: '',
    protein: 'book',
    autoRest: true,
    keepAwake: true,
    units: 'lb',
    welcomed: false,
    installDismissed: '',
    tipShown: false,
    lastBackup: '',
    sample: false,
    guideSeen: false,
    start: '',
    from: '',
    tips: true,
    tipsSeen: {},
    assessDismissed: false,
    remindFuel: true,
    remindFuelHour: 19,
    remindWeigh: true,
    remindWeighDays: 7,
    nudged: {},
    entriesAtBackup: 0,
    sound: true,
    lastSeenVersion: '',
    toursSeen: {},
    splashSeen: false,
    fuelTotal: false, // v1.8.0: meals logged as one day total (no screen since v1.30.0)
    dash: { focus: [...DASH_FOCUS], order: [...DASH_IDS] }, // v1.9.0: Progress focus metrics (starred, at most 4) and tile order
    ui: { range: '4w', grp: {}, mus: '', eq: '' }, // v1.9.0: where people were: Progress range, Daily/Weekly/Monthly per chart, Exercise Guide filters
    feel: {}, // v1.24.0: "How do you feel today?" per session { id: { v: 'good' | 'worn' | 'sick', d: day } }
    est: {},
  }, // v1.17.0: a weight the user can lift for 5 reps, per lift (lb). Suggests loads until there is a tested 1RM
  timer: null, // { end: ms timestamp, total: s, label }
  bt: null, // workout timer (clock.js)
  cbDraft: null, // Combine scores in progress
  clock: { start: null, acc: 0 }, // Combine clock, survives a refresh
});
