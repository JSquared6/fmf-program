import { Haptic } from '../device/sound.js';
import { $, $$ } from '../lib/dom.js';
import { confirmTap, toast } from '../lib/feedback.js';
import { wholeNumberIn } from '../lib/numbers.js';
import { mmss, parseTime } from '../lib/time.js';
import { cleanCfg } from '../program/timer-config.js';
import { state } from '../store/state.js';
import { closeSheet } from '../ui/sheet.js';
import { Clock } from './clock.js';

/* Taps on the workout timer: its sheet, its bar at the top, and the timer buttons next to timed work. */

const MOST_ROUNDS = 99;
const SECOND_TAP_MS = 3000; // how long a button waits for the tap that confirms

/** "Change the timer" as a setup, or null without a time. A stopwatch needs none: its time is a cap. */
function readEditor() {
  /** What is typed in a box of the form. */
  const field = name => $(`#btEdit [data-e=${name}]`).value;
  const mode = $('#btEdit [aria-pressed="true"]')?.dataset.m || 'up';
  const time = parseTime(field('time'), true) || 0;
  const rest = parseTime(field('rest'), true) || 0;
  const rounds = Math.max(1, Math.min(MOST_ROUNDS, wholeNumberIn(field('rounds')) || 1));
  if (mode === 'up') return { mode, cap: time > 0 ? time : null, label: 'Stopwatch' };
  if (!(time > 0)) return null;
  if (mode === 'down') return { mode, secs: time, label: `${mmss(time)} countdown` };
  if (mode === 'every')
    return { mode, every: time, rounds, label: `Every ${mmss(time)} × ${rounds}` };
  const restText = rest ? ` / ${mmss(rest)}` : '';
  return { mode, work: time, rest, rounds, label: `${rounds} × ${mmss(time)}${restText}` };
}

/** What the sheet's buttons do, by id. */
const SHEET_BUTTONS = {
  /** Starts or pauses. */
  btPlay() {
    Haptic.tap();
    Clock.play();
  },
  /** Finishes a rep. */
  btLap() {
    Haptic.tap();
    Clock.lap();
  },
  /** Goes to the next part. */
  btSkip: () => Clock.skip(),
  /** Back to the start, after a second tap. */
  btReset: button => confirmTap(button, 'Tap again to reset', Clock.reset),
  /** Closes the timer, after a second tap. */
  btEnd: button =>
    confirmTap(button, 'Tap again to close', () => {
      Clock.close();
      closeSheet();
    }),
  /** Starts the timer that was typed in. */
  btApply() {
    const setup = readEditor();
    if (setup) Clock.start(setup, state.bt.label);
    else toast('Enter a time');
  },
};

$('#sheet').addEventListener('click', event => {
  const isTimerSheet = state.bt && $('#btBig');
  const button = event.target.closest('button');
  if (!isTimerSheet || !button) return;
  if (button.dataset.m)
    $$('#btEdit [data-m]').forEach(other => other.setAttribute('aria-pressed', other === button));
  else SHEET_BUTTONS[button.id]?.(button);
});

$('#btOpen').addEventListener('click', () => {
  if (state.bt) Clock.open();
});

$('#btBarPlay').addEventListener('click', () => {
  if (state.bt) SHEET_BUTTONS.btPlay();
});

/** True when a timer was started and is not done. */
const isUnderWay = () => !!state.bt?.startedAt && !state.bt.done;

/** Sets the stop button to "tap again", or back. */
function setStopArmed(button, isArmed) {
  if (isArmed) button.dataset.armed = '1';
  else delete button.dataset.armed;
  const label = isArmed ? 'Tap again to stop and close the timer' : 'Stop the timer';
  button.setAttribute('aria-label', label);
}

/* ■ closes the timer. Once time has run it takes a second tap, so a bumped button can't lose a workout's time. */
$('#btBarStop').addEventListener('click', event => {
  const button = event.currentTarget;
  if (!state.bt) return;
  if (isUnderWay() && !button.dataset.armed) {
    setStopArmed(button, true);
    toast('Tap ■ again to stop the timer');
    setTimeout(() => setStopArmed(button, false), SECOND_TAP_MS);
    return;
  }
  setStopArmed(button, false);
  if (isUnderWay()) toast(`${state.bt.label}: stopped at ${mmss(Clock.total())}`);
  Clock.close();
  if ($('#btBig')) closeSheet();
});

/** What a timer button holds, or null when that can't be read. */
function readButton(button) {
  try {
    return JSON.parse(button.dataset.timer);
  } catch {
    return null;
  }
}

/** True when this is the timer that is already open. */
const isSameTimer = (label, cfg) =>
  state.bt.label === label && JSON.stringify(state.bt.cfg) === JSON.stringify(cleanCfg(cfg));

/* A timer button (timerBtn) opens its timer. When another one is running, it takes a second tap to replace it. */
document.addEventListener('click', event => {
  const button = event.target.closest('[data-timer]');
  const timer = button && readButton(button);
  if (!timer) return;
  const label = timer.label || timer.cfg.label;
  if (isUnderWay() && isSameTimer(label, timer.cfg)) {
    Clock.open();
    return;
  }
  if (isUnderWay() && !button.dataset.armed) {
    button.dataset.armed = '1';
    toast('A timer is running. Tap again to replace it.');
    setTimeout(() => delete button.dataset.armed, SECOND_TAP_MS);
    return;
  }
  Clock.start(timer.cfg, label, timer.hold);
});
