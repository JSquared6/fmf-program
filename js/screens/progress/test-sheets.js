import { fmtDate, formDay, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { typedNumber } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { parseTime } from '../../lib/time.js';
import { TESTS, testValue } from '../../program/standards.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import {
  CM_PER_INCH,
  fmtW,
  fromLen,
  fromW,
  INCHES_PER_FOOT,
  inRange,
  isKg,
  weightUnit,
} from '../../store/units.js';
import { maxFromThree } from '../../training/results.js';
import { fmtVal, heightIn, tierText } from '../../training/standards.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet, sheetHead } from '../../ui/sheet.js';
import { heightExample } from './height.js';
/* The sheets for tests: one result with its Delete button, and the form to log a new one. */

/** Opens one logged result. */
export function testSheet(id) {
  const test = state.tests.find(other => other.id === id);
  if (!test) return;
  const { type, value, date, note } = test;
  const { label, tiers } = TESTS[type];
  sheet(`${sheetHead(label)}
    <p class="big-v m0">${fmtVal(type, value)}</p><p class="muted m0">${esc(fmtDate(date))}${note ? ` · ${esc(note)}` : ''}</p>
    ${tiers ? `<p class="m0 fs14">${esc(tierText(type, state.settings.bracket, value))}</p>` : ''}
    <button class="btn wide" id="tDel">Delete this result</button>`);
  $('#tDel').addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to delete', () => {
      state.tests = state.tests.filter(other => other.id !== id);
      save();
      closeSheet();
      render();
      toast('Result deleted');
    }),
  );
}

/** The example in the result box of a timed test. */
const TIME_EXAMPLES = { run400: '1:12', ruck: '52:00', plank: '2:30' };
const USUAL_TIME_EXAMPLE = '14:30';

/** The name of the result box and the example in it. */
function resultBox(type) {
  const { unit } = TESTS[type];
  if (unit === 'time')
    return { label: 'Time (m:ss)', example: TIME_EXAMPLES[type] ?? USUAL_TIME_EXAMPLE };
  if (unit === 'lb') return { label: `Weight (${weightUnit()})`, example: '' };
  if (unit !== 'in') return { label: 'Reps', example: '' };
  return isKg()
    ? { label: 'Distance (cm)', example: '221' }
    : { label: 'Distance (inches or 7-3)', example: '7-3' };
}

/** One half of the gender question. */
const genderButton = (key, label) =>
  `<button type="button" data-v="${key}" aria-pressed="${state.settings.bracket === key}">${label}</button>`;

/** The gender question. The tiers depend on it. */
const genderQuestion = () =>
  `<div class="f"><span>Gender</span><div class="seg" id="tG">${genderButton('M', 'Male')}${genderButton('F', 'Female')}</div><span class="muted fs12">Sets your tiers. Asked once.</span></div>`;

/** The form for a test. */
function formHTML(picked) {
  const options = Object.entries(TESTS).map(
    ([type, { label }]) =>
      `<option value="${type}" ${type === picked ? 'selected' : ''}>${esc(label)}</option>`,
  );
  return `${sheetHead('Log a Test')}
  <form class="stack" id="tForm" autocomplete="off"><label class="f">Test<select id="tType">${options.join('')}</select></label>
  <div class="grid2"><label class="f">Date<input type="date" id="tDate" value="${today()}"></label><label class="f"><span id="tLbl">Result</span><input id="tVal" inputmode="decimal"></label></div>
  <label class="f" id="tSet3Wrap" hidden><span><input type="checkbox" id="tSet3" class="wauto"> I did a hard set of 3, estimate my 1RM</span></label>
  <p class="muted fs13 m0" id="tHelp"></p>
  ${state.profile.gender ? '' : genderQuestion()}
  <label class="f" id="tHtW" hidden>Height (${isKg() ? 'cm' : 'inches'})<input id="tHt" inputmode="decimal" placeholder="${heightExample()}"></label>
  <label class="f">Note (optional)<input id="tNote" placeholder="Treadmill, 1% incline"></label>
  <button class="btn primary wide">Save</button></form>`;
}

/** Fits the form to the picked test: its unit, the "set of 3" box for lifts, and the height when the target needs it. */
function fitForm() {
  const type = $('#tType').value;
  const isLift = TESTS[type].kind === 'lift';
  const { label, example } = resultBox(type);
  $('#tLbl').textContent = label;
  $('#tVal').placeholder = example;
  $('#tSet3Wrap').hidden = !isLift;
  $('#tHelp').textContent = isLift ? 'A hard set of 3 at RPE 9 is about 93% of your 1RM.' : '';
  $('#tHtW').hidden = !TESTS[type].htx || !!heightIn();
}

const FEET_AND_INCHES = /^(\d+)\s*[-' ]\s*(\d+)/; // 7-3, 7'3 or 7 3
const BARE_SECONDS = /^\d{1,3}$/;

/** A distance in inches, typed as centimeters, as feet and inches, or as inches. */
function typedInches(text) {
  if (isKg()) return parseFloat(text) / CM_PER_INCH;
  const match = text.match(FEET_AND_INCHES);
  return match ? +match[1] * INCHES_PER_FOOT + +match[2] : parseFloat(text);
}

/** What was typed, in the unit a result is stored in. Null when it can't be right: the same limits as for a restored backup. */
function typedResult(type) {
  const text = $('#tVal').value.trim();
  const { unit } = TESTS[type];
  let value = parseFloat(text);
  // a bare number for the plank is seconds ("150" is 2:30), for a run it's minutes ("14")
  if (unit === 'time')
    value = type === 'plank' && BARE_SECONDS.test(text) ? +text : parseTime(text);
  if (unit === 'in') value = typedInches(text);
  if (unit === 'lb') value = +fromW(value);
  return testValue(unit, value);
}

/** The height typed in the form in inches, '' when it isn't asked or left blank, or null when it can't be right. */
function typedHeight() {
  const text = $('#tHtW').hidden ? '' : typedNumber($('#tHt').value);
  if (!text) return '';
  const inches = Math.round(+fromLen(text) * 10) / 10;
  return inRange(inches, 'height') ? String(inches) : null;
}

/** Turns a hard set of 3 into the one-rep max it stands for. @returns {{ value: number|null, note: string }} */
function estimateFromThree(type, pounds, note) {
  const source = `Estimated from a set of 3 at ${fmtW(pounds)}`;
  return {
    value: testValue(TESTS[type].unit, maxFromThree(pounds)),
    note: note ? `${source} · ${note}` : source,
  };
}

/** Checks and saves the form. @returns {string} what to tell the user */
function saveTest() {
  const type = $('#tType').value;
  let result = { value: typedResult(type), note: $('#tNote').value.trim() };
  const isSetOfThree = TESTS[type].kind === 'lift' && $('#tSet3').checked;
  if (isSetOfThree && result.value != null)
    result = estimateFromThree(type, result.value, result.note);
  const { value, note } = result;
  if (value == null) return 'Check the result';
  const date = formDay($('#tDate').value);
  if (!date) return 'Check the date';
  const height = typedHeight();
  if (height == null) return 'Check the height';
  if (height) state.profile.height = height;
  const gender = $('#tG [aria-pressed="true"]')?.dataset.v;
  if (gender) {
    state.profile.gender = gender;
    state.settings.bracket = gender;
  }
  state.tests.push({ id: uid(), ts: Date.now(), type, date, value, note });
  save();
  closeSheet();
  render();
  return `${TESTS[type].label}: ${fmtVal(type, value)} saved`;
}

/** Opens the form to log a test. @param {string} [type] a key of TESTS; without it, the first */
export function testForm(type) {
  sheet(formHTML(type));
  $('#tG')?.addEventListener('click', event => {
    const picked = event.target.closest('button');
    if (!picked) return;
    $$('#tG button').forEach(button => button.setAttribute('aria-pressed', button === picked));
  });
  $('#tType').addEventListener('change', fitForm);
  fitForm();
  $('#tForm').addEventListener('submit', event => {
    event.preventDefault();
    toast(saveTest());
  });
}
