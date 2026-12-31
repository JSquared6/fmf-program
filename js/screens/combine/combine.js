import { Haptic, Sfx } from '../../device/sound.js';
import { today } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { mmss, parseTime } from '../../lib/time.js';
import { cbScore, COMBINE_MAX } from '../../program/combine.js';
import { isDone } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { isCombineDay } from '../../training/block-tests.js';
import { render } from '../../ui/router.js';
import { underTopBar } from '../../ui/top-bar.js';
import { finishSession } from '../session/finish.js';
import { clockReset, clockStop, clockToggle, resumeClock } from './combine-clock.js';
import { combineHTML } from './combine-html.js';
/* #combine: the clock and the score card for test day. What's typed is kept in state.cbDraft until it's saved or cleared. */

const DOUBLE_TAP_MS = 3000; // a second tap on Save this soon can't store the same result twice
let savedAt = 0;

/** An empty score card for today. */
const blankDraft = () => ({
  date: today(),
  r1: '',
  r2: '',
  dl: '',
  carry: '',
  pp: '',
  gu: '',
  pu: '',
});

/** The workout this score belongs to: the one under way, when it is a Combine day. Saving the score finishes it. */
function combineSession() {
  const current = state.settings.ui.sess;
  return current && isCombineDay(current.id) && !isDone(current.id) ? current.id : null;
}

/** #combine: the clock, the score boxes and the rules. */
export function viewCombine() {
  state.cbDraft = state.cbDraft || blankDraft();
  return combineHTML(state.settings.bracket, state.cbDraft, combineSession());
}

/** The score of what is typed so far. */
const currentScore = () => cbScore(state.cbDraft, state.settings.bracket);

/** Shows the points of each event and the total. */
function showPoints() {
  const { p: points, tot: total } = currentScore();
  for (const [event, value] of Object.entries(points)) {
    const box = $(`#pt-${event}`);
    box.textContent = value == null ? '–' : `${value} pt`;
    if (value == null) box.removeAttribute('data-p');
    else box.dataset.p = value;
  }
  $('#cbTotal').textContent = total;
}

/** Saves a box as it is typed, and shows the points. */
function keepTyped(field, text) {
  state.cbDraft[field] = text;
  save();
  showPoints();
}

/** Stores the result. For a workout it also stops the clock and finishes the workout. */
function saveScore(sid) {
  savedAt = Date.now();
  const { tot } = currentScore();
  state.combine.push({
    id: uid(),
    date: state.cbDraft.date || today(),
    br: state.settings.bracket,
    fields: { ...state.cbDraft },
    tot,
    ...(sid ? { sid } : {}),
  });
  save();
  toast(`Combine saved: ${tot}/${COMBINE_MAX}. It's in Progress.`);
  if (!sid) {
    Sfx.triad();
    Haptic.win();
    return;
  }
  clockStop();
  state.cbDraft = null; // the next Combine day starts with empty boxes
  finishSession(sid);
}

/** The Save button. It ends the workout, so a missed box is pointed out first. */
function trySaving(button) {
  if (Date.now() - savedAt < DOUBLE_TAP_MS) return;
  const sid = combineSession();
  const results = Object.values(currentScore().vals);
  const blank = results.filter(result => result == null || isNaN(result)).length;
  if (sid && blank === results.length) toast('Type your scores first');
  else if (sid && blank) confirmTap(button, `${blank} blank, 0 pts. Save?`, () => saveScore(sid));
  else saveScore(sid);
}

const BUTTONS = {
  cbSave: trySaving,
  /** Empties the score card, after a second tap. */
  cbClear: button =>
    confirmTap(button, 'Tap again', () => {
      state.cbDraft = null;
      save();
      render();
    }),
  /** Starts or pauses the clock. */
  clkStart: () => {
    Sfx.click();
    Haptic.tap();
    clockToggle();
  },
  /** Puts the clock back to zero, after a second tap. */
  clkReset: button => confirmTap(button, 'Tap again', clockReset),
};

/** Handles a tap on any button of the screen. */
function onTap(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const { br: bracket } = button.dataset;
  if (bracket) {
    state.settings.bracket = bracket;
    save();
    render();
  } else BUTTONS[button.id]?.(button);
}

/** Makes the controls of #combine work. */
export function wireCombine() {
  const view = $('#view');
  underTopBar($('#clkCard'));
  showPoints();
  resumeClock();
  view.addEventListener('input', ({ target: box }) => {
    if (box.dataset.cb) keepTyped(box.dataset.cb, box.value);
  });
  // number pads have no colon: 320 becomes 3:20 when the box is left
  view.addEventListener('change', ({ target: box }) => {
    if (box.dataset.time === undefined) return;
    const seconds = parseTime(box.value);
    if (!(seconds > 0)) return;
    box.value = mmss(seconds);
    keepTyped(box.dataset.cb, box.value);
  });
  view.addEventListener('click', onTap);
}
