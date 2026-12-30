import { own } from '../lib/objects.js';
import { proneStart } from './book.js';
import { programFlows } from './day-flows.js';
import { REAR_DELT } from './flow-list.js';
import { state } from '../store/state.js';

export const TRACKS = [];

export const SESS = {}; // id -> session

export const MAIN = []; // ordered ids: entry + cycles

export function buildModel() {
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
export const dayVersions = d => {
  const out = [];
  for (; d; d = d.was) out.push(d);
  return out;
};

// The version of the day this session was logged with: the one that has the logged movements in their places. The newest wins a tie.
function loggedDay(id, d) {
  const o = own(state.logs, id) ? state.logs[id] : null;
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

export const blockExName = b =>
  b.title.replace(/\s*\((Strength Ladder|Clock Sets|Combine Sets)[^)]*\)$/, '');

export const trackOf = k => TRACKS.find(t => t.key === k);

export const isDone = id => !!state.done[id];

// Someone who joined partway through starts at the week they picked (settings.from, v1.19.0): the weeks before it are left out.
export const mainIds = () => {
  const i = MAIN.indexOf(state.settings.from);
  return i > 0 ? MAIN.slice(i) : MAIN;
};

function nextMain() {
  return mainIds().find(id => !isDone(id)) || null;
}

export function pickup() {
  const or = trackOf('onramp');
  const orDone = or.ids.filter(isDone).length,
    mainDone = MAIN.some(isDone);
  // On-Ramp was picked at the start, or is under way (v1.17.0: it no longer waits for the first finished day)
  const on =
    orDone ||
    state.settings.start === 'onramp' ||
    (state.settings.start !== 'entry' &&
      or.ids.some(id => own(state.logs, id)) &&
      !MAIN.some(id => own(state.logs, id)));
  if (on && !state.settings.from && orDone < or.ids.length && !mainDone)
    return or.ids.find(id => !isDone(id));
  return nextMain();
}

export function seqOf(id) {
  return SESS[id].track === 'onramp' ? trackOf('onramp').ids : MAIN;
}
