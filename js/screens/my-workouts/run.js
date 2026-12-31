import { Haptic, Sfx } from '../../device/sound.js';
import { Awake } from '../../device/wake-lock.js';
import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { inline } from '../../lib/inline-text.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { customKindLoad } from '../../training/exercises.js';
import {
  currentRun,
  routineById,
  RUN_PREFIX,
  runsOf,
  runSummary,
} from '../../training/routines.js';
import { go, render } from '../../ui/router.js';
import { blockKey } from '../session/block-names.js';
import { askWeight, checkSet, storeSet } from '../session/check-set.js';
import { exItem } from '../session/exercise-item.js';
import { holdTimer } from '../session/hold-timer.js';
import { missingText } from '../session/session-context.js';
import { askTyped } from '../session/typed-sets.js';

/* Doing one of the user's own workouts (#my/run/<id>). Its sets are logged and checked like a session's, under the key
   "u-<run id>" instead of a session id. */

const LETTERS = 26;
const RUNS_SHOWN = 5;

/** The word on a switch. */
const onOff = isOn => (isOn ? 'On' : 'Off');

/** One exercise of the workout, with its sets. */
function exerciseHTML(item, index, sid, ctx) {
  const key = blockKey({}, index % LETTERS);
  const { name, sets, reps, load, rest } = item;
  const exercise = { name, reps, rpe: '', load, kindLoad: load || customKindLoad(name) };
  return `<section class="blk"><div class="blk-h"><span class="blk-id">${key}</span><h3>${esc(name)}</h3></div>
      <div class="meta"><span class="pill">${esc(sets)} sets</span>${rest ? `<span class="pill">Rest ${esc(rest)}</span>` : ''}</div>
      ${exItem(sid, key, exercise, sets, ctx, rest)}</section>`;
}

/** The runs before this one. */
function historyHTML(routineId) {
  const past = runsOf(routineId)
    .filter(run => run.done)
    .slice(0, RUNS_SHOWN);
  if (!past.length) return '';
  const rows = past.map(
    run =>
      `<div class="hrow"><div class="t">${fmtDate(run.date)}<span>${esc(runSummary(run))}</span></div></div>`,
  );
  return `<div class="sec-h"><h2>History</h2></div><div class="list">${rows.join('')}</div>`;
}

/** The screen of an own workout under way. */
export function viewMyRun(routineId) {
  const routine = routineById(routineId);
  const run = currentRun(routineId);
  const { keepAwake, autoRest } = state.settings;
  const ctx = { missing: new Set(), wi: 0, lift: null };
  const blocks = routine.items
    .map((item, i) => exerciseHTML(item, i, RUN_PREFIX + run.id, ctx))
    .join('');
  return `<button class="back" data-back="#my">← My Workouts</button>
    <header class="s-head"><div class="eyebrow">My Workout · ${fmtDate(run.date)}</div><h1>${esc(routine.name)}</h1>
    ${routine.notes ? `<p class="obj">${inline(routine.notes)}</p>` : ''}
    <div class="row wrap6"><button class="pill tgl" id="awake" aria-pressed="${!!keepAwake}">Screen stays on: ${onOff(keepAwake)}</button>
    <button class="pill tgl" id="autorest" aria-pressed="${!!autoRest}">Auto rest timer: ${onOff(autoRest)}</button><a class="pill tgl nodeco" href="#my/edit/${esc(routineId)}">Edit workout</a></div></header>
    ${ctx.missing.size ? `<p class="hint">${missingText(ctx.missing)} <a href="#progress">Add numbers</a></p>` : ''}
    <div class="blocks">${blocks}</div>
    <section class="blk mt10"><h3>Notes</h3><textarea class="notes" id="runNotes" placeholder="How did it go?">${esc(run.notes || '')}</textarea></section>
    <div class="complete-bar"><button class="btn ok wide" id="runDone">✓ Finish workout</button></div>
    ${historyHTML(routineId)}`;
}

/** Turns a setting on or off. */
function toggleSetting(setting) {
  state.settings[setting] = !state.settings[setting];
  save();
}

/** Marks the workout as done, and goes back to the list. */
function finishRun(run) {
  run.done = true;
  save();
  Rest.stop(true);
  Sfx.triad();
  Haptic.win();
  toast('Workout logged');
  go('#my');
}

/** What the buttons do, by id. */
const BUTTONS = {
  /** Keeps the screen on, or lets it go off again. */
  awake() {
    toggleSetting('keepAwake');
    if (state.settings.keepAwake) Awake.on('page');
    else Awake.off('page');
    render();
  },
  /** Whether checking a set starts the rest timer. */
  autorest() {
    toggleSetting('autoRest');
    render();
  },
  /** Finishes the workout, after asking about sets that were typed but not checked. */
  runDone: run => askTyped(RUN_PREFIX + run.id, $('#view'), () => finishRun(run)),
};

/** Handles a tap on any button of the workout. */
function tapInRun(run, button) {
  const { hold, f: field } = button.dataset;
  if (hold !== undefined) holdTimer(button);
  else if (field === 'ok') {
    if (!askWeight(button)) checkSet(button);
  } else BUTTONS[button.id]?.(run);
}

/** Brings the screen of an own workout to life. */
export function wireRun(routineId) {
  const view = $('#view');
  const run = currentRun(routineId);
  if (state.settings.keepAwake) Awake.on('page');
  view.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) tapInRun(run, button);
  });
  view.addEventListener('change', event => {
    const row = event.target.closest('.set');
    if (row) storeSet(row);
  });
  view.addEventListener('input', event => {
    const row = event.target.closest('.set');
    if (row) storeSet(row, true);
    if (event.target.id !== 'runNotes') return;
    run.notes = event.target.value;
    save();
  });
}
