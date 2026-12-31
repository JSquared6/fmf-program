import { esc } from '../lib/dom.js';
import { mmss } from '../lib/time.js';
import { cfgSummary } from '../program/timer-config.js';
import { state } from '../store/state.js';
import { sheetHead } from '../ui/sheet.js';

/** The timer's sheet. clock-face.js fills in the numbers. */
export function clockSheetHTML() {
  const { label, cfg } = state.bt;
  return `${sheetHead(label, 'Hide')}
  <div class="bt" id="btSheetBox" data-k="work">
    <div class="eyebrow" id="btSeg">Ready</div>
    <div class="bt-big" id="btBig" aria-live="off">0:00</div>
    <div class="bt-fill"><span id="btFill"></span></div>
    <div class="row bt-sub"><span id="btTotal">Total 0:00</span><span class="spacer"></span><span id="btNext"></span></div>
  </div>
  <div class="bt-btns"><button class="btn primary" id="btPlay">Start</button><button class="btn" id="btLap" hidden>Finish rep</button></div>
  <div class="bt-btns"><button class="btn small" id="btSkip">Skip segment</button><button class="btn small" id="btReset">Reset</button><button class="btn small" id="btEnd">Close timer</button></div>
  <p class="muted m0 fs13">${esc(cfgSummary(cfg))} Keeps running if you lock the phone or leave this screen. Tap the bar at the top to come back.</p>
  <ol class="bt-laps" id="btLaps"></ol>
  <details class="card"><summary><b>Change the timer</b></summary>${timerEditor(cfg)}</details>`;
}

const TIMER_TYPES = {
  up: 'Stopwatch',
  down: 'Countdown',
  every: 'Every X',
  int: 'Work/Rest',
};

/** Which field of a setup the Time box holds, by mode. */
const TIME_FIELD = { every: 'every', int: 'work', up: 'cap' };

/** The form that changes the timer. */
function timerEditor(cfg) {
  /** A time of this timer, or the usual one when it isn't set. */
  const seconds = (field, otherwise) => esc(cfg[field] != null ? mmss(cfg[field]) : otherwise);
  const buttons = Object.entries(TIMER_TYPES).map(
    ([mode, name]) =>
      `<button type="button" data-m="${mode}" aria-pressed="${cfg.mode === mode}">${name}</button>`,
  );
  const rounds = (cfg.mode === 'laps' ? cfg.reps : cfg.rounds) ?? 1;
  return `<div class="stack mt8" id="btEdit">
    <div class="seg4" role="group" aria-label="Timer type">${buttons.join('')}</div>
    <div class="grid3">
      <label class="f">Time (m:ss)<input data-e="time" inputmode="numeric" value="${seconds(TIME_FIELD[cfg.mode] || 'secs', '1:00')}" placeholder="1:00"></label>
      <label class="f">Rest (m:ss)<input data-e="rest" inputmode="numeric" value="${seconds('rest', '0:00')}" placeholder="0:00"></label>
      <label class="f">Rounds<input data-e="rounds" type="number" min="1" max="99" inputmode="numeric" value="${esc(rounds)}"></label>
    </div>
    <button type="button" class="btn wide" id="btApply">Use this timer</button>
  </div>`;
}
