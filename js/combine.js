/* FMF Program · Phantoms Combine: scorer, 45-minute clock, tables, rules. */
'use strict';

/* ======================= COMBINE ======================= */
const CB = {
  LB: { M: { dl: 225, kb: 53, bag: 60 }, F: { dl: 155, kb: 35, bag: 40 } },
  BANDS: {
    M: {
      run: [360, 396, 432, 468, 504, 540],
      dl: [30, 25, 20, 16, 12, 8],
      carry: [100, 130, 160, 190, 220, 250],
      pp: [28, 24, 20, 16, 12, 8],
      gu: [28, 24, 20, 16, 12, 8],
      pu: [25, 21, 17, 12, 8, 3],
    },
    F: {
      run: [450, 480, 510, 540, 570, 600],
      dl: [30, 25, 20, 16, 12, 8],
      carry: [125, 160, 195, 230, 265, 300],
      pp: [28, 24, 20, 16, 12, 8],
      gu: [28, 24, 20, 16, 12, 8],
      pu: [12, 10, 8, 5, 3, 1],
    },
  },
  TYPES: { run: 'time', dl: 'reps', carry: 'time', pp: 'reps', gu: 'reps', pu: 'reps' },
  BLOCKS: [
    { at: 0, len: 600, name: 'Warm-up', ev: 'General warm-up and practice reps' },
    { at: 600, len: 300, name: 'Block 1', ev: '800m run' },
    { at: 900, len: 300, name: 'Block 2', ev: 'Hex bar deadlift' },
    { at: 1200, len: 300, name: 'Block 3', ev: 'Carry medley' },
    { at: 1500, len: 300, name: 'Block 4', ev: 'Double-kettlebell push press' },
    { at: 1800, len: 300, name: 'Block 5', ev: 'Sandbag get-ups' },
    { at: 2100, len: 300, name: 'Block 6', ev: 'Pull-ups' },
    { at: 2400, len: 300, name: 'Block 7', ev: '800m run' },
  ],
};
// The Combine workout this score belongs to: the one under way, when it is a Combine day (v1.20.0). Saving the score finishes it.
const cbSession = () => {
  const u = S.settings.ui.sess;
  return u && isCombineDay(u.id) && !isDone(u.id) ? u.id : null;
};
let cbSaveAt = 0; // a double tap on Save can't store the same result twice
function cbPoints(k, val, br) {
  if (val === null || val === undefined || val === '' || Number.isNaN(val)) return null;
  const t = CB.BANDS[br][k];
  for (let i = 0; i < 6; i++) if (CB.TYPES[k] === 'time' ? val < t[i] : val >= t[i]) return 6 - i;
  return 0;
}
function cbScore(f, br) {
  const r1 = parseTime(f.r1),
    r2 = parseTime(f.r2);
  const n = v => (v === '' || v == null || isNaN(+v) ? null : Math.max(0, Math.floor(+v)));
  const vals = {
    run: r1 && r2 && !isNaN(r1) && !isNaN(r2) ? r1 + r2 : null,
    dl: n(f.dl),
    carry: parseTime(f.carry),
    pp: n(f.pp),
    gu: n(f.gu),
    pu: n(f.pu),
  };
  const p = {};
  let tot = 0;
  for (const k in CB.TYPES) {
    p[k] = cbPoints(k, vals[k], br);
    if (p[k]) tot += p[k];
  }
  return { p, tot, vals };
}
function cbLoads(br) {
  const x = CB.LB[br];
  return { dl: bookLoad(x.dl), kb: bookLoad(x.kb), bag: bookLoad(x.bag) };
}
function viewCombine() {
  const br = S.settings.bracket,
    L = cbLoads(br);
  S.cbDraft = S.cbDraft || {
    date: today(),
    r1: '',
    r2: '',
    dl: '',
    carry: '',
    pp: '',
    gu: '',
    pu: '',
  };
  const f = S.cbDraft;
  const ev = (k, n, title, inputs, foot) =>
    `<div class="ev"><div class="ev-h"><span class="eyebrow">${n}</span><b>${title}</b><span class="pts" id="pt-${k}">–</span></div><div class="grid2">${inputs}</div><div class="ev-f">${foot}</div></div>`;
  const inp = (id, label, ph, num) =>
    `<label class="f">${label}<input data-cb="${id}" inputmode="numeric" ${num ? '' : 'data-time '} placeholder="${ph}" value="${esc(f[id])}"></label>`;
  const sid = cbSession();
  let h = `<button class="back" data-back="${sid ? '#s/' + sid : '#progress'}">← ${sid ? 'Workout' : 'Progress'}</button><div class="sec-h mt4"><h2>Phantoms Combine</h2><span class="muted fs12">6 events · 36 points · 45:00</span></div>
  <div class="clock"><div class="row items-end"><div><div class="eyebrow">Test clock</div><div class="clock-time" id="clkTime">00:00</div></div>
    <div class="grow minw0"><div class="eyebrow" id="clkBlock">Ready</div><div class="clock-ev" id="clkEvent">Start the 10:00 warm-up</div><div class="clock-left" id="clkLeft"></div></div></div>
    <div class="clock-bar"><span id="clkBar"></span></div><div class="row"><button class="btn primary" id="clkStart">Start</button><button class="btn" id="clkReset">Reset</button><span class="spacer"></span><span class="clock-left">Beeps at each block</span></div></div>
  <div class="seg mt12" role="group" aria-label="Bracket"><button data-br="M" aria-pressed="${br === 'M'}">Male</button><button data-br="F" aria-pressed="${br === 'F'}">Female</button></div>
  <p class="muted fs13 m0 mt8 mb8">Loads: hex bar ${L.dl} · kettlebells 2 × ${L.kb} · sandbag ${L.bag}</p>
  <div class="stack" id="cbForm">
    <label class="f">Date<input type="date" data-cb="date" value="${esc(f.date)}"></label>
    ${ev('run', 'Blocks 1 + 7', '800m runs', inp('r1', 'Run 1 (m:ss)', '3:20') + inp('r2', 'Run 2 (m:ss)', '3:30'), 'Both times are added and scored as one event.')}
    ${ev('dl', 'Block 2', `Hex bar deadlift · ${L.dl}`, inp('dl', 'Reps, one unbroken set', '0', 1), 'Full lockout, plates to the floor. The set ends when you let go.')}
    ${ev('carry', 'Block 3', 'Carry medley', inp('carry', 'Time (m:ss)', '2:30'), `100m farmer (2 × ${L.kb}) → 100m sandbag bear hug (${L.bag}) → 100m sprint, in a 25m lane.`)}
    ${ev('pp', 'Block 4', `Double-KB push press · 2 × ${L.kb}`, inp('pp', 'Reps', '0', 1), 'One knee bend per rep. A second bend is a no-rep.')}
    ${ev('gu', 'Block 5', `Sandbag get-ups · ${L.bag}`, inp('gu', 'Reps', '0', 1), 'Standing → flat on your back → standing. Switch shoulders at the top.')}
    ${ev('pu', 'Block 6', 'Pull-ups', inp('pu', 'Reps, one unbroken set', '0', 1), 'Dead hang to chin over the bar. No kipping. Your new pull-up max.')}
  </div>
  <div class="total"><div><div class="eyebrow">Total</div><div class="total-n"><span id="cbTotal">0</span><small> / 36</small></div></div><div class="row"><button class="btn" id="cbClear">Clear</button><button class="btn primary" id="cbSave">${sid ? 'Save and finish' : 'Save result'}</button></div></div>
  <div class="sec-h"><h2>Scoring Table · ${br === 'F' ? 'Female' : 'Male'}</h2></div>
  <div class="tbl"><table><thead><tr><th>Event</th><th>6</th><th>5</th><th>4</th><th>3</th><th>2</th><th>1</th></tr></thead><tbody>${Object.keys(
    CB.TYPES,
  )
    .map(
      k =>
        `<tr><td><b>${{ run: '800m runs', dl: 'Hex bar DL', carry: 'Carry medley', pp: 'DKB push press', gu: 'Sandbag get-ups', pu: 'Pull-ups' }[k]}</b></td>${CB.BANDS[br][k].map(v => `<td>${CB.TYPES[k] === 'time' ? '&lt;' + mmss(v) : v}</td>`).join('')}</tr>`,
    )
    .join('')}</tbody></table></div>
  <p class="muted fs12">Below the 1-point line scores 0. Times are "under". Every band except male pull-ups is a first estimate.</p>
  <div class="sec-h"><h2>Timeline</h2></div><div class="tbl"><table id="cbTimeline"><thead><tr><th>Opens</th><th>Closes</th><th>Block</th><th>Event</th></tr></thead><tbody>${CB.BLOCKS.map((b, i) => `<tr data-b="${i}"><td>${mmss(b.at)}</td><td>${mmss(b.at + b.len)}</td><td>${b.name}</td><td>${esc(b.ev)}</td></tr>`).join('')}</tbody></table></div>
  <div class="sec-h"><h2>Rules</h2></div><div class="card">${md(TY.combine.rules)}</div>
  <details class="card mt10"><summary><b>Event standards</b></summary>${md(TY.combine.standards)}</details>`;
  return h;
}
function cbUpdate() {
  const br = S.settings.bracket,
    { p, tot } = cbScore(S.cbDraft, br);
  for (const k in CB.TYPES) {
    const el = $('#pt-' + k);
    if (!el) continue;
    if (p[k] == null) {
      el.textContent = '–';
      el.removeAttribute('data-p');
    } else {
      el.textContent = p[k] + ' pt';
      el.dataset.p = p[k];
    }
  }
  $('#cbTotal').textContent = tot;
}
AFTER.combine = () => {
  const v = $('#view');
  cbUpdate();
  if (S.clock.start !== null) {
    clk.last = CB.BLOCKS.findIndex(b => clkElapsed() >= b.at && clkElapsed() < b.at + b.len);
    clockRun();
    Awake.on('combine');
  }
  clockDraw();
  v.addEventListener('input', e => {
    const k = e.target.dataset.cb;
    if (k) {
      S.cbDraft[k] = e.target.value;
      save();
      cbUpdate();
    }
  });
  // number pads have no colon: 320 becomes 3:20 when the box is left
  v.addEventListener('change', e => {
    if (e.target.dataset.time === undefined) return;
    const t = parseTime(e.target.value);
    if (t > 0) {
      e.target.value = mmss(t);
      S.cbDraft[e.target.dataset.cb] = e.target.value;
      save();
      cbUpdate();
    }
  });
  v.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.back) return go(b.dataset.back);
    if (b.dataset.br) {
      S.settings.bracket = b.dataset.br;
      save();
      render();
    }
    if (b.id === 'cbSave') {
      if (Date.now() - (cbSaveAt || 0) < 3000) return;
      const sid = cbSession(),
        { tot, vals } = cbScore(S.cbDraft, S.settings.bracket);
      const put = () => {
        cbSaveAt = Date.now();
        S.combine.push({
          id: uid(),
          date: S.cbDraft.date || today(),
          br: S.settings.bracket,
          fields: { ...S.cbDraft },
          tot,
          ...(sid ? { sid } : {}),
        });
        save();
        toast(`Combine saved: ${tot}/36. It's in Progress.`);
        if (sid) {
          clockStop();
          S.cbDraft = null;
          finishSession(sid);
        } // the next Combine day starts with empty boxes
        else {
          Sfx.triad();
          Haptic.win();
        }
      };
      // it ends the workout, so a missed box is pointed out first
      const left = Object.values(vals).filter(x => x == null || isNaN(x)).length;
      if (sid && left === 6) return toast('Type your scores first');
      return sid && left ? confirmTap(b, `${left} blank, 0 pts. Save?`, put) : put();
    }
    if (b.id === 'cbClear')
      confirmTap(b, 'Tap again', () => {
        S.cbDraft = null;
        save();
        render();
      });
    if (b.id === 'clkStart') {
      Sfx.click();
      Haptic.tap();
      clockToggle();
    }
    if (b.id === 'clkReset') confirmTap(b, 'Tap again', clockReset);
  });
};
// The clock stores its start time in state, so it keeps true time through a screen lock, a tab switch, or a refresh.
const clk = { timer: null, last: -1 };
const clkElapsed = () =>
  (S.clock.acc || 0) + (S.clock.start ? (Date.now() - S.clock.start) / 1000 : 0);
function clockDraw() {
  if (!$('#clkTime')) return;
  const t = Math.min(clkElapsed(), 2700);
  $('#clkTime').textContent = mmss(t).padStart(5, '0');
  const bi = CB.BLOCKS.findIndex(b => t >= b.at && t < b.at + b.len);
  const running = S.clock.start !== null || S.clock.acc > 0;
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
  $('#clkStart').textContent = S.clock.start !== null ? 'Pause' : 'Resume';
  if (bi !== clk.last) {
    if (clk.last >= 0) beep();
    clk.last = bi;
  }
}
function clockToggle() {
  if (S.clock.start !== null) {
    clockStop();
    clockDraw();
    return;
  }
  if (clkElapsed() >= 2700) {
    S.clock = { start: null, acc: 0 };
    clk.last = -1;
  }
  S.clock.start = Date.now();
  save();
  clockRun();
  Awake.on('combine');
  clockDraw();
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && clk.timer) clockDraw();
}); // snap to the true time after a locked screen
function clockRun() {
  clearInterval(clk.timer);
  clk.timer = setInterval(clockDraw, 250);
}
function clockStop() {
  if (S.clock.start !== null) {
    S.clock.acc = clkElapsed();
    S.clock.start = null;
    save();
  }
  clearInterval(clk.timer);
  clk.timer = null;
  Awake.off('combine');
}
function clockReset() {
  clockStop();
  S.clock = { start: null, acc: 0 };
  clk.last = -1;
  save();
  clockDraw();
}
