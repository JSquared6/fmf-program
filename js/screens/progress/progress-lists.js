import { historyChart } from '../../lib/charts.js';
import { fmtDate, shortDay } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { SECONDS_PER_MINUTE } from '../../lib/time.js';
import { COMBINE_MAX } from '../../program/combine.js';
import { TESTS } from '../../program/standards.js';
import { state } from '../../store/state.js';
import { CM_PER_INCH, fmtW, isKg, lengthUnit, showW, weightUnit } from '../../store/units.js';
import { prTable } from '../../training/records.js';
import { bodyweight, byDate, latest } from '../../training/results.js';
import { fmtVal, tierOf, tierText } from '../../training/standards.js';
import { cardioList } from './cardio-sheets.js';
import { prRow, testRow } from './rows.js';
/* The lists under Progress: a test's history, all tests, all lifts, and all runs and rucks. */

const backButton = '<button class="back" data-back="#progress">← Progress</button>';

const HUNDREDTHS = 100;

/** The unit of a test's chart, and its stored value in that unit. */
function chartUnit(unit) {
  if (unit === 'time')
    return {
      name: 'min',
      /** Seconds to minutes, with two decimals. */
      convert: seconds => Math.round((seconds / SECONDS_PER_MINUTE) * HUNDREDTHS) / HUNDREDTHS,
    };
  if (unit === 'lb')
    return {
      name: weightUnit(),

      /** Pounds to the user's unit. */
      convert: pounds => Math.round(+showW(pounds)),
    };
  if (unit !== 'in')
    return {
      name: 'reps',
      /** Shown as it is. */
      convert: value => value,
    };
  return {
    name: lengthUnit(),
    /** Inches, or centimeters for someone who uses kilograms. */
    convert: inches => (isKg() ? Math.round(inches * CM_PER_INCH) : inches),
  };
}

/** True when a result reaches at least the first tier. */
const isReady = (type, test) =>
  !!test && (tierOf(type, test.value, state.settings.bracket) ?? -1) >= 0;

/** #progress/test/<type> */
export function viewTestDetail(type) {
  const { label, unit, tiers, lower: isLowerBetter } = TESTS[type];
  const results = state.tests.filter(test => test.type === type).sort(byDate);
  const newest = results[0];
  const { name: unitName, convert } = chartUnit(unit);
  const points = [...results]
    .reverse()
    .map(({ value, date }) => ({ y: convert(value), label: shortDay(date) }));
  const tierLine = tierText(type, state.settings.bracket, newest ? newest.value : null);
  return `${backButton}<div class="cyc-head"><h2>${esc(label)}</h2></div>
    <div class="card stack mt10"><div class="row"><div class="grow"><span class="eyebrow">Latest</span><div class="big-v">${newest ? fmtVal(type, newest.value) : '—'}</div><span class="muted fs13">${newest ? esc(fmtDate(newest.date)) : 'Not tested yet'}</span></div><button class="btn primary small" data-logtest="${type}">+ Log</button></div>
    ${tiers ? `<p class="m0 fs14 ${isReady(type, newest) ? 'c-ok' : ''}">${esc(tierLine)}</p>` : ''}</div>
    <h3 class="mt14">Over time (${unitName}${isLowerBetter ? ', lower is better' : ''})</h3>${historyChart(points, unitName)}
    <div class="sec-h"><h2>History</h2></div><div class="list">${results.map(testRow).join('') || '<p class="empty">No results yet. Tap + Log to add one.</p>'}</div>`;
}

/** One test with its newest result and tier. */
function testTile([type, { label }]) {
  const newest = latest(type);
  const tierLine = tierText(type, state.settings.bracket, newest ? newest.value : null);
  const dateLine = newest ? fmtDate(newest.date) : 'Not tested yet';
  return `<a class="stat nodeco cinherit" href="#progress/test/${type}" data-test="${type}"><span class="k">${esc(label)}</span><span class="v">${newest ? fmtVal(type, newest.value) : '—'}</span><span class="s ${isReady(type, newest) ? 'good' : ''}">${esc(tierLine || dateLine)}</span></a>`;
}

/** One Combine with its total. */
const combineRow = ({ tot: total, date, br: bracket }) =>
  `<div class="hrow"><div class="t"><b>${total} / ${COMBINE_MAX}</b><span>${fmtDate(date)} · ${bracket === 'F' ? 'Female' : 'Male'} bracket</span></div></div>`;

/** #progress/tests */
export function viewTestHistory() {
  const weight = bodyweight();
  const tests = [...state.tests].sort(byDate).map(testRow).join('');
  const combines = [...state.combine].sort(byDate).map(combineRow).join('');
  return `${backButton}<div class="sec-h page-h mt4"><h2>Tests</h2><button class="btn small primary" id="tAddBtn">+ Log a test</button></div>
    <div class="stat-grid">${Object.entries(TESTS).map(testTile).join('')}
  <div class="stat"><span class="k">Bodyweight</span><span class="v">${weight ? fmtW(weight) : '—'}</span><span class="s">Weigh in from ＋ or Body</span></div></div>
    <div class="sec-h"><h2>Test History</h2></div>
    <div class="list mt10">${tests || '<p class="empty">No tests logged yet. The Entry Week sets your first numbers.</p>'}</div>
    <div class="sec-h"><h2>Combine History</h2></div><div class="list">${combines || '<p class="empty">Score a Combine from ＋ → Run the Combine.</p>'}</div>`;
}

/** #progress/prs */
export function viewPRList() {
  const rows = prTable().map(prRow).join('');
  return `${backButton}<div class="sec-h page-h mt4"><h2>Lift PRs</h2><button class="btn small primary" id="logLift">+ Log a lift</button></div><p class="muted m0">Every lift you've logged. Tap one for its chart.</p><div class="list mt10">${rows || '<p class="empty">Log sets inside a session and your PRs build here.</p>'}</div>`;
}

/** #progress/runs */
export function viewRunList() {
  const rows = cardioList();
  return `${backButton}<div class="sec-h page-h mt4"><h2>Runs and Rucks</h2><button class="btn small primary" id="cAddBtn">+ Log</button></div><p class="muted m0">Newest first. Tap one to delete it.</p><div class="list mt10">${rows || '<p class="empty">Log a run or ruck with the ＋ button.</p>'}</div>`;
}
