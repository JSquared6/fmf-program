import { Haptic, Sfx, beep } from '../device/sound.js';
import { Awake } from '../device/wake-lock.js';
import { today } from '../lib/dates.js';
import { esc } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { own } from '../lib/objects.js';
import { SECOND_MS, mmss } from '../lib/time.js';
import { buildSegs, cfgSummary, cleanCfg } from '../program/timer-config.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';
import { render, route } from '../ui/router.js';
import { sheet } from '../ui/sheet.js';
import { drawClock } from './clock-face.js';
import { clockSheetHTML } from './clock-sheet-html.js';
import { segmentSeconds, totalSeconds } from './clock-time.js';

/* The workout timer: stopwatch, countdown, rounds, intervals and reps. A setup (program/timer-config.js) becomes a list of
   stretches, and the timer walks through them. What runs is in state.bt, see RunningTimer in clock-time.js. */

const TICK_MS = 200;

/** Notes how long the current stretch took and moves to the next one. After the last one, the timer is done. */
function nextSegment(timer, seconds) {
  timer.laps[timer.i] = seconds;
  timer.i++;
  timer.segAcc = 0;
  timer.done = timer.i >= timer.segs.length;
  if (timer.done) timer.segStart = null;
}

/** Fills in the set the timer was started from: checked, with its time when that is logged. */
function fillInSet({ hold: { sid, key, k: index, name, chk: isCheckOnly }, cfg }) {
  const log = (state.logs[sid] = own(state.logs, sid)
    ? state.logs[sid]
    : { _names: {}, _date: today() });
  log._names = log._names || {};
  log._names[key] = name;
  const sets = (log[key] = log[key] || []);
  for (let i = 0; i < index; i++) if (!sets[i]) sets[i] = {};
  const time = isCheckOnly ? {} : { t: cfg.secs || cfg.work || Math.round(totalSeconds()) };
  sets[index] = { ...sets[index], ...time, ok: true, at: Date.now() };
  save();
  if (route.name === 's' || route.name === 'my') render();
}

export const Clock = {
  /** The interval that keeps the timer moving. */
  tick: null,

  /**
   * Sets up a timer and opens its sheet. It starts running with play().
   * @param {import('../program/timer-config.js').TimerConfig} setup
   * @param {string} [label]
   * @param {import('./clock-time.js').RunningTimer['hold']} [hold] the set to fill in at the end
   */
  start(setup, label, hold) {
    const cfg = cleanCfg(setup);
    if (!cfg) return;
    state.bt = {
      label: (typeof label === 'string' && label) || cfg.label || 'Timer',
      cfg,
      segs: buildSegs(cfg),
      i: 0,
      segStart: null,
      segAcc: 0,
      startedAt: null,
      laps: [],
      done: false,
      hold: hold || null,
    };
    Awake.off('stopwatch'); // it may take the place of a timer that was running
    save();
    Clock.open();
  },

  /** True while time passes. */
  running: () => !!(state.bt && state.bt.segStart),
  segElapsed: segmentSeconds,
  total: totalSeconds,
  draw: drawClock,

  /** Starts, pauses or goes on. */
  play() {
    const { bt: timer } = state;
    if (!timer || timer.done) return;
    const now = Date.now();
    if (timer.segStart) {
      timer.segAcc = Math.max(0, timer.segAcc + now - timer.segStart); // the phone's clock may have been set back
      timer.segStart = null;
      Awake.off('stopwatch');
    } else {
      timer.segStart = now;
      if (!timer.startedAt) timer.startedAt = now;
      Awake.on('stopwatch');
      beep();
    }
    save();
    Clock.ensure();
    Clock.draw();
  },

  /** Moves past every stretch whose time is over. After a gap (a locked phone) the overflow carries on, so nothing drifts. */
  advance() {
    const { bt: timer } = state;
    if (!timer || timer.done || !timer.segStart) return;
    let hasMoved = false;
    while (timer.segStart) {
      const length = timer.segs[timer.i]?.d;
      const elapsed = (timer.segAcc + Date.now() - timer.segStart) / SECOND_MS;
      if (length == null || elapsed < length) break;
      nextSegment(timer, length);
      if (!timer.done) timer.segStart = Date.now() - (elapsed - length) * SECOND_MS;
      hasMoved = true;
    }
    if (!hasMoved) return;
    save();
    if (!document.hidden) beep();
    if (timer.done) Clock.finish();
  },

  /** Ends a stretch without a set length: a run rep, or the stopwatch. */
  lap() {
    const { bt: timer } = state;
    if (!timer || timer.done || !timer.segStart || timer.segs[timer.i]?.d != null) return;
    nextSegment(timer, Math.round(segmentSeconds()));
    if (!timer.done) timer.segStart = Date.now();
    save();
    if (timer.done) {
      Clock.finish();
      return;
    }
    beep();
    Clock.draw();
  },

  /** Skips to the next stretch, running or paused. */
  skip() {
    const { bt: timer } = state;
    if (!timer || timer.done) return;
    nextSegment(timer, Math.round(segmentSeconds()));
    if (timer.segStart) timer.segStart = Date.now();
    save();
    if (timer.done) Clock.finish();
    else Clock.draw();
  },

  /** The end: a sound, a message, and the set it was started from. */
  finish() {
    const { bt: timer } = state;
    Sfx.triad();
    Haptic.win();
    Awake.off('stopwatch');
    toast(`${timer.label}: done in ${mmss(totalSeconds())}`);
    if (timer.hold) fillInSet(timer);
    Clock.draw();
  },

  /** Back to the start, not running. */
  reset() {
    if (!state.bt) return;
    Object.assign(state.bt, {
      i: 0,
      segStart: null,
      segAcc: 0,
      startedAt: null,
      laps: [],
      done: false,
    });
    save();
    Awake.off('stopwatch');
    Clock.draw();
  },

  /** Puts the timer away. */
  close() {
    state.bt = null;
    save();
    Awake.off('stopwatch');
    clearInterval(Clock.tick);
    Clock.tick = null;
    Clock.draw();
  },

  /** Makes sure the timer keeps moving. */
  ensure() {
    if (Clock.tick) return;
    Clock.tick = setInterval(() => {
      Clock.advance();
      Clock.draw();
    }, TICK_MS);
  },

  /** Opens the timer's sheet. */
  open() {
    Clock.ensure();
    sheet(clockSheetHTML());
    Clock.draw();
  },
};

/* A locked phone freezes the tick: the bar snaps to the true time the moment the app is back. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !state.bt) return;
  Clock.advance();
  Clock.draw();
});

/** The button next to timed work that opens a timer; timer-sheet.js handles the tap. */
export function timerBtn(cfg, label, hold = null) {
  if (!cfg) return '';
  return `<button class="timer-btn" data-timer='${esc(JSON.stringify({ cfg, label, hold }))}' aria-label="Open the timer: ${esc(cfgSummary(cfg))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(label)}</span></button>`;
}
