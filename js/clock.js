/* FMF Program · Workout timer: countdowns, EMOMs, "every X for Y" clocks, work/rest intervals, run laps with rest,
   and a stopwatch. Reads the workout's own wording to set itself up. Keeps true time through screen lock and refresh. */
'use strict';

/* ---------- reading the workout's wording ---------- */
const WORDNUM = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};
// "2 min 30 s", "90 s", "2:30", "3 min", "1 min 15 s" → seconds
function secsIn(t) {
  t = String(t || '').toLowerCase();
  let m;
  if ((m = t.match(/(\d+)\s*min(?:utes?)?\s*(\d+)\s*s/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/(\d+):(\d{2})/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/(\d+(?:\.\d+)?)\s*min/))) return Math.round(+m[1] * 60);
  if ((m = t.match(/(\d+)\s*(?:s|sec|seconds?)\b/))) return +m[1];
  return null;
}
// Returns a timer setup for a block of workout text, or null when nothing in it is timed.
function detectTimer(text, opts = {}) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const lo = t.toLowerCase();
  let m;
  // Tabatas: "8 rounds of 20 s work and 10 s rest", optional count of Tabatas and rest between
  if ((m = lo.match(/(\d+) rounds? of (\d+) s(?:ec)? work and (\d+) s(?:ec)? rest/))) {
    const sets = (lo.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten) tabatas/) ||
      [])[1];
    const n = sets ? WORDNUM[sets] || +sets : 1,
      between = (lo.match(/rest (\d+) min between/) || [])[1];
    return {
      mode: 'int',
      work: +m[2],
      rest: +m[3],
      rounds: +m[1],
      sets: n,
      between: between ? +between * 60 : 60,
      label: n > 1 ? `${n} Tabatas` : 'Tabata',
    };
  }
  // "30 s on, 30 s off × 4" / "30 s on, 30 s off, 4 rounds"
  if ((m = lo.match(/(\d+) s(?:ec)? on[, /]+(\d+) s(?:ec)? off\D{0,12}(\d+)/)))
    return {
      mode: 'int',
      work: +m[1],
      rest: +m[2],
      rounds: +m[3],
      label: `${m[1]} on / ${m[2]} off`,
    };
  // EMOM
  if (
    (m = lo.match(/every minute on the minute for (\d+) min/)) ||
    (m = lo.match(/\bemom\s*(\d+)/))
  )
    return { mode: 'every', every: 60, rounds: +m[1], label: `EMOM ${m[1]}` };
  // "start a round every 2 min 30 s" / "start one every 30 s, for 10 min" / "every 3 min, for 6 rounds"
  if (
    (m = lo.match(
      /every ((?:\d+\s*min(?:utes?)?\s*\d+\s*s)|(?:\d+:\d{2})|(?:\d+\s*(?:min(?:utes?)?|s(?:ec)?)))/,
    ))
  ) {
    const every = secsIn(m[1]);
    let rounds = null,
      mm;
    if ((mm = lo.match(/for (\d+) rounds/))) rounds = +mm[1];
    else if ((mm = lo.match(/for (\d+) min/))) rounds = Math.round((+mm[1] * 60) / every);
    else if (opts.rounds) rounds = opts.rounds;
    if (every && rounds)
      return { mode: 'every', every, rounds, label: `Every ${mmss(every)} × ${rounds}` };
  }
  // runs and tempo work: "6 × 400m" with a rest → laps; "3 × 5 min" with a rest → work/rest
  if ((m = lo.match(/(\d+) × (\d+(?:\.\d+)?) ?min\b/)) && opts.rest)
    return {
      mode: 'int',
      work: Math.round(+m[2] * 60),
      rest: secsIn(opts.rest) || 120,
      rounds: +m[1],
      label: `${m[1]} × ${m[2]} min`,
    };
  if (
    (m = lo.match(/(\d+) × (\d+ ?(?:m|yd)\b|\d+(?:\.\d+)? mile)/)) &&
    (opts.rest || /interval|repeat|sprints?\b/.test(lo))
  )
    return { mode: 'laps', reps: +m[1], rest: secsIn(opts.rest) || 0, label: `${m[1]} × ${m[2]}` };
  if ((m = lo.match(/(\d+)[- ]min(?:ute)?s? (?:time )?cap/)))
    return { mode: 'up', cap: +m[1] * 60, label: `For time · ${m[1]} min cap` };
  // fixed windows: AMRAP, max reps in N minutes, N-minute tests, grinds
  if (
    (m = lo.match(
      /(\d+)[- ]min(?:ute)?s? amrap|amrap (?:in )?(\d+)|as many (?:rounds|reps) as possible in (\d+) min|max (?:reps|snatches|rounds)[^.]*? in (\d+) min|(\d+)-minute|^(\d+) min, steady/,
    ))
  ) {
    const n = +(m[1] || m[2] || m[3] || m[4] || m[5] || m[6]);
    return { mode: 'down', secs: n * 60, label: `${n}:00 countdown` };
  }
  // "for time" with a cap
  if ((m = lo.match(/(\d+) min cap/)))
    return { mode: 'up', cap: +m[1] * 60, label: `For time · ${m[1]} min cap` };
  if (
    /for time|record your (total )?time|all out|exactly as written in the gut check library/.test(
      lo,
    )
  )
    return { mode: 'up', label: 'Stopwatch' };
  // steady time: "22 min", "60 min", "Walk (20–30 min)"
  if (opts.timeOnly && (m = lo.match(/^(\d+)(?:[–-]\d+)? ?min\b/)))
    return { mode: 'down', secs: +m[1] * 60, label: `${m[1]}:00 countdown` };
  if (opts.distance && /\d+(\.\d+)? ?(mile|miles|m\b|km)/.test(lo))
    return { mode: 'up', label: 'Stopwatch' };
  return null;
}
// What a whole session block should time. Normal strength sets return null (the rest timer covers them).
function blockTimer(b) {
  const parts = [
    b.title,
    b.rounds && String(b.rounds),
    b.rest && String(b.rest),
    b.note,
    ...(b.lines || []),
  ]
    .filter(Boolean)
    .join(' · ');
  if (b.type === 'run') {
    const d = String(b.distance_or_time || '');
    return (
      detectTimer(d, { rest: b.rest, timeOnly: true, distance: true }) || {
        mode: 'up',
        label: 'Stopwatch',
      }
    );
  }
  if (
    b.type === 'superset' ||
    (b.type === 'exercise' && !/clock sets|every|for time|suicide|shuttle/i.test(parts))
  ) {
    // only clocked supersets and circuits get a block timer
    if (!/every|emom|amrap|cap|min, steady|on the minute/i.test(parts)) return null;
  }
  if (['warm_up', 'cool_down', 'mobility_flow'].includes(b.type) || /flow\b/i.test(b.title))
    return null;
  if (/strength check|sets of 3|set of 3|1RM/i.test(b.title)) return null;
  if (b.type === 'test') {
    if (/combine/i.test(b.title)) return null; // the Combine tab has its own 45-minute clock
    if (/1RM|broad jump|pull-ups \(max\)/i.test(b.title)) return null;
    return detectTimer(parts) || { mode: 'up', label: 'Stopwatch' };
  }
  const rounds = parseInt(b.sets || b.rounds) || null;
  return detectTimer(parts, {
    rounds,
    rest: b.rest,
    timeOnly: /walk|ruck|run/i.test(b.title),
    distance: true,
  });
}

/* ---------- the engine: a list of segments, timed from stored timestamps ---------- */
// A timer setup, checked: a known mode, durations of 0 s to 24 h, 1–999 rounds (at most 20 sets, ~8,000 segments).
// Text from a custom workout ("EMOM 999999999") or a damaged backup can't freeze the phone building segments.
// Idempotent and keeps key order, so a saved timer reads back exactly as it was.
const CFG_SECS = ['secs', 'cap', 'every', 'work', 'rest', 'between'],
  CFG_COUNT = ['rounds', 'sets', 'reps'];
function cleanCfg(c) {
  if (!c || typeof c !== 'object' || !['down', 'up', 'every', 'int', 'laps'].includes(c.mode))
    return null;
  const out = {},
    num = v => typeof v === 'number' && isFinite(v);
  for (const k of Object.keys(c)) {
    const v = c[k];
    if (k === 'mode') out.mode = v;
    else if (k === 'label') {
      if (typeof v === 'string') out.label = v;
    } else if (CFG_SECS.includes(k))
      out[k] =
        v == null && k === 'cap' ? null : num(v) ? Math.min(86400, Math.max(0, Math.round(v))) : 0;
    else if (CFG_COUNT.includes(k))
      out[k] = num(v) ? Math.min(k === 'sets' ? 20 : 999, Math.max(1, Math.round(v))) : 1;
  }
  if (out.sets && (out.rounds || 1) * out.sets > 4000)
    out.sets = Math.max(1, Math.floor(4000 / (out.rounds || 1)));
  return out;
}
function buildSegs(c) {
  const s = [];
  c = cleanCfg(c);
  if (!c) return s;
  if (c.mode === 'down') s.push({ k: 'work', d: c.secs || 0, n: 'Go' });
  else if (c.mode === 'up') s.push({ k: 'up', d: null, n: 'Go', cap: c.cap || null });
  else if (c.mode === 'every')
    for (let i = 0; i < c.rounds; i++)
      s.push({ k: 'work', d: c.every || 0, n: `Round ${i + 1} of ${c.rounds}` });
  else if (c.mode === 'int') {
    const sets = c.sets || 1;
    for (let j = 0; j < sets; j++) {
      for (let i = 0; i < c.rounds; i++) {
        s.push({
          k: 'work',
          d: c.work || 0,
          n: `${sets > 1 ? `Set ${j + 1} · ` : ''}Work ${i + 1} of ${c.rounds}`,
        });
        if (c.rest && i < c.rounds - 1) s.push({ k: 'rest', d: c.rest, n: 'Rest' });
      }
      if (j < sets - 1) s.push({ k: 'rest', d: c.between || 60, n: `Rest before set ${j + 2}` });
    }
  } else if (c.mode === 'laps')
    for (let i = 0; i < c.reps; i++) {
      s.push({ k: 'up', d: null, n: `Rep ${i + 1} of ${c.reps}` });
      if (c.rest && i < c.reps - 1) s.push({ k: 'rest', d: c.rest, n: 'Rest' });
    }
  return s;
}
const Clock = {
  tick: null,
  lastBeep: '',
  // S.bt = { label, cfg, segs, i, segStart (ms) | null when paused, segAcc (ms before pause), startedAt, laps: [], done, hold }
  start(cfg, label, hold) {
    cfg = cleanCfg(cfg);
    if (!cfg) return;
    S.bt = {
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
  running: () => !!(S.bt && S.bt.segStart),
  // never negative, even if the phone's clock is set back mid-timer
  segElapsed: () =>
    S.bt ? Math.max(0, S.bt.segAcc + (S.bt.segStart ? Date.now() - S.bt.segStart : 0)) / 1000 : 0,
  total() {
    if (!S.bt) return 0;
    let t = 0;
    for (let k = 0; k < S.bt.i; k++) t += S.bt.laps[k] != null ? S.bt.laps[k] : S.bt.segs[k].d || 0;
    return t + Clock.segElapsed();
  },
  play() {
    const b = S.bt;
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
    const b = S.bt;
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
    const b = S.bt;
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
    const b = S.bt;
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
    const b = S.bt;
    Sfx.triad();
    Haptic.win();
    Awake.off('stopwatch');
    toast(`${b.label}: done in ${mmss(Clock.total())}`);
    // a hold timer fills in the set it was started from
    if (b.hold) {
      const { sid, key, k } = b.hold;
      const o = (S.logs[sid] = own(S.logs, sid) ? S.logs[sid] : { _names: {}, _date: today() });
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
    if (!S.bt) return;
    S.bt = Object.assign(S.bt, {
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
    S.bt = null;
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
    const b = S.bt,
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
  if (!document.hidden && S.bt) {
    Clock.advance();
    Clock.draw();
  }
});
function pip() {
  Sfx.tone(660, 0.12, 0.1);
  Haptic.buzz(60);
} // countdown pips in the last 3 seconds of a segment
function cfgSummary(c) {
  if (c.mode === 'down')
    return `Counts down ${mmss(c.secs)}${c.sides > 1 ? ` · ${c.sides} sides` : ''}`;
  if (c.mode === 'up') return `Stopwatch${c.cap ? ` · beeps at the ${mmss(c.cap)} cap` : ''}`;
  if (c.mode === 'every')
    return `A new round every ${mmss(c.every)}, ${c.rounds} rounds (${mmss(c.every * c.rounds)} total). Beeps at each round.`;
  if (c.mode === 'int')
    return `${c.sets > 1 ? c.sets + ' sets of ' : ''}${c.rounds} × ${mmss(c.work)} work${c.rest ? ` / ${mmss(c.rest)} rest` : ''}${c.sets > 1 ? `, ${mmss(c.between)} between sets` : ''}`;
  if (c.mode === 'laps')
    return `${c.reps} reps. Tap Finish rep at the line to log the time${c.rest ? `, then ${mmss(c.rest)} rest counts down` : ''}.`;
  return '';
}
function clockSheetHTML() {
  const b = S.bt;
  return `<div class="sheet-h"><h2>${esc(b.label)}</h2><button class="btn small" data-close>Hide</button></div>
  <div class="bt" id="btSheetBox" data-k="work">
    <div class="eyebrow" id="btSeg">Ready</div>
    <div class="bt-big" id="btBig" aria-live="off">0:00</div>
    <div class="bt-fill"><span id="btFill"></span></div>
    <div class="row bt-sub"><span id="btTotal">Total 0:00</span><span class="spacer"></span><span id="btNext"></span></div>
  </div>
  <div class="bt-btns"><button class="btn primary" id="btPlay">Start</button><button class="btn" id="btLap" hidden>Finish rep</button></div>
  <div class="bt-btns"><button class="btn small" id="btSkip">Skip segment</button><button class="btn small" id="btReset">Reset</button><button class="btn small" id="btEnd">Close timer</button></div>
  <p class="muted m0 fs13">${esc(cfgSummary(b.cfg))} Keeps running if you lock the phone or leave this screen. Tap the bar at the top to come back.</p>
  <ol class="bt-laps" id="btLaps"></ol>
  <details class="card"><summary><b>Change the timer</b></summary>${timerEditor(b.cfg)}</details>`;
}
function timerEditor(c) {
  const v = (k, d) =>
    esc(c && c[k] != null ? (/(secs|every|work|rest|cap|between)/.test(k) ? mmss(c[k]) : c[k]) : d);
  return `<div class="stack mt8" id="btEdit">
    <div class="seg4" role="group" aria-label="Timer type">${[
      ['up', 'Stopwatch'],
      ['down', 'Countdown'],
      ['every', 'Every X'],
      ['int', 'Work/Rest'],
    ]
      .map(
        ([k, l]) =>
          `<button type="button" data-m="${k}" aria-pressed="${c && c.mode === k}">${l}</button>`,
      )
      .join('')}</div>
    <div class="grid3">
      <label class="f">Time (m:ss)<input data-e="time" inputmode="numeric" value="${v(c && c.mode === 'every' ? 'every' : c && c.mode === 'int' ? 'work' : c && c.mode === 'up' ? 'cap' : 'secs', '1:00')}" placeholder="1:00"></label>
      <label class="f">Rest (m:ss)<input data-e="rest" inputmode="numeric" value="${v('rest', '0:00')}" placeholder="0:00"></label>
      <label class="f">Rounds<input data-e="rounds" type="number" min="1" max="99" inputmode="numeric" value="${v(c && c.mode === 'laps' ? 'reps' : 'rounds', '1')}"></label>
    </div>
    <button type="button" class="btn wide" id="btApply">Use this timer</button>
  </div>`;
}
function readEditor() {
  const box = $('#btEdit');
  const mode = (box.querySelector('[aria-pressed="true"]') || {}).dataset?.m || 'up';
  const time = parseTime(box.querySelector('[data-e=time]').value, true) || 0,
    rest = parseTime(box.querySelector('[data-e=rest]').value, true) || 0;
  const rounds = Math.max(
    1,
    Math.min(99, parseInt(box.querySelector('[data-e=rounds]').value) || 1),
  );
  if (mode === 'down')
    return time > 0 ? { mode, secs: time, label: `${mmss(time)} countdown` } : null;
  if (mode === 'every')
    return time > 0
      ? { mode, every: time, rounds, label: `Every ${mmss(time)} × ${rounds}` }
      : null;
  if (mode === 'int')
    return time > 0
      ? {
          mode,
          work: time,
          rest,
          rounds,
          label: `${rounds} × ${mmss(time)}${rest ? ' / ' + mmss(rest) : ''}`,
        }
      : null;
  return { mode: 'up', cap: time > 0 ? time : null, label: 'Stopwatch' };
}
$('#sheet').addEventListener('click', e => {
  if (!S.bt || !$('#btBig')) return;
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'btPlay' || b.id === 'btLap') Haptic.tap();
  if (b.id === 'btPlay') Clock.play();
  else if (b.id === 'btLap') Clock.lap();
  else if (b.id === 'btSkip') Clock.skip();
  else if (b.id === 'btReset') confirmTap(b, 'Tap again to reset', Clock.reset);
  else if (b.id === 'btEnd')
    confirmTap(b, 'Tap again to close', () => {
      Clock.close();
      closeSheet();
    });
  else if (b.dataset.m) {
    $$('#btEdit [data-m]').forEach(x => x.setAttribute('aria-pressed', x === b));
  } else if (b.id === 'btApply') {
    const c = readEditor();
    if (!c) return toast('Enter a time');
    Clock.start(c, S.bt.label);
  }
});
$('#btOpen').addEventListener('click', () => {
  if (S.bt) Clock.open();
});
$('#btBarPlay').addEventListener('click', () => {
  if (S.bt) {
    Haptic.tap();
    Clock.play();
  }
});
// Stop closes the timer. Once time has run, it takes a second tap within 3 seconds, so a bumped button can't lose a workout's time.
$('#btBarStop').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!S.bt) return;
  const started = S.bt.startedAt && !S.bt.done;
  if (started && !b.dataset.armed) {
    b.dataset.armed = '1';
    b.setAttribute('aria-label', 'Tap again to stop and close the timer');
    toast('Tap ■ again to stop the timer');
    setTimeout(() => {
      delete b.dataset.armed;
      b.setAttribute('aria-label', 'Stop the timer');
    }, 3000);
    return;
  }
  delete b.dataset.armed;
  b.setAttribute('aria-label', 'Stop the timer');
  if (started) toast(`${S.bt.label}: stopped at ${mmss(Clock.total())}`);
  Clock.close();
  if ($('#btBig')) closeSheet();
});

// Buttons the session and library screens put next to timed work.
function timerBtn(cfg, label, hold) {
  if (!cfg) return '';
  return `<button class="timer-btn" data-timer='${esc(JSON.stringify({ cfg, label, hold: hold || null }))}' aria-label="Open the timer: ${esc(cfgSummary(cfg))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(label)}</span></button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-timer]');
  if (!b) return;
  let d;
  try {
    d = JSON.parse(b.dataset.timer);
  } catch (x) {
    return;
  }
  if (S.bt && !S.bt.done && S.bt.startedAt) {
    if (
      S.bt.label === (d.label || d.cfg.label) &&
      JSON.stringify(S.bt.cfg) === JSON.stringify(cleanCfg(d.cfg))
    )
      return Clock.open();
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      toast('A timer is running. Tap again to replace it.');
      setTimeout(() => delete b.dataset.armed, 3000);
      return;
    }
  }
  Clock.start(d.cfg, d.label || d.cfg.label, d.hold);
});
