import { Haptic, Sfx } from '../../device/sound.js';
import { Awake } from '../../device/wake-lock.js';
import { today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { mmss, parseTime } from '../../lib/time.js';
import { CB, cbLoads, cbScore } from '../../program/combine.js';
import { isDone } from '../../program/sessions.js';
import {
  clk,
  clkElapsed,
  clockDraw,
  clockReset,
  clockRun,
  clockStop,
  clockToggle,
} from './combine-clock.js';
import { finishSession } from '../session/session.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { isCombineDay } from '../../training/block-tests.js';
import { md } from '../../ui/markdown.js';
import { go, render } from '../../ui/router.js';
import { underTopBar } from '../../ui/top-bar.js';

// The Combine workout this score belongs to: the one under way, when it is a Combine day (v1.20.0). Saving the score finishes it.
const cbSession = () => {
  const u = state.settings.ui.sess;
  return u && isCombineDay(u.id) && !isDone(u.id) ? u.id : null;
};

let cbSaveAt = 0; // a double tap on Save can't store the same result twice

export function viewCombine() {
  const br = state.settings.bracket,
    L = cbLoads(br);
  state.cbDraft = state.cbDraft || {
    date: today(),
    r1: '',
    r2: '',
    dl: '',
    carry: '',
    pp: '',
    gu: '',
    pu: '',
  };
  const f = state.cbDraft;
  const ev = (k, n, title, inputs, foot) =>
    `<div class="ev"><div class="ev-h"><span class="eyebrow">${n}</span><b>${title}</b><span class="pts" id="pt-${k}">–</span></div><div class="grid2">${inputs}</div><div class="ev-f">${foot}</div></div>`;
  const inp = (id, label, ph, num) =>
    `<label class="f">${label}<input data-cb="${id}" inputmode="numeric" ${num ? '' : 'data-time '} placeholder="${ph}" value="${esc(f[id])}"></label>`;
  const sid = cbSession();
  let h = `<button class="back" data-back="${sid ? '#s/' + sid : '#progress'}">← ${sid ? 'Workout' : 'Progress'}</button><div class="sec-h mt4"><h2>Phantoms Combine</h2><span class="muted fs12">6 events · 36 points · 45:00</span></div>
  <div class="clock" id="clkCard"><div class="row items-end"><div><div class="eyebrow">Test clock</div><div class="clock-time" id="clkTime">00:00</div></div>
    <div class="grow minw0"><div class="eyebrow" id="clkBlock">Ready</div><div class="clock-ev" id="clkEvent">Start the 10:00 warm-up</div><div class="clock-left" id="clkLeft"></div></div></div>
    <div class="clock-bar"><span id="clkBar"></span></div></div>
  <div class="clock clock-ctl"><div class="row"><button class="btn primary" id="clkStart">Start</button><button class="btn" id="clkReset">Reset</button><span class="spacer"></span><span class="clock-left">Beeps at each block</span></div></div>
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
  const br = state.settings.bracket,
    { p, tot } = cbScore(state.cbDraft, br);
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

export const wireCombine = () => {
  const v = $('#view');
  underTopBar($('#clkCard'));
  cbUpdate();
  if (state.clock.start !== null) {
    clk.last = CB.BLOCKS.findIndex(b => clkElapsed() >= b.at && clkElapsed() < b.at + b.len);
    clockRun();
    Awake.on('combine');
  }
  clockDraw();
  v.addEventListener('input', e => {
    const k = e.target.dataset.cb;
    if (k) {
      state.cbDraft[k] = e.target.value;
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
      state.cbDraft[e.target.dataset.cb] = e.target.value;
      save();
      cbUpdate();
    }
  });
  v.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.back) return go(b.dataset.back);
    if (b.dataset.br) {
      state.settings.bracket = b.dataset.br;
      save();
      render();
    }
    if (b.id === 'cbSave') {
      if (Date.now() - (cbSaveAt || 0) < 3000) return;
      const sid = cbSession(),
        { tot, vals } = cbScore(state.cbDraft, state.settings.bracket);
      const put = () => {
        cbSaveAt = Date.now();
        state.combine.push({
          id: uid(),
          date: state.cbDraft.date || today(),
          br: state.settings.bracket,
          fields: { ...state.cbDraft },
          tot,
          ...(sid ? { sid } : {}),
        });
        save();
        toast(`Combine saved: ${tot}/36. It's in Progress.`);
        if (sid) {
          clockStop();
          state.cbDraft = null;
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
        state.cbDraft = null;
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
