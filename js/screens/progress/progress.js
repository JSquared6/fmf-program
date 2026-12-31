import { Haptic } from '../../device/sound.js';
import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { trimN } from '../../lib/numbers.js';
import { mmss } from '../../lib/time.js';
import { plural } from '../../lib/words.js';
import { COMBINE_MAX } from '../../program/combine.js';
import { TESTS } from '../../program/standards.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import {
  fmtW,
  fromW,
  inRange,
  lengthUnit,
  roundLoad,
  showLen,
  showW,
  weightUnit,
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
import { render } from '../../ui/router.js';
import { backupBanner, wireBackupBanner } from '../shared/backup-reminder.js';
import { cardioSheet, runSheet } from './cardio-sheets.js';
import { viewChart } from './chart-screen.js';
import { viewDashEdit, wireDashEdit } from './edit-dashboard.js';
import { viewInsights } from './insights.js';
import { liftForm } from './lift-sheet.js';
import { viewPRList, viewRunList, viewTestDetail, viewTestHistory } from './progress-lists.js';
import { testForm, testSheet } from './test-sheets.js';
import { dashTop } from './tiles.js';
/* #progress: the dashboard, then a row for each of its other screens, training paces and Strength Ladder goals. */

const PAGES = {
  chart: viewChart,
  edit: viewDashEdit,
  insights: viewInsights,
  test: viewTestDetail,
  tests: viewTestHistory,
  prs: viewPRList,
  runs: viewRunList,
};

/** @param {string} [page] a key of PAGES; without it, the dashboard @param {string} [id] a metric (chart) or a test (test) */
export const viewTests = (page, id) => (page ? PAGES[page](id) : viewProgress());

/** True once anything is logged: the dashboard has something to show. */
const hasProgress = () =>
  [state.done, state.logs].some(records => Object.keys(records).length) ||
  [state.tests, state.combine, state.body, state.cardio, state.extra, state.runs].some(
    records => records.length,
  );

/** What a user without any data sees. */
function emptyCard() {
  if (hasProgress()) return '';
  return state.tombs.length
    ? `<div class="card stack empty-card"><b>Everything here was deleted</b><p class="muted m0">Restore a backup in Settings, or log something new and it shows up here.</p><a class="btn primary" href="#settings">Settings and backup</a></div>`
    : `<div class="card stack empty-card"><b>Your progress builds as you train</b><p class="muted m0">Finish a session or weigh in, and your numbers show up here.</p><a class="btn primary" href="#train">Go to today's session</a></div>`;
}

/** One row of the menu under the charts. */
const menuRow = (href, title, text) =>
  `<a class="li" href="${href}"><div class="t"><b>${title}</b><span>${esc(text)}</span></div><span class="chev">›</span></a>`;

/** One row for each screen under Progress. The details open there, with their own Log button. */
function menu() {
  const testCount = Object.keys(TESTS).length;
  const tested = Object.keys(TESTS).filter(latest).length;
  const combine = lastCombine();
  const records = prTable().length;
  const runs = state.cardio.length;
  const weight = lastOf('bw');
  const waist = lastOf('waist');
  const body = [
    weight && fmtW(weight.bw),
    waist && `${showLen(waist.waist)} ${lengthUnit()} waist`,
  ].filter(Boolean);
  return `<div class="list mlist grouped prog-menu">
    ${menuRow('#body', 'Body', body.join(' · ') || 'Weight, waist and height')}
    ${menuRow('#progress/tests', 'Tests', tested ? `${tested} of ${testCount} tested` : 'Not tested yet')}
    ${menuRow('#combine', 'Phantoms Combine', combine ? `${combine.tot} / ${COMBINE_MAX} on ${fmtDate(combine.date)}` : 'Clock and scorer for test day')}
    ${menuRow('#progress/runs', 'Runs and Rucks', runs ? `${runs} logged` : 'None logged yet')}
    ${menuRow('#progress/prs', 'Lift PRs', records ? plural(records, 'lift') : 'They build as you log sets')}</div>`;
}

const M400_PER_MILE = 4;
const COMBINE_REPEAT_FASTER = 5; // seconds under the pace of the last Combine, for its 800m and 400m repeats

/** The paces to run at, worked out from the 2-mile. */
function runPaceLines({ cur: current, mile, m800, thrLo: from, thrHi: to }) {
  return `<li><b>Current pace:</b> ${mmss(current)}/mi</li><li><b>1-mile pace:</b> ${mmss(mile)}/mi</li><li><b>800m pace:</b> ${mmss(m800)}/mi · 800 in ${mmss(m800 / 2)} · 400 in ${mmss(m800 / M400_PER_MILE)}</li><li><b>Threshold:</b> ${mmss(from)}–${mmss(to)}/mi</li>`;
}

/** The paces to train at, worked out from the last Combine. */
const combinePaceLine = per800 =>
  `<li><b>Combine pace:</b> ${mmss(per800)} per 800m · 800s ${mmss(per800 - COMBINE_REPEAT_FASTER)} · 400s ${mmss(per800 / 2 - COMBINE_REPEAT_FASTER)}</li>`;

/** The card with all paces, or what to log first. */
function pacesCard() {
  const run = paces();
  const combine = combinePace();
  const ruck = ruckPace();
  const lines = `<ul class="lines mt8">
    ${run ? runPaceLines(run) : ''}
    ${combine ? combinePaceLine(combine) : ''}
    ${ruck ? `<li><b>Ruck interval pace:</b> ${mmss(ruck)}/mi</li>` : ''}</ul>`;
  const none =
    '<p class="empty p0">Log a 2-mile, a Combine, or a ruck test and your paces appear here.</p>';
  return `<details class="card mt14 fold-card"><summary><b>Training Paces</b></summary>${run || combine || ruck ? lines : none}</details>`;
}

const GOAL_LIFTS = { squat: 'Squat', dead: 'Deadlift', bench: 'Bench' };
const EXAMPLE_GOAL = 1.05; // of the current one-rep max

/** The box for one lift's goal. The example is a little above the current max. */
function goalBox([lift, label]) {
  const max = oneRM(lift);
  const example = max ? trimN(roundLoad(max * EXAMPLE_GOAL)) : weightUnit();
  return `<label class="f">${label} G<input inputmode="numeric" data-g="${lift}" type="number" min="0" step="any" value="${esc(showW(state.goals[lift] || ''))}" placeholder="${example}"></label>`;
}

/** The card for the Strength cycle's goals. */
const goalsCard = () =>
  `<details class="card mt8 fold-card"><summary><b>Strength Ladder Goals</b></summary><form class="stack mt8" id="gForm"><p class="muted m0 fs13">Pick a goal 1RM (G) for each lift before the Strength cycle. Week 1's Ladder Max is 82% of G. Aim for a Week 1 Ladder Max around 85–90% of your current 1RM.</p>
    <div class="grid3">${Object.entries(GOAL_LIFTS).map(goalBox).join('')}</div></form></details>`;

/** The whole Progress screen. */
const viewProgress = () =>
  `<div class="sec-h page-h mt4"><h2>Progress</h2><a class="btn small" href="#progress/edit" id="dashEdit">Edit</a></div>${emptyCard()}${dashTop(dashData())}${menu()}${pacesCard()}${goalsCard()}${backupBanner()}`;

/** Keeps a goal as it's typed. One out of range is cleared. */
function saveGoal({ target: box }) {
  const lift = box.dataset.g;
  if (!lift) return;
  const typed = box.value.trim();
  if (typed && !inRange(+fromW(typed), 'weight')) {
    box.value = '';
    return;
  }
  state.goals[lift] = fromW(typed);
  save();
}

/** Keeps a choice about the charts, and draws the screen again with it. */
function redrawWith(change) {
  change(state.settings.ui);
  save();
  Haptic.tap();
  render();
}

/** What a tap on a button with one of these data attributes does. The values are the attribute and the chart's metric. */
const TAPS = {
  /** Another range of days. */
  range: key =>
    redrawWith(choices => {
      choices.range = key;
    }),
  /** Days, weeks or months. */
  grp: (grouping, metric) =>
    redrawWith(choices => {
      choices.grp[metric] = grouping;
    }),
  tid: testSheet,
  run: runSheet,
  logtest: testForm,
};

const DEFAULT_TEST = 'squat';

/** @param {string} [page] @param {string} [id] as in viewTests */
export function wireProgress(page, id) {
  wireBackupBanner();
  if (page === 'edit') {
    wireDashEdit();
    return;
  }
  $('#cAddBtn')?.addEventListener('click', () => cardioSheet());
  $('#tAddBtn')?.addEventListener('click', () => testForm(DEFAULT_TEST));
  $('#logLift')?.addEventListener('click', liftForm);
  $('#gForm')?.addEventListener('input', saveGoal);
  $('#view').addEventListener('click', event => {
    const button = event.target.closest('button');
    const name = button && Object.keys(TAPS).find(key => button.dataset[key]);
    if (name) TAPS[name](button.dataset[name], id);
  });
}
