import { Haptic } from '../../device/sound.js';
import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { trimN } from '../../lib/numbers.js';
import { mmss } from '../../lib/time.js';
import { TESTS } from '../../program/standards.js';
import { cardioSheet, runSheet } from './cardio-sheets.js';
import { viewChart } from './chart-screen.js';
import { viewDashEdit, wireDashEdit } from './edit-dashboard.js';
import { viewInsights } from './insights.js';
import { liftForm } from './lift-sheet.js';
import { viewPRList, viewRunList, viewTestDetail, viewTestHistory } from './progress-lists.js';
import { testForm, testSheet } from './test-sheets.js';
import { dashTop } from './tiles.js';
import { backupBanner, wireBackupBanner } from '../shared/backup-reminder.js';
import { showProgress } from '../shared/exercise-progress.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import {
  lengthUnit,
  weightUnit,
  fmtW,
  fromW,
  inRange,
  roundLoad,
  showLen,
  showW,
} from '../../store/units.js';
import { lastOf } from '../../training/body.js';
import { dashData } from '../../training/progress-data.js';
import { prTable } from '../../training/records.js';
import {
  combinePace,
  lastCombine,
  latest,
  oneRM,
  paces,
  ruckPace,
} from '../../training/results.js';
import { go, render } from '../../ui/router.js';

/* ======================= PROGRESS (v1.9.0) =======================
   #progress: the dashboard, then tests, runs and rucks, lift PRs, paces and Ladder goals.
   Full screens (browse): chart/<metric>, edit, insights, test/<type>, tests (all history), prs, runs. Sheets are for entry and delete. */
export function viewTests(sub, a) {
  if (sub === 'chart') return viewChart(a);
  if (sub === 'edit') return viewDashEdit();
  if (sub === 'insights') return viewInsights();
  if (sub === 'test') return viewTestDetail(a);
  if (sub === 'tests') return viewTestHistory();
  if (sub === 'prs') return viewPRList();
  if (sub === 'runs') return viewRunList();
  return viewProgress();
}

// Anything logged at all: the dashboard has something to show.
const progressData = () =>
  Object.keys(state.done).length ||
  Object.keys(state.logs).length ||
  state.tests.length ||
  state.combine.length ||
  state.body.length ||
  state.cardio.length ||
  state.extra.length ||
  state.runs.length;

function viewProgress() {
  const D = dashData();
  let h = `<div class="sec-h page-h mt4"><h2>Progress</h2><a class="btn small" href="#progress/edit" id="dashEdit">Edit</a></div>`;
  if (!progressData())
    h += state.tombs.length
      ? `<div class="card stack empty-card"><b>Everything here was deleted</b><p class="muted m0">Restore a backup in Settings, or log something new and it shows up here.</p><a class="btn primary" href="#settings">Settings and backup</a></div>`
      : `<div class="card stack empty-card"><b>Your progress builds as you train</b><p class="muted m0">Finish a session or weigh in, and your numbers show up here.</p><a class="btn primary" href="#train">Go to today's session</a></div>`;
  h += dashTop(D);
  // One row each: the details open on their own screens, with their own Log button.
  const done = Object.keys(TESTS).filter(latest).length,
    c = lastCombine(),
    prs = prTable().length,
    runs = state.cardio.length,
    w = lastOf('bw'),
    wa = lastOf('waist');
  const row = (href, t, s) =>
    `<a class="li" href="${href}"><div class="t"><b>${t}</b><span>${esc(s)}</span></div><span class="chev">›</span></a>`;
  h += `<div class="list mlist grouped prog-menu">
    ${row('#body', 'Body', [w && fmtW(w.bw), wa && `${showLen(wa.waist)} ${lengthUnit()} waist`].filter(Boolean).join(' · ') || 'Weight, waist and height')}
    ${row('#progress/tests', 'Tests', done ? `${done} of ${Object.keys(TESTS).length} tested` : 'Not tested yet')}
    ${row('#combine', 'Phantoms Combine', c ? `${c.tot} / 36 on ${fmtDate(c.date)}` : 'Clock and scorer for test day')}
    ${row('#progress/runs', 'Runs and Rucks', runs ? `${runs} logged` : 'None logged yet')}
    ${row('#progress/prs', 'Lift PRs', prs ? `${prs} lift${prs > 1 ? 's' : ''}` : 'They build as you log sets')}</div>`;
  const p = paces(),
    cp = combinePace(),
    rp = ruckPace();
  h += `<details class="card mt14 fold-card"><summary><b>Training Paces</b></summary>${
    p || cp || rp
      ? `<ul class="lines mt8">
    ${p ? `<li><b>Current pace:</b> ${mmss(p.cur)}/mi</li><li><b>1-mile pace:</b> ${mmss(p.mile)}/mi</li><li><b>800m pace:</b> ${mmss(p.m800)}/mi · 800 in ${mmss(p.m800 / 2)} · 400 in ${mmss(p.m800 / 4)}</li><li><b>Threshold:</b> ${mmss(p.thrLo)}–${mmss(p.thrHi)}/mi</li>` : ''}
    ${cp ? `<li><b>Combine pace:</b> ${mmss(cp)} per 800m · 800s ${mmss(cp - 5)} · 400s ${mmss(cp / 2 - 5)}</li>` : ''}
    ${rp ? `<li><b>Ruck interval pace:</b> ${mmss(rp)}/mi</li>` : ''}</ul>`
      : '<p class="empty p0">Log a 2-mile, a Combine, or a ruck test and your paces appear here.</p>'
  }</details>`;
  h += `<details class="card mt8 fold-card"><summary><b>Strength Ladder Goals</b></summary><form class="stack mt8" id="gForm"><p class="muted m0 fs13">Pick a goal 1RM (G) for each lift before the Strength cycle. Week 1's Ladder Max is 82% of G. Aim for a Week 1 Ladder Max around 85–90% of your current 1RM.</p>
    <div class="grid3">${['squat', 'dead', 'bench'].map(k => `<label class="f">${{ squat: 'Squat', dead: 'Deadlift', bench: 'Bench' }[k]} G<input inputmode="numeric" data-g="${k}" type="number" min="0" step="any" value="${esc(showW(state.goals[k] || ''))}" placeholder="${oneRM(k) ? trimN(roundLoad(oneRM(k) * 1.05)) : weightUnit()}"></label>`).join('')}</div></form></details>`;
  h += backupBanner();
  return h;
}

export const wireProgress = (sub, arg) => {
  const v = $('#view');
  wireBackupBanner();
  if (sub === 'edit') return wireDashEdit();
  const on = (id, f) => {
    const el = $(id);
    if (el) el.addEventListener('click', f);
  };
  on('#cAddBtn', () => cardioSheet());
  on('#tAddBtn', () => testForm('squat'));
  on('#logLift', liftForm);
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) return go(bk.dataset.back);
    const rg = e.target.closest('[data-range]');
    if (rg) {
      state.settings.ui.range = rg.dataset.range;
      save();
      Haptic.tap();
      return render();
    }
    const gp = e.target.closest('[data-grp]');
    if (gp && sub === 'chart') {
      state.settings.ui.grp[arg] = gp.dataset.grp;
      save();
      Haptic.tap();
      return render();
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.prog) showProgress(b.dataset.prog);
    else if (b.dataset.tid) testSheet(b.dataset.tid);
    else if (b.dataset.run) runSheet(b.dataset.run);
    else if (b.dataset.logtest) testForm(b.dataset.logtest);
  });
  const g = $('#gForm');
  if (g)
    g.addEventListener('input', e => {
      const k = e.target.dataset.g;
      if (k) {
        const val = e.target.value.trim();
        if (val && !inRange(+fromW(val), 'weight')) {
          e.target.value = '';
          return;
        }
        state.goals[k] = fromW(val);
        save();
      }
    });
};
