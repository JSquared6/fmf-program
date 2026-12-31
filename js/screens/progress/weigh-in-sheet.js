import { formDay, today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { typedNumber } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import {
  fromLen,
  fromW,
  inRange,
  isKg,
  lengthUnit,
  LIMITS,
  showLen,
  showW,
  weightUnit,
} from '../../store/units.js';
import { lastOf } from '../../training/body.js';
import { heightIn } from '../../training/standards.js';
import { render } from '../../ui/router.js';
import { closableHead, closeSheet, sheet } from '../../ui/sheet.js';
import { heightInput, heightProblem, readHeight } from './height.js';
/* The weigh-in sheet: a new one, or an old one to correct. Weight in pounds and waist in inches, whatever the screen shows. */

/** One box of the form, with the last value next to it. */
function measureBox({ id, label, value, lastTime }) {
  const last = lastTime ? `<span class="last">Last time ${esc(lastTime)}</span>` : '';
  return `<label class="f">${label}<input id="${id}" class="lg" type="text" inputmode="decimal" value="${esc(value)}">${last}</label>`;
}

/** Asked the first time, so the ratio can show. */
const heightQuestion = () =>
  `<label class="f" id="bHw">Height (${isKg() ? 'cm' : "inches, or 5'10"})${heightInput('bH')}</label><p class="muted fs14 m0">Asked once. It gives your waist-to-height ratio.</p>`;

/** The form for a new weigh-in, or for one that is being changed. */
function formHTML(current) {
  const lastWeight = current ? null : lastOf('bw');
  const lastWaist = current ? null : lastOf('waist');
  const weightBox = measureBox({
    id: 'bW',
    label: `Bodyweight (${weightUnit()})`,
    value: current ? showW(current.bw) : '',
    lastTime: lastWeight && showW(lastWeight.bw),
  });
  const waistBox = measureBox({
    id: 'bWa',
    label: `Waist (${lengthUnit()})`,
    value: current ? showLen(current.waist) : '',
    lastTime: lastWaist && showLen(lastWaist.waist),
  });
  const deleteButton =
    '<button type="button" class="btn small ghost" id="bDel">Delete this weigh-in</button>';
  return `${closableHead(current ? 'Edit Weigh-In' : 'Weigh In')}
  <form class="stack" id="bAdd" autocomplete="off"><div class="grid2">${weightBox}${waistBox}</div>
    ${!current && !heightIn() ? heightQuestion() : ''}
    <label class="f">Date<input type="date" id="bD" value="${current ? esc(current.date) : today()}" max="${today()}"></label>
    <button class="btn primary wide">Save weigh-in</button>${current ? deleteButton : ''}</form>`;
}

/** The limits of a box in words, for the message about a wrong number. */
const rangeText = (limit, show, unit) => {
  const [least, most] = LIMITS[limit];
  return `${show(least)}–${show(most)} ${unit}`;
};

/** True for a blank box, or a number inside the limits. */
const isFine = (typed, convert, limit) =>
  !typed || (isFinite(+typed) && inRange(+convert(typed), limit));

/** The typed value as stored. A box left as it was keeps its exact stored number, so rounding never makes it drift. */
function storedValue(typed, stored, show, convert) {
  if (!typed) return null;
  return stored != null && typed === show(stored) ? stored : +convert(typed);
}

/** Reads the form. @returns {{ entry?: object, height?: string, problem?: string }} the weigh-in, or what is wrong with it */
function readWeighIn(current) {
  const weight = typedNumber($('#bW').value);
  const waist = typedNumber($('#bWa').value);
  if (!weight && !waist) return { problem: 'Enter a weight or a waist' };
  if (!isFine(weight, fromW, 'bw'))
    return { problem: `Bodyweight must be ${rangeText('bw', showW, weightUnit())}` };
  if (!isFine(waist, fromLen, 'waist'))
    return { problem: `Waist must be ${rangeText('waist', showLen, lengthUnit())}` };
  const height = readHeight($('#bH')?.value);
  if (height === null) return { problem: heightProblem() };
  const date = formDay($('#bD').value);
  if (!date) return { problem: 'Check the date' };
  const entry = {
    date,
    bw: storedValue(weight, current?.bw, showW, fromW),
    waist: storedValue(waist, current?.waist, showLen, fromLen),
  };
  return { entry, height };
}

/** @param {object|null} current the weigh-in to correct @param {{ entry?: object, height?: string }} typed */
function saveWeighIn(current, { entry, height }) {
  if (height) state.profile.height = height;
  if (current)
    state.body = state.body.map(other =>
      other.id === current.id ? { ...other, ...entry } : other,
    );
  else state.body.push({ id: uid(), ...entry });
  save();
  askPersist();
  closeSheet();
  render();
}

/** Deletes a weigh-in and closes the sheet. */
function deleteWeighIn(id) {
  state.body = state.body.filter(entry => entry.id !== id);
  save();
  closeSheet();
  render();
  toast('Weigh-in deleted');
}

/** Opens the sheet. @param {string} [id] the weigh-in to correct; without it, a new one */
export function weighSheet(id) {
  const current = id ? state.body.find(entry => entry.id === id) : null;
  if (id && !current) return;
  const unitsWhenOpened = state.settings.units;
  sheet(formHTML(current));
  if (!current) $('#bW').focus();
  $('#bDel')?.addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to delete', () => deleteWeighIn(id)),
  );
  $('#bAdd').addEventListener('submit', event => {
    event.preventDefault();
    if (state.settings.units !== unitsWhenOpened) {
      closeSheet();
      toast('Units changed. Enter it again'); // in another tab
      return;
    }
    const typed = readWeighIn(current);
    if (typed.problem) {
      toast(typed.problem);
      return;
    }
    saveWeighIn(current, typed);
    toast('Weigh-in saved');
  });
}
