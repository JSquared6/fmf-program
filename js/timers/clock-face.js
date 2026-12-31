import { beep, pip } from '../device/sound.js';
import { $, esc } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { mmss } from '../lib/time.js';
import { state } from '../store/state.js';
import { segmentSeconds, totalSeconds } from './clock-time.js';

/* What the workout timer shows, in the bar at the top and in its sheet, and the sounds that go with it. */

const PERCENT = 100;
const COUNT_IN = 3; // a pip at each of the last 3 seconds

/** The last pip or cap that sounded, so a redraw doesn't repeat it. */
let lastSignal = '';

/** The time on the face: the total at the end, else what's left of a stretch, or how long a stopwatch has run. */
function shownTime(timer, segment, elapsed) {
  if (timer.done) return mmss(totalSeconds());
  if (segment.d == null) return mmss(Math.floor(elapsed));
  return mmss(Math.max(0, Math.ceil(segment.d - elapsed)));
}

/** The line above the time: ready, paused, done, or what is going on. */
function statusOf(timer, segment) {
  if (timer.done) return 'Done';
  if (!timer.startedAt) return 'Ready';
  return timer.segStart ? segment.n : `Paused · ${segment.n}`;
}

/** What the play button does next. */
function playAction(timer) {
  if (timer.segStart) return 'Pause';
  return timer.startedAt ? 'Resume' : 'Start';
}

/** Pips in the last seconds of a stretch, and a beep at a stopwatch's time cap. */
function playSignals(timer, segment, elapsed) {
  if (timer.done) return;
  if (timer.segStart && segment.d != null) {
    const left = Math.ceil(segment.d - elapsed);
    const signal = `${timer.i}:${left}`;
    if (left >= 1 && left <= COUNT_IN && signal !== lastSignal) {
      lastSignal = signal;
      if (!document.hidden) pip();
    }
  }
  const capSignal = `cap${timer.i}`;
  if (segment.cap && elapsed >= segment.cap && lastSignal !== capSignal) {
    lastSignal = capSignal;
    beep();
    toast('Time cap reached');
  }
}

/** The bar at the top, with play, pause and stop, so the timer runs without opening its sheet. */
function drawBar(timer, segment, time) {
  const bar = $('#btBar');
  if (!bar) return;
  bar.hidden = false;
  document.body.classList.add('timing');
  $('#btLbl').textContent = timer.label;
  $('#btTime').textContent = time;
  $('#btState').textContent = statusOf(timer, segment);
  bar.dataset.k = timer.done ? 'done' : segment.k;
  const play = $('#btBarPlay');
  play.dataset.run = !!timer.segStart;
  play.disabled = timer.done;
  play.setAttribute('aria-label', timer.done ? 'Timer finished' : playAction(timer));
}

/** How much of the current stretch is over, in percent. A stopwatch has no end, so it stays empty. */
function filledPercent(timer, segment, elapsed) {
  if (timer.done) return PERCENT;
  return segment.d ? Math.min(1, elapsed / segment.d) * PERCENT : 0;
}

/** What comes after this part. */
function nextText(timer) {
  if (timer.done) return '';
  const next = timer.segs[timer.i + 1];
  if (!next) return 'Last one';
  return `Next: ${next.n}${next.d ? ` · ${mmss(next.d)}` : ''}`;
}

/** The finished reps or rounds worth reading back. */
const lapsHTML = timer =>
  timer.laps
    .map((seconds, i) => ({ seconds, segment: timer.segs[i] }))
    .filter(({ seconds, segment }) => {
      const isWorthIt = segment.k === 'up' || timer.cfg.mode === 'every';
      return seconds != null && isWorthIt;
    })
    .map(({ seconds, segment }) => `<li><span>${esc(segment.n)}</span><b>${mmss(seconds)}</b></li>`)
    .join('');

/** The sheet, when it's open. */
function drawSheet(timer, segment, elapsed, time) {
  if (!$('#btBig')) return;
  $('#btBig').textContent = time;
  $('#btSeg').textContent = statusOf(timer, segment);
  $('#btSheetBox').dataset.k = timer.done ? 'done' : segment.k;
  $('#btTotal').textContent = `Total ${mmss(totalSeconds())}`;
  $('#btNext').textContent = nextText(timer);
  $('#btFill').style.width = `${filledPercent(timer, segment, elapsed)}%`;
  $('#btPlay').textContent = timer.done ? 'Done' : playAction(timer);
  $('#btPlay').disabled = timer.done;
  $('#btLap').hidden = timer.done || segment.d != null;
  $('#btLap').textContent = timer.cfg.mode === 'laps' ? 'Finish rep' : 'Stop';
  $('#btLaps').innerHTML = lapsHTML(timer);
}

/** Redraws the timer everywhere it shows, and hides the bar when there is no timer. */
export function drawClock() {
  const { bt: timer } = state;
  if (!timer) {
    const bar = $('#btBar');
    if (bar) bar.hidden = true;
    document.body.classList.remove('timing');
    return;
  }
  const segment = timer.segs[Math.min(timer.i, timer.segs.length - 1)];
  const elapsed = segmentSeconds();
  const time = shownTime(timer, segment, elapsed);
  playSignals(timer, segment, elapsed);
  drawBar(timer, segment, time);
  drawSheet(timer, segment, elapsed, time);
}
