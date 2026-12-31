import { own } from '../lib/objects.js';
import { HOUR_MS } from '../lib/time.js';
import { save } from '../storage/save.js';
import { setsOf } from '../store/sets.js';
import { state } from '../store/state.js';

/**
 * Sets with a typed number but no ✓ that the user said not to count, so they aren't asked about twice. Only checked sets
 * count, so such numbers are asked about before a block or the workout ends. Typing in one again takes it off the list.
 */
export const leftOut = new Set();

/** The barbell lifts already asked for a weight: each is asked once, and a second tap checks the set without one. */
export const weightAsked = new Set();

const LONGEST_WARM_UP_MS = 6 * HOUR_MS; // Start tapped longer before the first set than this was another visit

/** When a workout started: its first checked set, or the tap on Start before it. 0 when it hasn't. */
export function sessStart(id) {
  const checkedAt = setsOf(id)
    .map(set => +set.at)
    .filter(at => at > 0);
  const firstSet = checkedAt.reduce((first, at) => Math.min(first, at), Infinity);
  const tapped = sessUi(id)?.at;
  if (!isFinite(firstSet)) return tapped || 0;
  const isSameVisit = tapped < firstSet && firstSet - tapped < LONGEST_WARM_UP_MS;
  return isSameVisit ? tapped : firstSet;
}

/**
 * The workout in progress, if it's this one: { id, at: when Start was tapped, bk: the block left open }. It's kept in
 * settings.ui.sess, so a reload or a trip to another tab comes back to it.
 */
export function sessUi(id) {
  const open = state.settings.ui.sess;
  return open && open.id === id ? open : null;
}

/** True once Start was tapped, or anything was logged. */
export const sessStarted = id => !!sessUi(id) || own(state.logs, id);

/** Remembers the workout in progress and the block it's at (none: all closed). */
export function sessMark(id, block) {
  let open = sessUi(id);
  if (!open) {
    open = own(state.logs, id) ? { id } : { id, at: Date.now() };
    state.settings.ui.sess = open;
  }
  if (block) open.bk = block;
  else delete open.bk;
  save();
}

/** True for a block the user may skip. */
export const isOptional = block => /^Optional\b/.test((block && block.title) || '');

/**
 * Lets go of test and Combine results: they stay in the history, and the session's box is empty again. A result belongs to
 * one time through the program, so this happens when a session is started over.
 * @param {(sessionId: string) => boolean} isReset
 */
export function letGo(isReset) {
  for (const result of [...state.tests, ...state.combine]) {
    if (!result.sid || !isReset(result.sid)) continue;
    delete result.sid;
    delete result.linked;
  }
}

/** Starts a session over: clears its block ticks and its clock. Checked sets and typed numbers stay in the log. */
export function clearProgress(id) {
  if (own(state.logs, id)) {
    const log = state.logs[id];
    delete log._bd;
    if (Object.keys(log).every(key => key.startsWith('_'))) delete state.logs[id];
  }
  for (const asked of [leftOut, weightAsked])
    for (const key of [...asked]) if (key.startsWith(id + '|')) asked.delete(key);
  letGo(sessionId => sessionId === id);
  delete state.settings.feel[id];
  if (sessUi(id)) delete state.settings.ui.sess;
}

/** Starts the whole program over. The history stays. */
export function clearAllDone() {
  const open = state.settings.ui.sess;
  const ids = new Set(Object.keys(state.done));
  if (open) ids.add(open.id);
  ids.forEach(clearProgress);
  leftOut.clear();
  weightAsked.clear();
  letGo(() => true);
  state.done = {};
  state.settings.feel = {};
  state.settings.from = '';
}

/**
 * What was logged the last time for an exercise, in a workout or by hand.
 * @param {string} name
 * @param {string} notSid leave out this session
 * @param {('w'|'r'|'t')[]} [fields] the numbers the exercise still logs: an old carry's time doesn't show beside its weight
 * @returns {{ date: string, sets: object[] }|null}
 */
export function lastTime(name, notSid, fields = ['w', 'r']) {
  let last = null;
  /** Keeps these sets if they are newer than what was found so far. */
  const consider = (date, sets) => {
    const tracked = sets
      .filter(set => set && fields.some(field => set[field]))
      .map(set => Object.fromEntries(fields.map(field => [field, set[field]])));
    if (tracked.length && (!last || date > last.date)) last = { date, sets: tracked };
  };
  for (const [sid, log] of Object.entries(state.logs)) {
    if (sid === notSid || !log._names) continue;
    for (const [key, logged] of Object.entries(log._names))
      if (logged === name) consider(log._date || '', log[key] || []);
  }
  for (const lift of state.extra)
    if (lift.name === name && Array.isArray(lift.sets)) consider(lift.date, lift.sets);
  return last;
}

/** Checked sets of a session, and their volume (weight × reps, in pounds). */
export function sessVolume(id) {
  const checked = setsOf(id).filter(set => set.ok);
  const volume = checked.reduce(
    (sum, set) => sum + Math.max(0, +set.w || 0) * Math.max(0, +set.r || 0),
    0,
  );
  return { vol: Math.round(volume), sets: checked.length };
}
