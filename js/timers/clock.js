import { Haptic, Sfx, beep } from '../device/sound.js';
import { Awake } from '../device/wake-lock.js';
import { today } from '../lib/dates.js';
import { $, esc } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { own } from '../lib/objects.js';
import { mmss } from '../lib/time.js';
import { buildSegs, cfgSummary, cleanCfg } from '../program/timer-config.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';
import { clockSheetHTML } from './clock-sheet-html.js';
import { render, route } from '../ui/router.js';
import { sheet } from '../ui/sheet.js';

export const Clock = {
  tick: null,
  lastBeep: '',
  // S.bt = { label, cfg, segs, i, segStart (ms) | null when paused, segAcc (ms before pause), startedAt, laps: [], done, hold }
  start(cfg, label, hold) {
    cfg = cleanCfg(cfg);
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
    save();
    Clock.open();
  },
  running: () => !!(state.bt && state.bt.segStart),
  // never negative, even if the phone's clock is set back mid-timer
  segElapsed: () =>
    state.bt
      ? Math.max(0, state.bt.segAcc + (state.bt.segStart ? Date.now() - state.bt.segStart : 0)) /
        1000
      : 0,
  total() {
    if (!state.bt) return 0;
    let t = 0;
    for (let k = 0; k < state.bt.i; k++)
      t += state.bt.laps[k] != null ? state.bt.laps[k] : state.bt.segs[k].d || 0;
    return t + Clock.segElapsed();
  },
  play() {
    const b = state.bt;
    if (!b || b.done) return;
    if (b.segStart) {
      b.segAcc = Math.max(0, b.segAcc + Date.now() - b.segStart);
      b.segStart = null;
      Awake.off('stopwatch');
    } // clock set back: never negative
    else {
      b.segStart = Date.now();
      if (!b.startedAt) b.startedAt = Date.now();
      Awake.on('stopwatch');
      beep();
    }
    save();
    Clock.ensure();
    Clock.draw();
  },
  // advance past finished fixed-length segments. Works after any gap (locked screen), carrying the overflow so nothing drifts.
  advance() {
    const b = state.bt;
    if (!b || b.done || !b.segStart) return;
    let moved = false;
    for (;;) {
      const sg = b.segs[b.i];
      if (!sg || sg.d == null) break;
      const el = (b.segAcc + Date.now() - b.segStart) / 1000;
      if (el < sg.d) break;
      const over = (el - sg.d) * 1000;
      b.laps[b.i] = sg.d;
      b.i++;
      moved = true;
      if (b.i >= b.segs.length) {
        b.done = true;
        b.segStart = null;
        b.segAcc = 0;
        break;
      }
      b.segAcc = 0;
      b.segStart = Date.now() - over;
    }
    if (moved) {
      save();
      if (!document.hidden) beep();
      if (b.done) Clock.finish();
    }
  },
  lap() {
    // ends an open-ended segment (a run rep or a stopwatch)
    const b = state.bt;
    if (!b || b.done) return;
    const sg = b.segs[b.i];
    if (!sg || sg.d != null) return;
    if (!b.segStart) return;
    b.laps[b.i] = Math.round(Clock.segElapsed());
    b.i++;
    if (b.i >= b.segs.length) {
      b.done = true;
      b.segStart = null;
      b.segAcc = 0;
      save();
      Clock.finish();
      return;
    }
    b.segAcc = 0;
    b.segStart = Date.now();
    save();
    beep();
    Clock.draw();
  },
  skip() {
    const b = state.bt;
    if (!b || b.done) return;
    const sg = b.segs[b.i];
    b.laps[b.i] = Math.round(Clock.segElapsed());
    b.i++;
    if (b.i >= b.segs.length) {
      b.done = true;
      b.segStart = null;
      save();
      Clock.finish();
      return;
    }
    b.segAcc = 0;
    b.segStart = b.segStart ? Date.now() : null;
    save();
    Clock.draw();
  },
  finish() {
    const b = state.bt;
    Sfx.triad();
    Haptic.win();
    Awake.off('stopwatch');
    toast(`${b.label}: done in ${mmss(Clock.total())}`);
    // a hold timer fills in the set it was started from
    if (b.hold) {
      const { sid, key, k } = b.hold;
      const o = (state.logs[sid] = own(state.logs, sid)
        ? state.logs[sid]
        : { _names: {}, _date: today() });
      o._names = o._names || {};
      o._names[key] = b.hold.name;
      const arr = (o[key] = o[key] || []);
      for (let i = 0; i < k; i++) if (!arr[i]) arr[i] = {};
      arr[k] = Object.assign(
        {},
        arr[k],
        b.hold.chk ? {} : { t: b.cfg.secs || b.cfg.work || Math.round(Clock.total()) },
        { ok: true, at: Date.now() },
      );
      save();
      if (route.name === 's' || route.name === 'my') render();
    }
    Clock.draw();
  },
  reset() {
    if (!state.bt) return;
    state.bt = Object.assign(state.bt, {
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
  close() {
    state.bt = null;
    save();
    Awake.off('stopwatch');
    clearInterval(Clock.tick);
    Clock.tick = null;
    Clock.draw();
  },
  ensure() {
    if (!Clock.tick)
      Clock.tick = setInterval(() => {
        Clock.advance();
        Clock.draw();
      }, 200);
  },
  open() {
    Clock.ensure();
    sheet(clockSheetHTML());
    Clock.draw();
  },
  draw() {
    const b = state.bt,
      bar = $('#btBar');
    if (!b) {
      if (bar) bar.hidden = true;
      document.body.classList.remove('timing');
      return;
    }
    const sg = b.segs[Math.min(b.i, b.segs.length - 1)],
      el = Clock.segElapsed();
    const shown = b.done
      ? mmss(Clock.total())
      : sg.d != null
        ? mmss(Math.max(0, Math.ceil(sg.d - el)))
        : mmss(Math.floor(el));
    // last-3-seconds pips on fixed segments
    if (!b.done && b.segStart && sg.d != null) {
      const left = Math.ceil(sg.d - el);
      const key = b.i + ':' + left;
      if (left <= 3 && left >= 1 && Clock.lastBeep !== key) {
        Clock.lastBeep = key;
        if (!document.hidden) pip();
      }
    }
    if (sg.cap && !b.done && el >= sg.cap && Clock.lastBeep !== 'cap' + b.i) {
      Clock.lastBeep = 'cap' + b.i;
      beep();
      toast('Time cap reached');
    }
    const status = b.done
      ? 'Done'
      : !b.startedAt
        ? 'Ready'
        : b.segStart
          ? sg.n
          : 'Paused · ' + sg.n;
    if (bar) {
      bar.hidden = false;
      document.body.classList.add('timing');
      $('#btLbl').textContent = b.label;
      $('#btTime').textContent = shown;
      $('#btState').textContent = status;
      bar.dataset.k = b.done ? 'done' : sg.k;
      // play/pause and stop right on the bar, so the timer can be run without opening it
      const pb = $('#btBarPlay'),
        run = !!b.segStart;
      pb.dataset.run = run;
      pb.disabled = b.done;
      pb.setAttribute(
        'aria-label',
        b.done ? 'Timer finished' : run ? 'Pause' : b.startedAt ? 'Resume' : 'Start',
      );
    }
    const big = $('#btBig');
    if (!big) return;
    big.textContent = shown;
    $('#btSeg').textContent = status;
    $('#btSheetBox').dataset.k = b.done ? 'done' : sg.k;
    $('#btTotal').textContent = `Total ${mmss(Clock.total())}`;
    const nx = b.segs[b.i + 1];
    $('#btNext').textContent = b.done
      ? ''
      : nx
        ? `Next: ${nx.n}${nx.d ? ' · ' + mmss(nx.d) : ''}`
        : 'Last one';
    const fill = $('#btFill');
    if (fill) fill.style.width = (b.done ? 100 : sg.d ? Math.min(100, (el / sg.d) * 100) : 0) + '%';
    $('#btPlay').textContent = b.done
      ? 'Done'
      : b.segStart
        ? 'Pause'
        : b.startedAt
          ? 'Resume'
          : 'Start';
    $('#btPlay').disabled = b.done;
    $('#btLap').hidden = !(sg.d == null && !b.done);
    $('#btLap').textContent = b.cfg.mode === 'laps' ? 'Finish rep' : 'Stop';
    const laps = b.laps
      .map((v, k) => ({ v, s: b.segs[k] }))
      .filter(x => x.v != null && (x.s.k === 'up' || b.cfg.mode === 'every'));
    $('#btLaps').innerHTML = laps.length
      ? laps.map(x => `<li><span>${esc(x.s.n)}</span><b>${mmss(x.v)}</b></li>`).join('')
      : '';
  },
};

// A locked phone freezes the tick. Times come from stored timestamps, so the bar snaps to the true time the moment the app is back.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.bt) {
    Clock.advance();
    Clock.draw();
  }
});

function pip() {
  Sfx.tone(660, 0.12, 0.1);
  Haptic.buzz(60);
} // countdown pips in the last 3 seconds of a segment

// Buttons the session and library screens put next to timed work.
export function timerBtn(cfg, label, hold) {
  if (!cfg) return '';
  return `<button class="timer-btn" data-timer='${esc(JSON.stringify({ cfg, label, hold: hold || null }))}' aria-label="Open the timer: ${esc(cfgSummary(cfg))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(label)}</span></button>`;
}
