import { fmtDate, isDay, today } from '../../lib/dates.js';
import { $$, esc, flash } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { isDone } from '../../program/sessions.js';
import { TESTS, testValue } from '../../program/standards.js';
import { askPersist } from '../../storage/persist.js';
import { flush, save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { fmtW, isKg } from '../../store/units.js';
import { testOf } from '../../training/block-tests.js';
import { byDate, maxFromThree } from '../../training/results.js';
import { fmtVal } from '../../training/standards.js';
import { sessMark, sessStarted } from '../../training/workout-state.js';
import { route } from '../../ui/router.js';
import { Record } from '../shared/record-banner.js';
import { firstRecord } from './first-record.js';
import { testParts, testRead, testShown } from './test-values.js';

/* The box of a test inside a workout (see blockTests() for which blocks have one). What is typed goes to the same place as
   Log a Test (state.tests), with sid = this session, so the box shows it again, and typing over it corrects it. "x3" marks a
   hard set of 3: the one-rep max is worked out from it. */

/** A line of a test block without "Record on the Progress tab", which the box does now. */
export const testLine = line =>
  line
    .replace(
      /^Record your time(?: on the Progress tab)?\. (?:It sets|Set) your (.*?)(?: from it)?\.?$/,
      'Your time sets your $1.',
    )
    .replace(/^Record (?:your time )?on the Progress tab(?: and compare)?/, all =>
      /compare$/.test(all) ? 'Compare' : '',
    )
    .replace(/^Estimate (?:your|each) 1RM and record it on the Progress tab$/, '');

/** The words under the box: whether it's saved, and the last test before it. */
function testNote(sid, type, isSetOf3) {
  const saved = testOf(sid, type);
  const [previous] = state.tests.filter(test => test.type === type && test !== saved).sort(byDate);
  const last = previous
    ? `Last test: ${fmtVal(type, previous.value)} (${fmtDate(previous.date)})`
    : '';
  let status = '';
  if (saved && isSetOf3) status = `Saved. Your one-rep max is about ${fmtVal(type, saved.value)}.`;
  else if (saved) status = 'Saved to Progress.';
  else if (isSetOf3 && !last) status = 'The app works out your one-rep max from it.';
  return [status, last].filter(Boolean).join(' ');
}

const WHOLE_PARTS = ['reps', 'min', 'sec', 'ft']; // the boxes that take no decimals

/** The question above the box. */
function testQuestion(type, name, isSetOf3) {
  if (isSetOf3) return `${name}: weight for your hard set of 3`;
  return TESTS[type].kind === 'lift' ? 'Your best single' : 'Your result';
}

/** The box of one test, see blockTests(). */
export function testBox(sid, { type, x3: isSetOf3 }) {
  const saved = testOf(sid, type);
  const shown = saved ? testShown(saved) : [];
  const name = TESTS[type].label.replace(/ 1RM$/, '');
  const inputs = testParts(type).map(
    (part, i) =>
      `<label><input data-tp="${i}" inputmode="${WHOLE_PARTS.includes(part) ? 'numeric' : 'decimal'}" autocomplete="off" placeholder="${part === 'sec' ? '00' : '0'}" value="${esc(shown[i] ?? '')}" aria-label="${esc(`${name}, ${part}`)}"><span>${part}</span></label>`,
  );
  return `<div class="tres" data-type="${type}" data-x3="${isSetOf3 ? 1 : ''}" data-name="${esc(name)}" role="group" aria-label="${esc(name)} result"><div class="tres-l">${esc(testQuestion(type, name, isSetOf3))}</div>
    <div class="tres-row">${inputs.join('')}<button class="chk ${saved ? 'on' : ''}" data-tok="${type}" aria-label="Save ${esc(name)}" aria-pressed="${!!saved}">✓</button></div>
    <div class="last">${esc(testNote(sid, type, isSetOf3))}</div></div>`;
}

/** Shows in the box what is saved: the numbers as the app reads them, the ✓ and the words under it. */
function showSaved(id, box) {
  const { type, x3: isSetOf3 } = box.dataset;
  const saved = testOf(id, type);
  if (saved) {
    const shown = testShown(saved);
    box.querySelectorAll('[data-tp]').forEach((input, i) => {
      input.value = shown[i];
    });
  }
  const check = box.querySelector('.chk');
  check.classList.toggle('on', !!saved);
  check.setAttribute('aria-pressed', !!saved);
  box.querySelector('.last').textContent = testNote(id, type, !!isSetOf3);
}

/** Takes the result out after its box was emptied. One that was logged elsewhere only lets go of this session. */
function removeResult(id, box) {
  const saved = testOf(id, box.dataset.type);
  if (!saved) return;
  if (saved.linked) {
    delete saved.sid;
    delete saved.linked;
  } else state.tests = state.tests.filter(test => test !== saved);
  save();
  showSaved(id, box);
  toast('Result removed');
}

/** What to say about a result that can't be read. */
function mistakeIn(type) {
  const { unit } = TESTS[type];
  if (unit === 'time') return 'Check the time: minutes, then seconds from 0 to 59';
  if (unit === 'in' && !isKg()) return 'Check the distance: feet, then inches';
  return 'Check the number';
}

/** Puts a result in state.tests: over this session's own, joined to the same one logged that day another way, or as a new one. */
function storeResult(id, type, result) {
  const saved = testOf(id, type);
  if (saved) {
    Object.assign(saved, result, { sid: id });
    return;
  }
  const date = isDone(id) && isDay(state.done[id]) ? state.done[id] : today();
  const same = state.tests.find(
    test => test.type === type && test.date === date && !test.sid && +test.value === result.value,
  );
  if (same) {
    same.linked = true; // logged elsewhere: emptying the box only lets go of it
    if (result.from3 !== undefined) same.from3 = result.from3;
    same.sid = id;
  } else state.tests.push({ id: uid(), ts: Date.now(), type, date, ...result, sid: id });
}

/** Saves what is in a test's box. True when a result is saved. Emptying the box takes the result out again. */
export function testSave(id, box) {
  const { type } = box.dataset;
  const isSetOf3 = !!box.dataset.x3;
  const typed = testRead(box);
  if (typed === null) {
    removeResult(id, box);
    return false;
  }
  const value = isSetOf3 ? (testValue('lb', maxFromThree(typed)) ?? NaN) : typed;
  if (isNaN(value)) {
    toast(mistakeIn(type));
    showSaved(id, box);
    return false;
  }
  const result = isSetOf3
    ? { value, note: `Estimated from a set of 3 at ${fmtW(typed)}`, from3: typed }
    : { value, note: '' };
  const saved = testOf(id, type);
  const isUnchanged =
    saved && testShown(saved).join() === testShown({ type, value, from3: result.from3 }).join();
  if (!isUnchanged) {
    storeResult(id, type, result);
    if (!sessStarted(id)) sessMark(id, box.closest('.blk').dataset.bk);
    save();
    askPersist();
  }
  showSaved(id, box);
  if (!isUnchanged) {
    flash(box.querySelector('.chk'));
    announceBest(id, type);
  }
  return true;
}

/** A test that beats every earlier result of its kind gets the record banner. */
function announceBest(sid, type) {
  const saved = testOf(sid, type);
  const { label, lower: isLowerBetter } = TESTS[type];
  const earlier = state.tests
    .filter(test => test.type === type && test !== saved)
    .map(test => +test.value);
  if (!saved || !earlier.length) return;
  const best = isLowerBetter ? Math.min(...earlier) : Math.max(...earlier);
  const isBetter = isLowerBetter ? saved.value < best : saved.value > best;
  if (isBetter && firstRecord(sid, `test:${type}`))
    Record.show(
      label.replace(/ 1RM$/, ' one-rep max'),
      fmtVal(type, saved.value),
      `Last best: ${fmtVal(type, best)}`,
    );
}

/* Leaving the app with a result typed but not checked saves it. An empty box may be half-way through an edit: left alone. */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || route.name !== 's') return;
  for (const box of $$('#view .tres')) {
    const typed = box.contains(document.activeElement) ? testRead(box) : null;
    if (typed === null || isNaN(typed)) continue;
    testSave(route.args[0], box);
    flush();
  }
});
