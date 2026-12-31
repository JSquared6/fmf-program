import { Haptic, Sfx } from '../../device/sound.js';
import { today } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { isDone, SESS } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { state } from '../../store/state.js';
import { isCombineBlk } from '../../training/block-tests.js';
import { clearProgress, sessMark, sessStarted, sessUi } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';
import { blockSections, blockStates, curBlk } from './block-states.js';
import { askWeight, checkSet } from './check-set.js';
import { tapFeel } from './feeling.js';
import { finishEarly } from './finish.js';
import { holdTimer } from './hold-timer.js';
import { mainAct } from './main-button.js';
import { restNext, toNext } from './next-set.js';
import { numSheet } from './number-sheet.js';
import { blkHit, drawBar, refreshBlocks, toBlk } from './progress-strip.js';
import { redrawBlocks } from './redraw.js';
import { askSave } from './save-numbers.js';
import { sessionMenu } from './session-menu.js';
import { testSave } from './test-boxes.js';
import { testRead } from './test-values.js';
import { askTyped } from './typed-sets.js';

/**
 * After a check mark: a finished block folds and the next one comes to the top, otherwise the next set is pointed out.
 * @param {string} id
 * @param {Element} check the ✓ that was tapped
 * @param {boolean} [wasOpen] false when the block was already finished before the tap
 */
function afterCheck(id, check, wasOpen = true) {
  const section = check.closest('.blk');
  const before = curBlk();
  const states = blockStates(id);
  const isFinished = states[+section.dataset.bi];
  const isJustFinished = wasOpen && isFinished;
  if (isJustFinished) delete section.dataset.touched; // it folds, also when the big button opened it
  refreshBlocks(id);
  if (!isDone(id)) {
    sessMark(id, isFinished ? '' : section.dataset.bk);
    drawBar(id, states);
  }
  if (isJustFinished) blkHit(section);
  const current = curBlk();
  if (before === section && current && current !== section) toBlk(current);
  else if (!isDone(id) && !isFinished && check.classList.contains('on')) {
    toNext(check);
    restNext(section);
  }
}

/** The ✓ of a set. An On-Ramp test needs a number first, and fills in the reps further on. */
function tapSetCheck(id, button) {
  const section = button.closest('.blk');
  const isTest = !!button.closest('.sets').dataset.test;
  const reps = isTest && button.closest('.sets').querySelector('[data-f=r]');
  if (reps && !reps.value && !button.classList.contains('on')) {
    toast('Type how many you did first');
    reps.focus();
    return;
  }
  if (askWeight(button)) return;
  const wasOpen = !blockStates(id)[+section.dataset.bi];
  checkSet(button);
  afterCheck(id, button, wasOpen);
  if (isTest) redrawBlocks(id, section);
}

/** The ✓ of a test's box: saves the result, which fills in numbers further down. */
function tapTestCheck(id, button) {
  const box = button.closest('.tres');
  Sfx.click();
  Haptic.tap();
  if (testRead(box) === null) {
    toast('Type your result first');
    box.querySelector('input').focus();
    return;
  }
  if (!testSave(id, box)) return;
  afterCheck(id, button);
  redrawBlocks(id, button.closest('.blk'));
}

/** The ✓ of a whole block, on and off. */
function tapBlockTick(id, button) {
  const key = button.dataset.bd;
  const section = button.closest('.blk');
  const log = (state.logs[id] = state.logs[id] || {});
  log._date = log._date || today();
  const ticks = (log._bd = log._bd || {});
  const isOn = !ticks[key];
  if (isOn) ticks[key] = true;
  else delete ticks[key];
  if (!Object.keys(ticks).length) delete log._bd;
  save();
  delete section.dataset.touched;
  if (sessUi(id)?.bk === section.dataset.bk) sessMark(id);
  refreshBlocks(id);
  if (isOn) blkHit(section);
  Haptic.tap();
}

/** Male or Female, beside the question for the bodyweight. */
function pickBracket(_id, button) {
  const bracket = button.dataset.askg;
  state.settings.bracket = bracket;
  state.profile.gender = bracket;
  save();
  button.parentNode
    .querySelectorAll('button')
    .forEach(other => other.setAttribute('aria-pressed', other === button));
}

/** "Change", beside a weight that others were worked out from: shows its form again. */
function askAgain(_id, button) {
  const line = button.closest('.ask-set');
  const form = line.nextElementSibling;
  line.hidden = true;
  form.hidden = false;
  form.querySelector('input').focus();
}

/** Clears the session's check marks, after a second tap. */
function resetSession(id, button) {
  confirmTap(button, 'Tap again to reset', () => {
    delete state.done[id];
    clearProgress(id);
    save();
    render();
    toast('Session reset');
  });
}

/** What a tap does, by the data attribute of what was tapped. */
const TAPS = {
  /** Shows the session's own track on Train. */
  back: id => setTrainTrack(SESS[id].track), // Train opens on this session's cycle. The router goes back
  bd: tapBlockTick,
  /** The answer to "How do you feel today?". */
  feel: (id, { dataset }) => tapFeel(id, dataset.feel),
  /** Starts the timer of a hold. */
  hold: (_id, button) => holdTimer(button),
  tok: tapTestCheck,
  f: tapSetCheck,
  /** Asks for the number a weight is worked out from. */
  num: (id, { dataset }) => numSheet(dataset.num, id),
  /** Saves the numbers asked for at the top. */
  askok: (id, button) => askSave(button.closest('.ask'), id),
  askg: pickBracket,
  reask: askAgain,
};

/** What the buttons that are there only once do, by their id. */
const BUTTONS = {
  /** The large button at the bottom. */
  mainAct: id => mainAct(id),
  /** Finishes early, after asking about sets that were typed but not checked. */
  early: id => askTyped(id, $('#view'), () => finishEarly(id)),
  /** The session's menu. */
  sMenu: id => sessionMenu(id),
  undo: resetSession,
};

/** A tap on a block's title opens or folds it. */
function toggleBlock(id, section) {
  section.dataset.touched = '1';
  const isOpen = section.classList.toggle('open');
  if (!sessStarted(id) || isDone(id)) return;
  sessMark(id, isOpen ? section.dataset.bk : '');
  drawBar(id, blockStates(id));
}

/** Notes that they left for the Combine clock, so its block is open when they come back. */
function leaveForCombine(id) {
  const section = blockSections()[SESS[id].day.blocks.findIndex(isCombineBlk)];
  if (section && !isDone(id)) sessMark(id, section.dataset.bk);
}

/** Handles every tap on the workout screen. @param {string} id the session @param {Element} target what was tapped */
export function tapInSession(id, target) {
  if (target.closest('.cb-open')) {
    leaveForCombine(id);
    return;
  }
  const button = target.closest('button, .ex-link');
  if (!button) {
    const title = target.closest('[data-open]');
    if (title) toggleBlock(id, title.closest('.blk'));
    return;
  }
  const tap = Object.keys(TAPS).find(name => button.dataset[name] !== undefined);
  if (tap) TAPS[tap](id, button);
  else BUTTONS[button.id]?.(id, button);
}
