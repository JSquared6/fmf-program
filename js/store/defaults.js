import { SCHEMA_VERSION } from '../config.js';

/** The numbers Progress can show, in their usual order. */
export const DASH_IDS = ['sessions', 'time', 'burn', 'bw', 'waist', 'prs', 'strength'];
/** The ones shown large at first. */
export const DASH_FOCUS = ['bw', 'sessions'];
/** How many can be shown large. */
export const DASH_FOCUS_MAX = 4;
/** The time ranges on Progress: this week, 4 weeks, 12 weeks, this cycle, a year, everything. */
export const DASH_RANGES = ['wk', '4w', '12w', 'cyc', 'yr', 'all'];

/** The lifts that can have a 5-rep weight (settings.est). */
export const EST_LIFTS = ['squat', 'bench', 'dead', 'hex', 'ohp'];

/** The answers to "How do you feel today?". */
export const FEELS = { good: 'Good', worn: 'Worn out', sick: 'Sick' };

/** A profile with nothing filled in. */
const NEW_PROFILE = () => ({
  preferred: '',
  first: '',
  middle: '',
  last: '',
  birthday: '',
  gender: '',
  height: '', // inches
});

/** The settings of a new user. js/storage/clean-settings.js says which values each setting may have. */
const NEW_SETTINGS = () => ({
  bracket: 'M', // which standards and Combine loads apply: 'M' or 'F'
  theme: 'system',
  maint: '', // meals (see `fuel`)
  protein: 'book', // meals
  autoRest: true, // start the rest timer when a set is checked
  keepAwake: true, // keep the screen on during a workout
  units: 'lb',
  welcomed: false,
  installDismissed: '', // the day "Add to Home Screen" was put away
  tipShown: false,
  lastBackup: '',
  sample: false, // the sample data is loaded
  guideSeen: false,
  start: '', // the choice on the welcome screen: 'entry', 'onramp', 'pick' or 'free'
  from: '', // the session someone who joined partway through started at
  tips: true,
  tipsSeen: {},
  assessDismissed: false,
  remindFuel: true, // meals
  remindFuelHour: 19, // meals
  remindWeigh: true,
  remindWeighDays: 7,
  nudged: {}, // the day each reminder was last put away
  entriesAtBackup: 0,
  sound: true,
  lastSeenVersion: '', // for "What's new"
  toursSeen: {},
  splashSeen: false,
  fuelTotal: false, // meals
  dash: { focus: [...DASH_FOCUS], order: [...DASH_IDS] }, // Progress: which numbers are large, and the order
  ui: { range: '4w', grp: {}, mus: '', eq: '' }, // where people were: see cleanUi() in js/storage/clean-parts.js
  feel: {}, // "How do you feel today?" per session: { id: { v: 'good' | 'worn' | 'sick', d: day } }
  est: {}, // a weight the user can lift for 5 reps, per lift, in pounds: suggests loads until there is a tested 1RM
});

/** A new, empty state. To save something new, add it here and check it in js/storage/clean-settings.js or clean-records.js. */
export const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION,
  done: {}, // finished sessions: { session id: day }
  logs: {}, // logged sets: { session id: SessionLog }, see js/store/state.js
  notes: {}, // { session id: text }
  libDone: {}, // Workout Library check marks: { workout id: [days] }
  extra: [], // lifts logged outside a workout: { id, u, date, name, sets }
  tests: [], // test results: { id, u, ts, type, date, value, note, sid }
  combine: [], // Combine results: { id, u, date, br: bracket, fields, tot: total points }
  fuel: [], // meals: no screen since v1.30.0, but they stay saved and in every backup (see js/storage/clean-fuel.js)
  body: [], // check-ins: { id, u, date, bw: pounds, waist: inches }
  routines: [], // the user's own workouts: { id, u, name, notes, items }
  runs: [], // times one of those was done: { id, u, rid: workout id, date, ts, done, notes }
  cardio: [], // runs and rucks from the Log button: { id, u, date, kind: 'run' | 'ruck', mi, sec, pack: pounds }
  tombs: [], // deleted records: { id, del: true, u, k: kind, d: day }, see js/storage/stamps.js
  goals: { squat: '', dead: '', hex: '', bench: '' }, // Strength Ladder goals, in pounds
  profile: NEW_PROFILE(),
  settings: NEW_SETTINGS(),
  timer: null, // the rest timer: { end: when it ends (ms), total: seconds, label }
  bt: null, // the workout timer, see js/timers/clock.js
  cbDraft: null, // Combine scores being typed
  clock: { start: null, acc: 0 }, // the Combine clock: started at, and the time before that (ms)
});
