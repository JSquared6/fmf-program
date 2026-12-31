import { beep } from '../../device/sound.js';
import { Awake } from '../../device/wake-lock.js';
import { $, $$ } from '../../lib/dom.js';
import { mmss, SECOND_MS } from '../../lib/time.js';
import { blockAt, CB, COMBINE_SECONDS } from '../../program/combine.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
/* The 45-minute clock of the Phantoms Combine. It keeps its start time in `state`, so it stays right through a locked screen, a
   switch to another app, or a reload. */

const REDRAW_MS = 250;
const CLOCK_LETTERS = 5; // "00:00"
const NOT_STARTED = -1;
const ENDED = CB.BLOCKS.length;

let ticking = null;
let lastBlock = NOT_STARTED; // the block last drawn, to beep when the next one opens

/** Seconds on the clock, without the pauses. */
export function clkElapsed() {
  const { acc: before, start } = state.clock;
  return (before || 0) + (start ? (Date.now() - start) / SECOND_MS : 0);
}

/** True while the Combine's clock runs. */
const isTicking = () => state.clock.start !== null;

/**
 * Puts words and the bar in the clock card.
 * @param {{ block: string, event: string, left?: string, share: number, button: string }} texts share: how far the block is,
 *   0 to 1
 */
function showClock({ block, event, left = '', share, button }) {
  $('#clkBlock').textContent = block;
  $('#clkEvent').textContent = event;
  $('#clkLeft').textContent = left;
  $('#clkBar').style.width = share ? `${share * 100}%` : '0';
  $('#clkStart').textContent = button;
}

/** Beeps when a new block has opened since the last drawing. */
function announce(block) {
  if (block === lastBlock) return;
  if (lastBlock !== NOT_STARTED || block === ENDED) beep();
  lastBlock = block;
}

/** Shows the open event, the time left in it, and what comes next. */
function showBlock(index, elapsed) {
  const { at, len, name, ev: event } = CB.BLOCKS[index];
  const next = CB.BLOCKS[index + 1];
  const after = next ? `Next: ${next.ev}` : 'Final run must finish by 45:00';
  showClock({
    block: name + (index > 0 ? ' · open, start when ready' : ''),
    event,
    left: `Closes in ${mmss(at + len - elapsed)} · ${after}`,
    share: (elapsed - at) / len,
    button: isTicking() ? 'Pause' : 'Resume',
  });
}

/** Draws the clock, when its screen is open. */
export function clockDraw() {
  if (!$('#clkTime')) return;
  const elapsed = Math.min(clkElapsed(), COMBINE_SECONDS);
  const isOver = elapsed >= COMBINE_SECONDS;
  const hasStarted = isTicking() || state.clock.acc > 0;
  const block = blockAt(elapsed);
  $('#clkTime').textContent = mmss(elapsed).padStart(CLOCK_LETTERS, '0');
  $('#clkCard').classList.toggle('pinned', hasStarted && !isOver); // in sight above the score boxes while the test is on
  $$('#cbTimeline tr[data-b]').forEach(row =>
    row.classList.toggle('now', hasStarted && +row.dataset.b === block),
  );
  if (isOver) {
    showClock({ block: 'Done', event: 'End of test', share: 1, button: 'Start' });
    announce(ENDED);
    clockStop();
  } else if (hasStarted) {
    showBlock(block, elapsed);
    announce(block);
  } else showClock({ block: 'Ready', event: 'Start the 10:00 warm-up', share: 0, button: 'Start' });
}

/** Starts drawing the clock, and keeps the screen on. */
function clockRun() {
  clearInterval(ticking);
  ticking = setInterval(clockDraw, REDRAW_MS);
  Awake.on('combine');
}

/** Called when the screen opens: a clock that is running goes on, without a beep for the blocks already passed. */
export function resumeClock() {
  if (isTicking()) {
    lastBlock = blockAt(clkElapsed());
    clockRun();
  }
  clockDraw();
}

/** Stops the clock and puts it back to zero. */
function setToZero() {
  state.clock = { start: null, acc: 0 };
  lastBlock = NOT_STARTED;
}

/** Start, pause and resume. After the end it starts again from 0. */
export function clockToggle() {
  if (isTicking()) {
    clockStop();
    clockDraw();
    return;
  }
  if (clkElapsed() >= COMBINE_SECONDS) setToZero();
  state.clock.start = Date.now();
  save();
  clockRun();
  clockDraw();
}

/** Stops the redrawing; the clock itself keeps its time. */
export function stopClockTicks() {
  clearInterval(ticking);
  ticking = null;
}

/** Pauses the clock. */
export function clockStop() {
  if (isTicking()) {
    state.clock.acc = clkElapsed();
    state.clock.start = null;
    save();
  }
  stopClockTicks();
  Awake.off('combine');
}

/** Back to 00:00. */
export function clockReset() {
  clockStop();
  setToZero();
  save();
  clockDraw();
}

/* Back from a locked screen: jump to the right time at once. */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ticking) clockDraw();
});
