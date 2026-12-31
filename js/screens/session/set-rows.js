import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { mmss } from '../../lib/time.js';
import { state } from '../../store/state.js';
import { fmtW, showW, weightUnit } from '../../store/units.js';
import { onrampTest } from '../../training/results.js';
import { lastTime } from '../../training/workout-state.js';
import { CELLS, carrier, checkButton, holdButton, plannedSet, timeTarget } from './set-cells.js';

/* The rows of sets under an exercise. Which boxes a set has depends on the exercise's kind, see logKind() in
   training/logging-kinds.js: only what Progress tracks gets a box, and everything else is one ✓ per set (kind 'done'). */

const KIND_FIELDS = { wr: ['w', 'r'], r: ['r'], t: ['t'], wt: ['w', 't'], w: ['w'] };

const KIND_NOTES = {
  t: 'Log the time you held or finished',
  wt: 'Log the weight and the time',
  w: 'Log the weight you carried',
};

/** The heading above a column of boxes. */
const columnName = field => ({ w: weightUnit(), r: 'reps', t: 'time' })[field];

/** Updates the grey suggestions after something was typed in one of the sets. */
export function carrySets(box) {
  const fields = box.dataset.kind === 'wr' ? ['w', 'r'] : ['w'];
  for (const field of fields) {
    const suggest = carrier();
    box.querySelectorAll(`[data-f=${field}]`).forEach(input => {
      const suggestion = suggest(input.dataset.base, input.value.trim());
      input.dataset.ph = suggestion;
      input.placeholder = suggestion || columnName(field);
    });
  }
}

/** One set of the last workout: "185×5", "8 · 1:30", or "53 lb" for a carry. */
function lastSetText(kind, set) {
  if (kind === 'w') return esc(fmtW(set.w));
  const weight = set.w ? `${showW(set.w)}×` : '';
  const reps = esc(set.r || (set.t ? '' : '?'));
  const time = set.t ? (set.r ? ' · ' : '') + mmss(set.t) : '';
  return weight + reps + time;
}

/** The line above the sets: what was done the last time. @param {SetsOptions} options @param {any} last see lastTime() */
function lastLine({ kind, name, sid, isTest }, last) {
  if (last) {
    const sets = last.sets.filter(Boolean).map(set => lastSetText(kind, set));
    return `<div class="last">Last time (${fmtDate(last.date)}): ${sets.join(', ')}</div>`;
  }
  const test = isTest && onrampTest(name, sid, true);
  if (!test) return '';
  return `<div class="last">Last test${test.date ? ` (${fmtDate(test.date)})` : ''}: ${esc(test.v)} reps</div>`;
}

/** The attributes check-set.js reads from the element around the sets. */
/** @param {SetsOptions} options */
const boxData = ({ sid, key, name, rest, kind }) =>
  `data-sid="${sid}" data-key="${esc(key)}" data-name="${esc(name)}" data-rest="${esc(rest || '')}" data-kind="${kind}"`;

/**
 * What the sets of one exercise need.
 * @typedef {object} SetsOptions
 * @property {string} sid the session, or "u-…" for a run of an own workout
 * @property {string} key the exercise's place in the workout, "C" or "C:1": its sets are saved under it
 * @property {string} name
 * @property {number} count how many sets
 * @property {string[]} reps per set, or one for all
 * @property {number[]|null} loads worked-out loads in pounds, per set, or one for all
 * @property {string} [rest] the rest after a set, as written
 * @property {string} [kind] see logKind()
 * @property {boolean} [isTest] an On-Ramp test: it shows the last test instead of the last workout
 */

/** The set rows of an exercise. @param {SetsOptions} options */
export function setRows(options) {
  const { sid, key, name, count, reps, loads, kind = 'wr', isTest } = options;
  const logged = (state.logs[sid] && state.logs[sid][key]) || [];
  if (kind === 'done') return checkRow(options, logged);

  const fields = KIND_FIELDS[kind];
  const canHold = kind !== 'wr' && kind !== 'r';
  const last = isTest ? null : lastTime(name, sid, fields);
  const suggestWeight = carrier();
  const suggestReps = kind === 'wr' ? carrier() : planned => planned;
  const rows = Array.from({ length: count }, (_, index) => {
    const set = logged[index] || {};
    const planned = plannedSet(index, reps, loads, last);
    const typed = { w: showW(set.w ?? ''), r: set.r ?? '', t: set.t ? mmss(set.t) : '' };
    const suggestions = {
      w: suggestWeight(planned.w, typed.w),
      r: suggestReps(planned.r, typed.r),
      t: planned.t,
    };
    const cells = fields.map(field =>
      CELLS[field]({
        number: index + 1,
        planned: planned[field],
        suggestion: suggestions[field],
        typed: typed[field],
      }),
    );
    const hold = canHold ? holdButton(index, planned.hold) : '';
    return `<div class="set ${hold ? 'has-hold' : ''}" data-k="${index}"><span class="sn">${index + 1}</span>${cells.join('')}${hold}${checkButton(index, set.ok)}</div>`;
  });
  const hasHold = canHold && timeTarget(String(reps[0] || '').replace(/ reps?$/, ''));
  const note = KIND_NOTES[kind] ? `<div class="kind-note">${KIND_NOTES[kind]}</div>` : '';
  const head = `<div class="set-h ${hasHold ? 'has-hold' : ''}"><span></span>${fields.map(field => `<span>${columnName(field)}</span>`).join('')}${hasHold ? '<span></span>' : ''}<span></span></div>`;
  return `<div class="sets k-${kind}" ${isTest ? 'data-test="1" ' : ''}data-cols="${fields.length}" ${boxData({ ...options, kind })}>${note}${head}${lastLine({ ...options, kind }, last)}${rows.join('')}</div>`;
}

/** One logged set as text: "185 × 5 · 0:45". */
function setText({ w: weight, r: reps, t: time }) {
  let done = '';
  if (weight && reps) done = `${showW(weight)} × ${reps}`;
  else if (weight) done = fmtW(weight);
  else if (reps) done = `${reps} reps`;
  return [done, time ? mmss(time) : ''].filter(Boolean).join(' · ');
}

/**
 * A movement that is only checked off: its sets side by side, one ✓ each, with a ⏱ for a timed hold. Results typed here
 * before v1.9.2 are kept, and shown under the checks.
 */
function checkRow(options, logged) {
  const { count, reps } = options;
  const sets = Array.from({ length: count }, (_, index) => {
    const hold = holdButton(index, timeTarget(reps[index] ?? reps[0]));
    const number = count > 1 ? `<span class="sn">${index + 1}</span>` : '';
    return `<div class="set" data-k="${index}">${number}${hold}${checkButton(index, logged[index]?.ok)}</div>`;
  });
  const older = logged.map(set => (set ? setText(set) : '')).filter(Boolean);
  const olderLine = older.length
    ? `<div class="last mt8">Logged: ${esc(older.join(', '))}</div>`
    : '';
  return `<div class="sets k-done" ${boxData(options)}>${sets.join('')}</div>${olderLine}`;
}
