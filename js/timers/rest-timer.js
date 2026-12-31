import { Haptic, Sfx } from '../device/sound.js';
import { Awake } from '../device/wake-lock.js';
import { $ } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE, SECOND_MS, mmss } from '../lib/time.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';

/* The rest between sets: a countdown in a bar at the bottom of the screen. state.timer holds when it ends, not how much is
   left, so a locked phone or a reload can't slow it down. */

const SHORTEST_SECONDS = 5;
const LONGEST_SECONDS = 4 * SECONDS_PER_HOUR; // more isn't a rest but a typo, like "60000 s" in a custom workout
const REDRAW_MS = 250;
const PERCENT = 100;
const NO_NAME = 'Rest'; // the label when the bar doesn't name the next set

/** Shows or hides the rest bar. */
function showBar(isResting) {
  const bar = $('#restBar');
  if (bar) bar.hidden = !isResting;
  document.body.classList.toggle('resting', isResting);
}

export const Rest = {
  /** The interval that redraws the bar. */
  tick: null,
  /** The set whose ✓ started this rest, { set, end }: unchecking it cancels the rest. Not saved. */
  by: null,

  /**
   * A written rest in seconds: "2 min", "90 s", "1:30", or the first number of "60–90 s". Null when there is none.
   * @param {string} text
   */
  parse(text) {
    const written = String(text || '').toLowerCase();
    const clock = written.match(/(\d+):(\d{2})/);
    const spoken = written.match(/(\d+(?:\.\d+)?)\s*(?:[–-]\s*\d+(?:\.\d+)?\s*)?(min|s\b|sec)/);
    let seconds = null;
    if (clock) seconds = +clock[1] * SECONDS_PER_MINUTE + +clock[2];
    else if (spoken)
      seconds = Math.round(+spoken[1] * (spoken[2] === 'min' ? SECONDS_PER_MINUTE : 1));
    return seconds != null && seconds <= LONGEST_SECONDS ? seconds : null;
  },

  /** Starts a rest. @param {number|null} seconds @param {string} [label] what comes after it */
  start(seconds, label) {
    Rest.by = null;
    if (!seconds || seconds < SHORTEST_SECONDS) return;
    state.timer = {
      end: Date.now() + seconds * SECOND_MS,
      total: seconds,
      label: label || NO_NAME,
    };
    save();
    Rest.ensure();
    Rest.draw();
  },

  /** Makes the rest longer, or shorter with a negative number of seconds. */
  add(seconds) {
    if (!state.timer) return;
    state.timer.end += seconds * SECOND_MS;
    state.timer.total = Math.max(SHORTEST_SECONDS, state.timer.total + seconds);
    save();
    Rest.draw();
  },

  /** Stops the rest. @param {boolean} [isSilent] without a message */
  stop(isSilent) {
    state.timer = null;
    save();
    clearInterval(Rest.tick);
    Rest.tick = null;
    showBar(false);
    if (!isSilent) toast('Rest skipped');
  },

  /** Makes sure the bar is being redrawn. */
  ensure() {
    if (!Rest.tick) Rest.tick = setInterval(Rest.draw, REDRAW_MS);
  },

  /** Redraws the bar, and ends the rest when its time is over. */
  draw() {
    if (!$('#restBar')) return;
    const { timer } = state;
    if (!timer) {
      showBar(false);
      return;
    }
    const left = (timer.end - Date.now()) / SECOND_MS;
    if (left <= 0) {
      Rest.stop(true);
      Sfx.chime();
      Haptic.alert();
      toast(`Rest over. ${timer.label === NO_NAME ? 'Next set.' : timer.label}`);
      return;
    }
    showBar(true);
    $('#restTime').textContent = mmss(Math.ceil(left));
    $('#restLbl').textContent = timer.label;
    const share = Math.min(1, left / timer.total);
    $('#restFill').style.width = `${share * PERCENT}%`;
  },
};

$('#restBar').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  Sfx.click();
  Haptic.tap();
  if (button.dataset.rest === 'skip') Rest.stop();
  else Rest.add(+button.dataset.rest);
});

/* A locked phone pauses timers: the bar catches up the moment the screen comes back. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  Rest.draw();
  Awake.reacquire();
});
