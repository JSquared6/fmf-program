import { isDay } from '../lib/dates.js';
import { isObj, own } from '../lib/objects.js';
import { SESS } from '../program/sessions.js';
import { DASH_FOCUS, DASH_FOCUS_MAX, DASH_IDS, DASH_RANGES, FEELS } from '../store/defaults.js';
import { inRange } from '../store/units.js';
import { isIdText, isMoment, keepEntries, oneOf } from './checks.js';

// Weights keep 2 decimals; reps and seconds are whole numbers (so nothing like "3e-323 reps" can ever show).
const SET_NORM = {
  /** Pounds, with two decimals. */
  weight: number => +number.toFixed(2) || 0,
  /** Whole reps. */
  reps: number => Math.round(number) || 0,
  /** Whole seconds. */
  time: number => Math.round(number) || 0,
};

const SET_FIELDS = { w: 'weight', r: 'reps', t: 'time' };

/** One number of a logged set: kept only inside the limits for typing it in, as the type (text or number) it had. */
function cleanSetNumber(value, kind) {
  if (value === '' || value == null) return value;
  if (!isFinite(+value) || !inRange(+value, kind)) return '';
  const number = SET_NORM[kind](+value);
  return typeof value === 'number' ? number : String(number);
}

/** One logged set from a saved copy, with only sane numbers in it. A gap in the list becomes an empty set. */
export function cleanSet(set) {
  if (!isObj(set)) return {};
  const clean = { ...set };
  for (const [field, kind] of Object.entries(SET_FIELDS))
    if (field in clean) clean[field] = cleanSetNumber(clean[field], kind);
  if ('id' in clean && !isIdText(clean.id)) delete clean.id;
  return clean;
}

/** The known metric ids in a saved list, each once; null when it isn't a list. */
const knownMetrics = list =>
  Array.isArray(list)
    ? [...new Set(list.filter(id => typeof id === 'string' && DASH_IDS.includes(id)))]
    : null;

/** Which numbers Progress shows large (focus) and in which order. Unknown ones are dropped; missing ones go at the end. */
export function cleanDash(saved) {
  const dash = isObj(saved) ? saved : {};
  const focus = knownMetrics(dash.focus);
  const order = knownMetrics(dash.order) || [];
  return {
    focus: focus ? focus.slice(0, DASH_FOCUS_MAX) : [...DASH_FOCUS],
    order: [...order, ...DASH_IDS.filter(id => !order.includes(id))],
  };
}

const SESSION_ID = /^[A-Za-z0-9-]{1,40}$/;
const BLOCK_LETTER = /^[A-Z]{1,2}$/;
const LONGEST_RECORD_NAME = 80;
const MOST_RECORDS_SHOWN = 60;

/**
 * The workout in progress: { id, at: when Start was tapped, bk: the block left open, rec: the lifts and tests whose record
 * banner was already shown }.
 */
function cleanOpenWorkout(saved) {
  if (!isObj(saved) || typeof saved.id !== 'string' || !SESSION_ID.test(saved.id)) return null;
  const workout = { id: saved.id };
  if (isMoment(saved.at)) workout.at = saved.at;
  if (typeof saved.bk === 'string' && BLOCK_LETTER.test(saved.bk)) workout.bk = saved.bk;
  if (Array.isArray(saved.rec))
    workout.rec = saved.rec
      .filter(name => typeof name === 'string' && name.length <= LONGEST_RECORD_NAME)
      .slice(0, MOST_RECORDS_SHOWN);
  return workout;
}

/** An Exercise Guide filter: a short word or two. */
const filterWord = value =>
  typeof value === 'string' && /^[A-Za-z -]{0,20}$/.test(value) ? value : '';

/** Where people were: the Progress range, daily / weekly / monthly per chart, the guide's filters, the open workout. */
export function cleanUi(saved) {
  const place = isObj(saved) ? saved : {};
  const clean = {
    range: oneOf(place.range, DASH_RANGES, '4w'),
    grp: keepEntries(
      place.grp,
      (metric, group) => DASH_IDS.includes(metric) && ['d', 'w', 'm'].includes(group),
    ),
    mus: filterWord(place.mus),
    eq: filterWord(place.eq),
  };
  const workout = cleanOpenWorkout(place.sess);
  if (workout) clean.sess = workout;
  return clean;
}

/** The answers to "How do you feel today?": known sessions and known words only. */
export function cleanFeel(saved) {
  const clean = {};
  if (!isObj(saved)) return clean;
  for (const [id, answer] of Object.entries(saved))
    if (own(SESS, id) && isObj(answer) && own(FEELS, answer.v) && isDay(answer.d))
      clean[id] = { v: answer.v, d: answer.d };
  return clean;
}

/** A typed number saved as text (Strength Ladder goals, height): kept only inside its limits, else blank. */
export function numText(value, limit, asText) {
  if (value == null || typeof value === 'object' || typeof value === 'boolean') return '';
  const text = String(value).trim();
  const number = +text;
  return text !== '' && isFinite(number) && inRange(number, limit) ? String(asText(number)) : '';
}
