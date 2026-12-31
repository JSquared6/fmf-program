import { Awake } from '../../device/wake-lock.js';
import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { inline } from '../../lib/inline-text.js';
import { SECOND_MS } from '../../lib/time.js';
import { SESS, dayVersions, isDone, seqOf, trackOf } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { burnLine, workoutBurn } from '../../training/calories.js';
import { plainMax, plainRpe } from '../../training/effort.js';
import { sessStarted, sessUi } from '../../training/workout-state.js';
import { keepInView } from '../../ui/number-entry.js';
import { underTopBar } from '../../ui/top-bar.js';
import { linkNames } from '../shared/links.js';
import { blockStates, curBlk } from './block-states.js';
import { storeSet } from './check-set.js';
import { feelHTML } from './feeling.js';
import { drawBar, drawElapsed, openOnly, refreshBlocks, toBlk } from './progress-strip.js';
import { blocksHTML, redrawBlocks } from './redraw.js';
import { askSave } from './save-numbers.js';
import { tapInSession } from './session-clicks.js';
import { sessCtx, sessHint } from './session-context.js';
import { testSave } from './test-boxes.js';

/* The workout screen (#s/<session id>). This file has its frame and its listeners. The blocks inside are in block.js, taps in
   session-clicks.js, checking off sets in check-set.js, and what's drawn again after each tap in progress-strip.js. */

/** The strip that stays at the top: the name, the stopwatch, the menu, and how far the workout is. */
function stripHTML({ day }) {
  const stopwatch = { cfg: { mode: 'up', label: 'Stopwatch' }, label: 'Stopwatch' };
  return `<div class="s-strip"><div class="row"><button class="back m0" data-back aria-label="Back to Train">‹</button><b class="s-name">${esc(day.day)} · ${esc(day.session)}</b><span class="spacer"></span>
      <button class="icon-btn" data-timer='${esc(JSON.stringify(stopwatch))}' aria-label="Stopwatch">⏱</button><button class="icon-btn" id="sMenu" aria-label="Session options">⋯</button></div>
    <div class="s-sub"><span id="sBlk">Block 1 of ${day.blocks.length}</span> · <span id="sElapsed"></span></div><div class="s-now" id="sNow" role="status" hidden></div>
    <div class="sbar-seg" aria-hidden="true">${day.blocks.map(() => '<i></i>').join('')}</div></div>`;
}

/** Where the session is in the program, its objective, and when it was finished. */
function headHTML({ id, day, track: trackKey, week, n: number }) {
  const track = trackOf(trackKey);
  const weekName = week.label === track.name ? '' : ` · ${esc(week.label)}`;
  const objective = day.objective && linkNames(inline(plainMax(plainRpe(day.objective))));
  const doneOn = state.done[id];
  const burn = doneOn && burnLine(workoutBurn(id, doneOn));
  return `<header class="s-head"><div class="eyebrow">${esc(track.name)}${weekName} · Session ${number} of ${track.ids.length}</div>
    ${objective ? `<p class="obj"><b>Objective:</b> ${objective}</p>` : ''}
    ${/^Phantoms Combine/.test(day.session) ? '<a class="btn wide cb-open" href="#combine">Open the Combine clock and scorer</a>' : ''}
    ${burn ? `<p class="burn-line">${esc(burn)}</p>` : ''}
    ${doneOn ? `<div class="row wrap6"><span class="pill">✓ Completed ${fmtDate(doneOn)}</span><span class="saved-msg">Saved on this phone</span></div>` : ''}</header>`;
}

/** The bar at the bottom: the one big button, or what comes after a finished workout. */
function bottomBarHTML(id) {
  if (!isDone(id))
    return `<div class="complete-bar"><button class="btn primary wide" id="mainAct" data-act="start">Start workout</button></div>`;
  const sequence = seqOf(id);
  const next = sequence[sequence.indexOf(id) + 1];
  const nextLink = next ? `<a class="btn primary" href="#s/${next}">Next →</a>` : '';
  return `<div class="complete-bar"><div class="row"><button class="btn wide" id="undo">Reset this session</button>${nextLink}</div></div>`;
}

/** The workout screen. @param {string} id the session */
export function viewSession(id) {
  const session = SESS[id];
  const ctx = sessCtx(session);
  const blocks = blocksHTML(id, ctx); // before sessHint(): drawing the blocks finds out which numbers are missing
  const isOldVersion = session.was && dayVersions(session.was).includes(session.day);
  return [
    `${stripHTML(session)}
    ${headHTML(session)}`,
    isOldVersion
      ? '<p class="hint">You logged this before the program changed, so it shows the workout you did.</p>'
      : '',
    `<div id="sHint">${sessHint(ctx)}</div>`,
    feelHTML(id),
    `<div class="blocks">${blocks}</div>`,
    `<section class="blk mt10"><h3>Cool-Down (2 min)</h3><p class="m0">Easy breathing and a short stretch, until your heart rate comes down.</p><label class="f">Notes<textarea class="notes" id="sNotes" placeholder="How did it go?">${esc(state.notes[id] || '')}</textarea></label></section>`,
    isDone(id)
      ? ''
      : '<div class="early"><button class="linkbtn" id="early">Finish early</button></div>',
    bottomBarHTML(id),
  ].join('');
}

let elapsedClock = null;

/** Stops the strip's clock, when another screen opens. */
export function stopElapsedClock() {
  clearInterval(elapsedClock);
  elapsedClock = null;
}

/** Back in a workout under way: opens the block they were in, right under the strip. */
function returnToBlock(id) {
  if (!sessStarted(id) || isDone(id)) return;
  const openKey = sessUi(id)?.bk;
  const left = openKey && $(`#view .blk[data-bk="${openKey}"]:not(.done)`);
  const section = left || curBlk();
  if (!section) return;
  if (section !== curBlk()) openOnly(section);
  if (!section.previousElementSibling) return; // the first block: the page is already at its top
  setTimeout(() => {
    if (section.isConnected && !document.body.classList.contains('typing')) toBlk(section);
  }, 0);
}

/** Saves what is typed: sets, test results and notes. */
function wireTyping(view, id) {
  view.addEventListener('focusin', keepInView);
  view.addEventListener('input', event => {
    const row = event.target.closest('.set');
    if (row) storeSet(row, true);
    if (event.target.id !== 'sNotes') return;
    state.notes[id] = event.target.value;
    save();
  });
  view.addEventListener('change', event => {
    const row = event.target.closest('.set');
    if (row) storeSet(row);
    const onrampTest = event.target.closest('.sets[data-test]');
    if (onrampTest) redrawBlocks(id, onrampTest.closest('.blk'));
  });
  view.addEventListener('focusout', event => {
    const box = event.target.closest('.tres');
    if (!box || box.contains(event.relatedTarget)) return;
    testSave(id, box);
    if (!isDone(id)) drawBar(id, blockStates(id));
  });
  view.addEventListener('keydown', event => {
    const form = event.target.closest('.ask');
    if (event.key !== 'Enter' || !form) return;
    event.preventDefault();
    askSave(form, id);
  });
}

/** Brings the workout screen to life. @param {string} id the session */
export function wireSession(id) {
  const view = $('#view');
  if (state.settings.keepAwake) Awake.on('page');
  refreshBlocks(id);
  drawElapsed(id);
  underTopBar($('.s-strip'));
  elapsedClock = setInterval(() => drawElapsed(id), SECOND_MS);
  view.addEventListener('click', event => tapInSession(id, event.target));
  wireTyping(view, id);
  returnToBlock(id);
}
