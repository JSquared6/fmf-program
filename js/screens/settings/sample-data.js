import { addDays, today } from '../../lib/dates.js';
import { toast } from '../../lib/feedback.js';
import { hydrate } from '../../storage/hydrate.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { BLANK } from '../../store/defaults.js';
import { setState, state } from '../../store/state.js';
import { go } from '../../ui/router.js';
/* The sample: made-up training data to look around with. Settings loads and removes it. */

/** The date this many days ago. */
const daysAgo = count => addDays(today(), -count);

const TESTED_DAYS_AGO = 30;

const SAMPLE_TESTS = {
  squat: 315,
  bench: 245,
  dead: 385,
  hex: 405,
  two: 870,
  pushups: 62,
  situps: 70,
  plank: 140,
  pullups: 14,
  broad: 94,
  snatch: 118,
};

/** A result for each test. */
const sampleTests = () =>
  Object.entries(SAMPLE_TESTS).map(([type, value], i) => ({
    id: `s${i}`,
    ts: i,
    type,
    date: daysAgo(TESTED_DAYS_AGO),
    value,
  }));

/** One Combine. */
const sampleCombine = bracket => {
  const date = daysAgo(TESTED_DAYS_AGO);
  const results = { r1: '3:20', r2: '3:35', dl: '22', carry: '2:20', pp: '18', gu: '21', pu: '14' };
  return { id: 'sc', date, br: bracket, fields: { date, ...results }, tot: 21 };
};

/** Two weigh-ins, a week apart. */
const sampleBody = () => [
  { id: 'sb1', date: daysAgo(14), bw: 186.4, waist: 34.3 },
  { id: 'sb2', date: daysAgo(7), bw: 185, waist: 34 },
];

/** A ruck and a run. */
const sampleRuns = () => [
  { id: 'sk2', date: daysAgo(6), kind: 'ruck', mi: 4, sec: 3300, pack: 45 },
  { id: 'sk1', date: daysAgo(3), kind: 'run', mi: 3.1, sec: 1590 },
];

const DONE_SESSIONS = [
  'entry-0-0',
  'entry-0-1',
  'entry-0-2',
  'entry-0-3',
  'entry-0-4',
  'c1-0-0',
  'c1-0-1',
  'c1-0-2',
];
const FIRST_SESSION_DAYS_AGO = 20;

/** The sessions checked off in the last days. */
const sampleDone = () =>
  Object.fromEntries(DONE_SESSIONS.map((sid, i) => [sid, daysAgo(FIRST_SESSION_DAYS_AGO - i)]));

/** Eight weeks of bench press: days ago, pounds and reps. */
const BENCH_WEEKS = [
  { days: 56, pounds: 205, reps: 5 },
  { days: 49, pounds: 210, reps: 5 },
  { days: 42, pounds: 215, reps: 5 },
  { days: 35, pounds: 215, reps: 6 },
  { days: 28, pounds: 225, reps: 5 },
  { days: 21, pounds: 230, reps: 5 },
  { days: 14, pounds: 235, reps: 4 },
  { days: 7, pounds: 235, reps: 5 },
];
const LAST_SET = { lighter: 10, moreReps: 2 };

/** One bench session: two equal sets, then a lighter one with more reps. */
function benchLog({ days, pounds, reps }) {
  /** One checked set. */
  const set = (weight, count) => ({ w: String(weight), r: String(count), ok: true });
  return {
    _date: daysAgo(days),
    _names: { B: 'Bench Press' },
    B: [
      set(pounds, reps),
      set(pounds, reps),
      set(pounds - LAST_SET.lighter, reps + LAST_SET.moreReps),
    ],
  };
}

/** A bench session for each week, so the chart has a line. */
const sampleLogs = () =>
  Object.fromEntries(BENCH_WEEKS.map((week, i) => [`sample-${i}`, benchLog(week)]));

const SAMPLE_WORKOUT = {
  id: 'sr',
  name: 'Upper Pump (sample)',
  notes: 'Upper Flow first.',
  items: [
    { name: 'Bench Press', sets: '4', reps: '8', rest: '90 s', load: '75% of 1RM' },
    { name: 'Strict Pull-Up', sets: '4', reps: '8', rest: '60 s', load: '' },
    { name: 'Hammer Curl', sets: '3', reps: '12', rest: '45 s', load: '' },
  ],
};

/** Data as if someone trained for some weeks. The user's own settings stay. */
function buildSample() {
  const sample = BLANK();
  return Object.assign(sample, {
    settings: { ...state.settings, welcomed: true, sample: true },
    tests: sampleTests(),
    combine: [sampleCombine(state.settings.bracket)],
    body: sampleBody(),
    cardio: sampleRuns(),
    profile: { ...sample.profile, height: '70' },
    goals: { squat: '335', dead: '405', bench: '260' },
    done: sampleDone(),
    logs: sampleLogs(),
    routines: [SAMPLE_WORKOUT],
  });
}

/** Saves, and goes to Train with a message. */
function showTrain(message) {
  save();
  setTrainTrack(null);
  toast(message);
  go('#train');
}

/** Puts the sample in place of the (empty) data. */
export function loadSample() {
  setState(hydrate(buildSample()));
  showTrain('Sample loaded. Remove it in Settings when you start for real.');
}

/** Removes everything but the settings, and starts with the welcome screen. */
export function clearSample() {
  const settings = { ...state.settings, sample: false, welcomed: false, maint: '' };
  setState(BLANK());
  Object.assign(state.settings, settings);
  showTrain('Sample removed');
}
