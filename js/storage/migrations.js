import { SCHEMA_VERSION } from '../config.js';
import { looksLikeDay } from '../lib/dates.js';
import { hashStr, isObj, own } from '../lib/objects.js';
import { isIdText, isMoment } from './checks.js';

// Upgrades for saved data. When the shape of the saved data changes, raise SCHEMA_VERSION in js/config.js and add one step
// to MIGRATIONS. Steps only add or reshape fields; they never drop logs, tests or records.

const BASE_36 = 36;

// The test days that gained the plank block in v1.8.0 (Entry Week Tuesday and every Transition and Final Week Tuesday).
const PLANK_DAYS = [
  'entry-0-1',
  'c1-7-1',
  'c2-4-1',
  'c3-7-1',
  'c4-11-1',
  'c5-4-1',
  'c6-6-1',
  'c7-5-1',
];

/** 1 → 2: units and the welcome flag. Anyone with data skips the welcome screen. */
function addUnitsAndWelcome(data) {
  data.settings = Object.assign({ units: 'lb' }, data.settings || {});
  const hasData =
    (data.done && Object.keys(data.done).length) ||
    (data.tests || []).length ||
    (data.logs && Object.keys(data.logs).length);
  if (hasData) data.settings.welcomed = true;
  delete data.v;
}

/** 2 → 3 (app 1.6.0): the first-run guide. People already set up don't see it again. */
function skipGuideForOldUsers(data) {
  if (!data.settings || typeof data.settings !== 'object') data.settings = {};
  if (!data.settings.welcomed) return;
  data.settings.guideSeen = true;
  if (!data.settings.start) data.settings.start = 'free';
}

/**
 * An id made from a record's contents, so the same old record always gets the same id (a backup imported twice, or merged
 * with this phone, never doubles it). Identical records are told apart by count.
 */
function idFromContents(list, record, timesSeen) {
  const json = JSON.stringify(record);
  const count = (timesSeen.get(json) || 0) + 1;
  timesSeen.set(json, count);
  return 'm' + hashStr(list + json).toString(BASE_36) + (count > 1 ? '-' + count : '');
}

const LISTS_IN_V3 = ['food', 'body', 'extra', 'runs', 'tests', 'combine', 'routines'];

/** Someone who already used the app: they see What's new, and no opening animation. */
function markAsOldUser(settings) {
  if (!settings.welcomed && !settings.guideSeen) return;
  settings.lastSeenVersion ||= '1.6.3';
  settings.splashSeen = true;
}

/** Gives old records an id and a changed-at time. The id comes from what is in the record, so two phones give the same one. */
function addIdsAndTimesTo(records, list, now) {
  const timesSeen = new Map();
  for (const record of records) {
    record.id ||= idFromContents(list, record, timesSeen);
    if (!isMoment(record.u)) record.u = isMoment(record.ts) ? record.ts : now;
  }
}

/** 3 → 4 (app 1.7.0): every record gets a permanent id and a last-changed time `u`. */
function addIdsAndTimes(data) {
  if (!isObj(data.settings)) data.settings = {};
  markAsOldUser(data.settings);
  const now = Date.now();
  for (const list of LISTS_IN_V3)
    if (Array.isArray(data[list])) addIdsAndTimesTo(data[list].filter(isObj), list, now);
  const logs = isObj(data.logs) ? Object.values(data.logs).filter(isObj) : [];
  for (const log of logs) if (!isMoment(log._u)) log._u = now;
}

const LONGEST_FOOD_NAME = 30;

/** An entry of the old food list as a named extra: { id, name, v: [calories, protein, carbs, fat] }. Null when empty. */
function extraFromFood(food) {
  const numbers = ['cal', 'p', 'c', 'f'].map(field =>
    food[field] === '' || food[field] == null || !isFinite(+food[field]) ? null : +food[field],
  );
  if (numbers.every(number => number == null)) return null;
  const label = typeof food.label === 'string' ? food.label.trim() : '';
  return {
    id:
      typeof food.id === 'string' && isIdText(food.id)
        ? food.id
        : 'm' + hashStr('food' + JSON.stringify(food)).toString(BASE_36),
    name: label ? label.slice(0, LONGEST_FOOD_NAME) : 'Entry',
    v: numbers,
  };
}

/** Adds one old food entry to its day. The day's id comes from its date, so an old backup imported twice never doubles it. */
function addFoodToDay(days, food) {
  if (!food || typeof food !== 'object' || !looksLikeDay(food.date)) return;
  const extra = extraFromFood(food);
  if (!extra) return;
  const day = days.get(food.date) || {
    id: 'fd' + food.date.replace(/-/g, ''),
    date: food.date,
    x: [],
  };
  days.set(food.date, day);
  const changed = typeof food.u === 'number' && isFinite(food.u) && food.u >= 1 ? food.u : null;
  if (changed && !(day.u >= changed)) day.u = changed;
  day.x.push(extra);
}

/** Turns the old list of foods into one record for each day. A damaged food is skipped. */
function foodListToDays(data) {
  const days = new Map();
  for (const food of Array.isArray(data.food) ? data.food : []) {
    try {
      addFoodToDay(days, food);
    } catch (error) {
      // a damaged entry is skipped, never the whole list
    }
  }
  const already = Array.isArray(data.fuel) ? data.fuel : [];
  const added = [...days.values()].filter(day => !already.some(old => old && old.id === day.id));
  data.fuel = [...already, ...added];
  delete data.food;
}

/** "D:0" becomes "E:0": block letters from D on move down by one. */
function nextBlockKey(key) {
  const match = /^([D-Y])((:.*)?)$/.exec(key);
  return match ? String.fromCharCode(match[1].charCodeAt(0) + 1) + match[2] : key;
}

/** Makes room for the plank test: anything logged against the blocks after it moves with them. */
function moveBlocksAfterPlank(log) {
  const moved = {};
  for (const key of Object.keys(log))
    moved[key.startsWith('_') ? key : nextBlockKey(key)] = log[key];
  if (log._names && typeof log._names === 'object') {
    moved._names = {};
    for (const key of Object.keys(log._names)) moved._names[nextBlockKey(key)] = log._names[key];
  }
  return moved;
}

/** 4 → 5 (app 1.8.0): the food list becomes one record per day, and the plank test moves later blocks down one letter. */
function foodToDaysAndPlank(data) {
  foodListToDays(data);
  if (!data.logs || typeof data.logs !== 'object') return;
  for (const id of PLANK_DAYS) {
    const log = own(data.logs, id) ? data.logs[id] : null;
    if (log && typeof log === 'object') data.logs[id] = moveBlocksAfterPlank(log);
  }
}

// From each version to the next. 5 → 6 (app 1.9.0) only added optional settings, which hydrate() fills in.
const MIGRATIONS = {
  1: addUnitsAndWelcome,
  2: skipGuideForOldUsers,
  3: addIdsAndTimes,
  4: foodToDaysAndPlank,
  /** Nothing to change: this version only added fields, and they have defaults. */
  5: () => {},
};

/** A saved schema number, read safely: a crafted file can put an object here that can't become a number. */
export const schemaOf = value =>
  typeof value === 'number' || typeof value === 'string' ? +value || 0 : 0;

/** Brings saved data up to the current SCHEMA_VERSION, one step at a time. A step that fails doesn't stop the next one. */
export function migrate(data) {
  let version = +data.schemaVersion || +data.v || 1;
  while (version < SCHEMA_VERSION && MIGRATIONS[version]) {
    try {
      MIGRATIONS[version](data);
    } catch (error) {
      // what this step couldn't change is checked again, field by field, by hydrate()
    }
    version++;
    data.schemaVersion = version;
  }
  return data;
}
