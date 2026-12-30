import { beep } from '../../device/sound.js';
import { Awake } from '../../device/wake-lock.js';
import { $, $$ } from '../../lib/dom.js';
import { mmss } from '../../lib/time.js';
import { CB } from '../../program/combine.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';

// The clock stores its start time in state, so it keeps true time through a screen lock, a tab switch, or a refresh.
export const clk = { timer: null, last: -1 };

export const clkElapsed = () =>
  (state.clock.acc || 0) + (state.clock.start ? (Date.now() - state.clock.start) / 1000 : 0);

export function clockDraw() {
  if (!$('#clkTime')) return;
  const t = Math.min(clkElapsed(), 2700);
  $('#clkTime').textContent = mmss(t).padStart(5, '0');
  const bi = CB.BLOCKS.findIndex(b => t >= b.at && t < b.at + b.len);
  const running = state.clock.start !== null || state.clock.acc > 0;
  $('#clkCard').classList.toggle('pinned', running && t < 2700); // stays in sight above the score boxes while the test is on (v1.32.0)
  $$('#cbTimeline tr[data-b]').forEach(r =>
    r.classList.toggle('now', running && +r.dataset.b === bi),
  );
  if (t >= 2700) {
    $('#clkBlock').textContent = 'Done';
    $('#clkEvent').textContent = 'End of test';
    $('#clkLeft').textContent = '';
    $('#clkBar').style.width = '100%';
    $('#clkStart').textContent = 'Start';
    if (clk.last !== 99) {
      clk.last = 99;
      beep();
    }
    clockStop();
    return;
  }
  if (!running) {
    $('#clkBlock').textContent = 'Ready';
    $('#clkEvent').textContent = 'Start the 10:00 warm-up';
    $('#clkLeft').textContent = '';
    $('#clkBar').style.width = '0';
    $('#clkStart').textContent = 'Start';
    return;
  }
  const b = CB.BLOCKS[bi],
    nx = CB.BLOCKS[bi + 1];
  $('#clkBlock').textContent = b.name + (bi > 0 ? ' · open, start when ready' : '');
  $('#clkEvent').textContent = b.ev;
  $('#clkLeft').textContent =
    `Closes in ${mmss(b.at + b.len - t)}${nx ? ' · Next: ' + nx.ev : ' · Final run must finish by 45:00'}`;
  $('#clkBar').style.width = ((t - b.at) / b.len) * 100 + '%';
  $('#clkStart').textContent = state.clock.start !== null ? 'Pause' : 'Resume';
  if (bi !== clk.last) {
    if (clk.last >= 0) beep();
    clk.last = bi;
  }
}

export function clockToggle() {
  if (state.clock.start !== null) {
    clockStop();
    clockDraw();
    return;
  }
  if (clkElapsed() >= 2700) {
    state.clock = { start: null, acc: 0 };
    clk.last = -1;
  }
  state.clock.start = Date.now();
  save();
  clockRun();
  Awake.on('combine');
  clockDraw();
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && clk.timer) clockDraw();
}); // snap to the true time after a locked screen

export function clockRun() {
  clearInterval(clk.timer);
  clk.timer = setInterval(clockDraw, 250);
}

/** Stops the once-a-moment redraw; the clock itself keeps its time. */
export function stopClockTicks() {
  clearInterval(clk.timer);
  clk.timer = null;
}

export function clockStop() {
  if (state.clock.start !== null) {
    state.clock.acc = clkElapsed();
    state.clock.start = null;
    save();
  }
  clearInterval(clk.timer);
  clk.timer = null;
  Awake.off('combine');
}

export function clockReset() {
  clockStop();
  state.clock = { start: null, acc: 0 };
  clk.last = -1;
  save();
  clockDraw();
}
