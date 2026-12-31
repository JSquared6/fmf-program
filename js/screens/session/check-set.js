import { Haptic, Sfx } from '../../device/sound.js';
import { today } from '../../lib/dates.js';
import { $, flash } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { own } from '../../lib/objects.js';
import { parseTime } from '../../lib/time.js';
import { SESS } from '../../program/sessions.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { LIMITS, fromW, inRange, showW, weightUnit } from '../../store/units.js';
import { Rest } from '../../timers/rest-timer.js';
import { exIndex } from '../../training/exercises.js';
import { findPR } from '../../training/records.js';
import { isOptional, leftOut, weightAsked } from '../../training/workout-state.js';
import { Record } from '../shared/record-banner.js';
import { blockStates } from './block-states.js';
import { firstRecord } from './first-record.js';
import { carrySets } from './set-rows.js';

/* Checking off a set and saving what was typed in it. A "row" is the element of one set (.set); the "box" around the rows of
   one exercise (.sets) says in its data attributes which session and exercise they belong to, see set-rows.js. */

/** The records set in this visit, for the finish summary: session id to exercise name to its best set. */
export const sessPRs = new Map();

/** One set as a key for leftOut: "session|exercise|set". */
export function setKey(row) {
  const { sid, key } = row.closest('.sets').dataset;
  return `${sid}|${key}|${row.dataset.k}`;
}

/** True when the set is checked. */
const isChecked = row => row.querySelector('.chk').classList.contains('on');

/** A barbell and nothing else: pull-ups and cable work can go without a weight. */
function isBarbell(name) {
  const index = exIndex(name);
  const equipment = (index != null && TY.exercises[index].eq) || [];
  return equipment.length === 1 && equipment[0] === 'Barbell';
}

/** Asks for the weight of a barbell set that is checked without one. Once per exercise: a second tap checks it anyway. */
export function askWeight(button) {
  const row = button.closest('.set');
  const { sid, key, name } = row.closest('.sets').dataset;
  const input = row.querySelector('[data-f=w]');
  const needsWeight = input && !input.value && !input.dataset.ph && !isChecked(row);
  const exercise = `${sid}|${key}`;
  if (!needsWeight || weightAsked.has(exercise) || !isBarbell(name)) return false;
  weightAsked.add(exercise);
  toast('What weight did you use? Or tap ✓ again to skip it.');
  input.focus();
  return true;
}

/** Checks a set or clears its check. Checking fills empty boxes with the suggested numbers. */
export function markSet(row, isOn) {
  const button = row.querySelector('.chk');
  if (isOn)
    row.querySelectorAll('[data-f=w],[data-f=r],[data-f=t]').forEach(input => {
      const suggestion = input.dataset.ph;
      if (!input.value && suggestion && /^\d+([.:]\d+)?$/.test(suggestion))
        input.value = suggestion;
    });
  button.classList.toggle('on', isOn);
  button.setAttribute('aria-pressed', isOn);
  if (isOn) flash(button);
  storeSet(row);
}

/** True when every set in this block is checked, and nothing but an optional block is left in the workout. */
function isLastSet(row) {
  const { sid } = row.closest('.sets').dataset;
  /** True while a set in here is not checked. */
  const hasOpenSets = root =>
    [...root.querySelectorAll('.chk')].some(check => !check.classList.contains('on'));
  if (hasOpenSets(row.closest('.blk'))) return false;
  if (!own(SESS, sid)) return !hasOpenSets($('#view'));
  return blockStates(sid).every((isDone, i) => isDone || isOptional(SESS[sid].day.blocks[i]));
}

/** Starts the rest after a set, and remembers which set it belongs to. */
function startRest(row) {
  const { rest, name } = row.closest('.sets').dataset;
  if (!state.settings.autoRest || !rest) return;
  Rest.start(Rest.parse(rest), name);
  if (state.timer) Rest.by = { set: setKey(row), end: state.timer.end };
}

/** Unchecking a set (a double tap, or a slip) also stops the rest it started, unless that was adjusted since. */
function stopItsRest(row) {
  const isItsRest = Rest.by && Rest.by.set === setKey(row);
  if (isItsRest && state.timer && state.timer.end === Rest.by.end) Rest.stop(true);
}

/** One tap on ✓: checks the set and starts the rest timer, unless that was the last set of the workout. */
export function checkSet(button) {
  const row = button.closest('.set');
  const isOn = !button.classList.contains('on');
  Sfx.click();
  Haptic.tap();
  markSet(row, isOn);
  if (!isOn) stopItsRest(row);
  else if (!isLastSet(row)) startRest(row);
  else if (state.timer) Rest.stop(true);
}

/**
 * Reads the boxes of a set. A number past its limit goes back to the one before, with a message, once the box is left.
 * @returns {{ w: string, r: string, t: string|number }} weight in the unit on screen, reps, seconds; blank for none
 */
function readRow(row, logged, isTyping) {
  /** A box of this set. */
  const input = field => row.querySelector(`[data-f=${field}]`);
  /** What is typed in a box of this set. */
  const typed = field => input(field)?.value.trim() ?? '';
  /** Puts back the last good value and says why. While the user is still typing, the box is left alone. */
  const goBack = (field, old, message) => {
    const value = input(field).dataset.was ?? old ?? '';
    if (isTyping) return value;
    input(field).value = value;
    toast(`${message}.${value ? ` Back to ${value}.` : ''}`);
    return value;
  };

  let weight = typed('w');
  if (weight && (!isFinite(+weight) || !inRange(+fromW(weight), 'weight')))
    weight = goBack(
      'w',
      showW(logged.w ?? ''),
      `Weight must be 0–${showW(LIMITS.weight[1])} ${weightUnit()}`,
    );
  let reps = typed('r');
  if (reps && (isNaN(+reps) || !inRange(+reps, 'reps')))
    reps = goBack('r', logged.r, `Reps must be 0–${LIMITS.reps[1]}`);
  if (reps) reps = String(Math.round(+reps) || 0); // never "8.0", "0x8" or "1e1" in the log
  const seconds = typed('t') && parseTime(typed('t'), true);
  const isTime = seconds != null && !isNaN(seconds) && inRange(seconds, 'time');
  return { w: weight, r: reps, t: isTime ? seconds : '' }; // a half-typed time waits until it reads like 0:45
}

/** The logged sets of an exercise, up to and including set `index`: no gaps when set 3 is logged before set 2. @param {DOMStringMap} box @param {number} index */
function openSets({ sid, key, name }, index) {
  const log = (state.logs[sid] = state.logs[sid] || {});
  log._names = log._names || {};
  log._date = log._date || today();
  log._names[key] = name;
  const sets = (log[key] = log[key] || []);
  for (let i = 0; i < index; i++) if (!sets[i]) sets[i] = {};
  return sets;
}

/** Marks a set that beats every earlier one. The first record of a lift in a workout gets a banner; later ones the mark. */
function announceRecord(row, set) {
  const { sid, key, name } = row.closest('.sets').dataset;
  const record = findPR(name, +set.w, +set.r, sid, key, +row.dataset.k);
  if (!record) return;
  row.classList.add('pr');
  if (firstRecord(sid, name)) Record.show(name, record.big, record.sub);
  if (!sessPRs.has(sid)) sessPRs.set(sid, new Map());
  sessPRs.get(sid).set(name, { w: +set.w || 0, r: +set.r });
}

/**
 * Saves what is in the boxes of a set.
 * @param {Element} row
 * @param {boolean} [isTyping] the box still has the focus: a number past the limit waits there until it's left
 */
export function storeSet(row, isTyping) {
  const box = row.closest('.sets');
  const { sid, key } = box.dataset;
  const index = +row.dataset.k;
  if (isTyping) leftOut.delete(setKey(row));
  const loggedSets = own(state.logs, sid) && state.logs[sid][key];
  const logged = (Array.isArray(loggedSets) && loggedSets[index]) || {};
  const typed = readRow(row, logged, isTyping);
  const ok = isChecked(row);
  if (typed.w || typed.r || typed.t || ok) askPersist(); // the first real set: a good moment to ask

  const sets = openSets(box.dataset, index);
  const before = sets[index] || {};
  /** The value to save. A box this movement no longer shows keeps what was typed in it before. */
  const valueOf = (field, value) =>
    row.querySelector(`[data-f=${field}]`) ? value : (before[field] ?? '');
  const set = {
    w: valueOf('w', fromW(typed.w)),
    r: valueOf('r', typed.r),
    t: valueOf('t', typed.t),
    ok,
    at: ok ? before.at || Date.now() : '',
  };
  sets[index] = set;
  save();
  carrySets(box);
  // only when the set is checked off, so typing doesn't set off an alert on every keystroke
  const isNews = !before.ok || before.w !== set.w || before.r !== typed.r;
  if (ok && isNews) announceRecord(row, { w: set.w, r: typed.r });
}
