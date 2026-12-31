import { own } from '../lib/objects.js';
import { isFilledSet, setLists } from '../store/sets.js';
import { state } from '../store/state.js';
import { proneStart } from './book.js';
import { REAR_DELT } from './flows/flow-list.js';

/**
 * A part of the program the user can follow: On-Ramp, the Entry Week, or a cycle.
 * @typedef {{ key: string, name: string, short: string, objective: string, weeks: Week[], ids: string[] }} Track
 */
/**
 * @typedef {{ label: string, type: string, running: string, notes: string[], weekend: string[], ids: string[] }} Week
 */
/**
 * One training day. Its id is "track-week-day", counted from 0: "c1-0-2" is the third day of Cycle 1's first week.
 * @typedef {{ id: string, track: string, wi: number, di: number, n: number, day: object, week: Week, was?: object }} Session
 */

/** Every track, in order. @type {Track[]} */
export const TRACKS = [];

/** Every session by id. @type {Record<string, Session>} */
export const SESS = {};

/** The ids of the program itself, in order: the Entry Week and the cycles, without On-Ramp. @type {string[]} */
export const MAIN = [];

/** Adds one training day to SESS and to its track and week. */
function addSession(track, week, weekIndex, day, dayIndex) {
  const id = `${track.key}-${weekIndex}-${dayIndex}`;
  const number = track.ids.length + 1;
  const session = { id, track: track.key, wi: weekIndex, di: dayIndex, n: number, day, week };
  if (day.was) {
    // a day the program changed since keeps its old versions, for a workout logged before the change
    session.was = day.was;
    Object.defineProperty(session, 'day', {
      enumerable: true,

      /** Read when it is asked for, because it depends on what was logged. */
      get: () => loggedDay(id, day),
    });
  }
  SESS[id] = session;
  week.ids.push(id);
  track.ids.push(id);
}

/** Adds one track with its weeks from the book. */
function addTrack({ key, name, short, objective, weeks }) {
  const track = { key, name, short, objective, weeks: [], ids: [] };
  weeks.forEach((bookWeek, weekIndex) => {
    const { label, type, running, notes = [], weekend = [], days = [] } = bookWeek;
    const week = { label, type, running, notes, weekend, ids: [] };
    days.forEach((day, dayIndex) => addSession(track, week, weekIndex, day, dayIndex));
    track.weeks.push(week);
  });
  TRACKS.push(track);
  if (key !== 'onramp') MAIN.push(...track.ids);
}

/** Fills TRACKS, SESS and MAIN from the book's data. Runs once at start, last of prepareProgram(). */
export function buildModel() {
  addTrack({
    key: 'onramp',
    name: 'On-Ramp',
    short: 'Optional',
    objective: TY.onramp.intro
      ? TY.onramp.intro.split('\n')[0]
      : 'An optional 8-week build before the Entry Week.',
    weeks: TY.onramp.weeks,
  });
  addTrack({
    key: 'entry',
    name: 'Entry Week',
    short: 'Start here',
    objective: 'Test everything and learn the flows. Your numbers set every load that follows.',
    weeks: [{ ...TY.entry, label: 'Entry Week' }],
  });
  for (const cycle of TY.cycles)
    addTrack({
      key: 'c' + cycle.number,
      name: cycle.name,
      short: 'Cycle ' + cycle.number,
      objective: cycle.objective,
      weeks: cycle.weeks,
    });
}

const exercisesByDay = new WeakMap();

/** The exercise each logging key of a day belongs to: "D" → "Back Squat", "E:0" → … */
function dayKeys(day) {
  if (exercisesByDay.has(day)) return exercisesByDay.get(day);
  const names = new Map();
  for (const block of day.blocks) {
    const letter = block.id || '';
    if (block.type === 'exercise') names.set(letter, blockExName(block));
    (block.exercises || []).forEach((exercise, k) => names.set(`${letter}:${k}`, exercise.name));
  }
  exercisesByDay.set(day, names);
  return names;
}

/** Every version of a day, newest first: the day, the one it replaced (`was`), and the one before that. */
export function dayVersions(day) {
  const versions = [];
  for (let version = day; version; version = version.was) versions.push(version);
  return versions;
}

/** The keys of a session's log that hold at least one set and a known exercise. */
const loggedKeys = log =>
  setLists(log)
    .filter(([key, sets]) => own(log._names, key) && sets.some(isFilledSet))
    .map(([key]) => key);

/** The version of a day this session was logged with: the one with the logged exercises in their places. The newest wins a tie. */
function loggedDay(id, day) {
  const log = own(state.logs, id) ? state.logs[id] : null;
  const keys = log && log._names ? loggedKeys(log) : [];
  if (!keys.length) return day;
  /** How many of the logged names this version of the day has in the same place. */
  const matches = version => {
    const names = dayKeys(version);
    return keys.filter(key => {
      const logged = proneStart(log._names[key]);
      const planned = names.get(key) && proneStart(names.get(key));
      // the rear delt fly took the place of the face pull everywhere, also in old versions of a day
      const wasReplaced = version !== day && logged === 'Face Pull' && planned === REAR_DELT;
      return logged === planned || wasReplaced;
    }).length;
  };
  let best = day;
  let most = -1;
  for (const version of dayVersions(day)) {
    const count = matches(version);
    if (count > most) {
      best = version;
      most = count;
    }
  }
  return best;
}

/** The exercise of a one-exercise block: its title without "(Strength Ladder …)", "(Clock Sets …)" or "(Combine Sets …)". */
export const blockExName = block =>
  block.title.replace(/\s*\((Strength Ladder|Clock Sets|Combine Sets)[^)]*\)$/, '');

/** A track by its key: "onramp", "entry", "c1" to "c7". */
export const trackOf = key => TRACKS.find(track => track.key === key);

/** True once a session was finished. */
export const isDone = id => !!state.done[id];

/** The program's sessions from where the user joined (settings.from), or all of them. */
export function mainIds() {
  const start = MAIN.indexOf(state.settings.from);
  return start > 0 ? MAIN.slice(start) : MAIN;
}

/** True when anything is logged for the session. */
const hasLog = id => own(state.logs, id);

/** True while the user is in On-Ramp: they picked it at the start, or it's under way. */
function isInOnRamp(onRamp) {
  if (state.settings.from || MAIN.some(isDone) || onRamp.ids.every(isDone)) return false;
  if (onRamp.ids.some(isDone) || state.settings.start === 'onramp') return true;
  return state.settings.start !== 'entry' && onRamp.ids.some(hasLog) && !MAIN.some(hasLog);
}

/** The id of the next session to do, or null when the program is finished. */
export function pickup() {
  const onRamp = trackOf('onramp');
  const ids = isInOnRamp(onRamp) ? onRamp.ids : mainIds();
  return ids.find(id => !isDone(id)) || null;
}

/** The list a session belongs to, for "previous" and "next": On-Ramp's, or the program's. */
export const seqOf = id => (SESS[id].track === 'onramp' ? trackOf('onramp').ids : MAIN);
