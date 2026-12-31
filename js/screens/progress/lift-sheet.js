import { Haptic, Sfx } from '../../device/sound.js';
import { formDay, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { fmtW, fromW, inRange, weightUnit } from '../../store/units.js';
import { allSets } from '../../training/records.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet, sheetHead } from '../../ui/sheet.js';
/* "Log a Lift": sets done outside a workout. */

const FIRST_ROWS = 3;

/** The boxes of one set. */
const setRow = index =>
  `<div class="set" data-k="${index}"><span class="sn">${index + 1}</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="${weightUnit()}" data-f="w"><input type="number" min="0" inputmode="numeric" placeholder="reps" data-f="r"><span></span><span></span></div>`;

/** The form for a lift outside a session. */
function formHTML() {
  const names = Object.keys(TY.exmap).sort();
  const rows = Array.from({ length: FIRST_ROWS }, (_, index) => setRow(index));
  return `${sheetHead('Log a Lift')}
  <form class="stack" id="xForm" autocomplete="off"><label class="f">Exercise<input id="xName" list="exNames" placeholder="Start typing"></label><datalist id="exNames">${names.map(name => `<option value="${esc(name)}">`).join('')}</datalist>
  <label class="f">Date<input type="date" id="xDate" value="${today()}"></label>
  <div id="xSets" class="sets">${rows.join('')}</div>
  <button type="button" class="btn small" id="xMore">+ Add a set</button><button class="btn primary wide">Save</button></form>`;
}

/** The sets typed so far, weights in pounds. Empty rows are left out. */
function typedLiftSets() {
  /** What is typed in a box of this row. */
  const typed = (row, field) => $(`[data-f=${field}]`, row).value.trim();
  return $$('#xSets .set')
    .map(row => ({ w: typed(row, 'w'), r: typed(row, 'r') }))
    .filter(set => set.w || set.r)
    .map(set => ({ w: fromW(set.w), r: set.r }));
}

/** True when the weight and the reps are possible. An empty box is fine. */
const isSaneSet = ({ w: weight, r: reps }) =>
  (weight === '' || inRange(+weight, 'weight')) && (!reps || inRange(+reps, 'reps'));

/** The set with its reps as a whole number. */
const wholeReps = set => ({ ...set, r: set.r && String(Math.round(+set.r) || 0) });

/** The heaviest weight logged so far for an exercise, in pounds. */
const heaviestLogged = name =>
  Math.max(
    0,
    ...allSets()
      .filter(set => set.name === name)
      .map(set => set.w),
  );

/** Checks and saves the form. @returns {string} what to tell the user */
function saveLift() {
  const name = $('#xName').value.trim();
  if (!name) return 'Pick an exercise';
  const sets = typedLiftSets();
  if (!sets.every(isSaneSet)) return 'Check the weights and reps';
  if (!sets.length) return 'Enter at least one set';
  const date = formDay($('#xDate').value);
  if (!date) return 'Check the date';
  const before = heaviestLogged(name);
  const best = Math.max(...sets.map(set => +set.w || 0));
  state.extra.push({ id: uid(), name, date, sets: sets.map(wholeReps) });
  save();
  closeSheet();
  render();
  if (!before || best <= before) return 'Lift saved';
  Sfx.triad();
  Haptic.win();
  return `New PR: ${name} ${fmtW(best)}`;
}

/** Opens the form. */
export function liftForm() {
  sheet(formHTML());
  $('#xMore').addEventListener('click', () => {
    const list = $('#xSets');
    list.insertAdjacentHTML('beforeend', setRow(list.children.length));
  });
  $('#xForm').addEventListener('submit', event => {
    event.preventDefault();
    toast(saveLift());
  });
}
