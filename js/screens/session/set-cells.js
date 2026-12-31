import { esc } from '../../lib/dom.js';
import { trimN } from '../../lib/numbers.js';
import { SECONDS_PER_MINUTE, mmss } from '../../lib/time.js';
import { isKg, roundLoad, showW, weightUnit } from '../../store/units.js';

/* The boxes of one set: weight, reps, time, the ⏱ and the ✓. The grey text in a box (data-ph) is what ✓ fills in. */

/** Reps written with their unit, "10 reps", as just the number. */
const withoutUnit = reps => String(reps ?? '').replace(/ reps?$/, '');

/** The time a set is held or done for, as "m:ss": "30 s each side" is "0:30", "2 min" is "2:00". Blank for anything else. */
export function timeTarget(reps) {
  const text = String(reps || '').toLowerCase();
  const clock = /^(\d+):(\d{2})/.exec(text);
  if (clock) return `${+clock[1]}:${clock[2]}`;
  const seconds = /^(\d+)(?:[–-]\d+)?\s*s\b/.exec(text);
  if (seconds) return mmss(+seconds[1]);
  const minutes = /^(\d+)(?:[–-]\d+)?\s*min/.exec(text);
  return minutes ? mmss(+minutes[1] * SECONDS_PER_MINUTE) : '';
}

/**
 * What the program and the last workout suggest for one set.
 * @param {number} index from 0
 * @param {string[]} reps as the program writes them, per set; the first one stands for sets without their own
 * @param {number[]|null} loads worked-out loads in pounds, per set, the same way
 * @param {{ sets: object[] }|null} last the sets of the last workout, see lastTime()
 * @returns {{ w: string, r: string, t: string, hold: string }} hold: the time to hold, for the ⏱
 */
export function plannedSet(index, reps, loads, last) {
  const written = withoutUnit(reps[index] ?? reps[0]);
  const before = last && (last.sets[index] || last.sets[last.sets.length - 1]);
  const hold = timeTarget(written);
  let weight = before?.w ? showW(before.w) : '';
  if (loads) weight = trimN(roundLoad(loads[index] ?? loads[0]));
  return {
    w: weight,
    r: String(/^\d+$/.test(written) ? written : before?.r || ''),
    t: hold || (before?.t ? mmss(before.t) : ''),
    hold,
  };
}

/**
 * What was typed for one set is the grey suggestion for the sets after it. A set whose own planned number differs from the
 * one that was changed keeps it: a ramp stays a ramp. Call the result once per set, in order.
 * @returns {(planned: string, typed: string) => string} the suggestion for that set
 */
export function carrier() {
  let carried = '';
  let replaced = ''; // the planned number that was typed over
  return (planned, typed) => {
    const suggestion =
      carried !== '' && (planned === '' || planned === replaced) ? carried : planned;
    if (typed !== '') {
      carried = String(typed);
      replaced = planned;
    }
    return suggestion;
  };
}

/** @typedef {{ number: number, planned: string, suggestion: string, typed: string }} Cell number: the set's, from 1 */

/** @param {Cell} cell */
const weightCell = ({ number, planned, suggestion, typed }) =>
  `<input type="number" min="0" step="any" inputmode="decimal" placeholder="${esc(suggestion || weightUnit())}" data-ph="${esc(
    suggestion,
  )}" data-base="${esc(planned)}" value="${esc(typed)}" data-f="w" aria-label="Set ${number} weight in ${
    isKg() ? 'kilograms' : 'pounds'
  }">`;

/** @param {Cell} cell */
const repsCell = ({ number, planned, suggestion, typed }) =>
  `<input type="number" min="0" step="1" inputmode="numeric" placeholder="${esc(suggestion || 'reps')}" data-ph="${esc(
    suggestion,
  )}" data-base="${esc(planned)}" value="${esc(typed)}" data-f="r" aria-label="Set ${number} reps">`;

/** @param {Cell} cell */
const timeCell = ({ number, suggestion, typed }) =>
  `<input type="text" inputmode="numeric" placeholder="${esc(suggestion || 'm:ss')}" data-ph="${esc(
    suggestion,
  )}" value="${esc(typed)}" data-f="t" aria-label="Set ${number} time, minutes and seconds" autocomplete="off">`;

/** The box of each field, by its name in a logged set. */
export const CELLS = { w: weightCell, r: repsCell, t: timeCell };

/** The ⏱ of a set that is held for a time. */
export const holdButton = (index, hold) =>
  hold
    ? `<button class="hold-btn" data-hold="${index}" data-secs="${hold}" aria-label="Start a ${hold} timer for set ${index + 1}">⏱</button>`
    : '';

/** The ✓ of a set. */
export const checkButton = (index, isChecked) =>
  `<button class="chk ${isChecked ? 'on' : ''}" data-f="ok" aria-label="Set ${index + 1} done" aria-pressed="${!!isChecked}">✓</button>`;
