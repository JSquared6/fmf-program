import { trendChart } from '../../lib/charts.js';
import { addDays, eachDay, fmtDate, shortDay } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { trimN } from '../../lib/numbers.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, showLen, weightUnit } from '../../store/units.js';
import { lastOf, rateWords, trendOf, weightRate } from '../../training/body.js';
import { dashData, weighIns } from '../../training/progress-data.js';
import { rangeOf } from '../../training/ranges.js';
import { fmtRatio, heightIn, whtr, whtrBand } from '../../training/standards.js';
import { render } from '../../ui/router.js';
import { fmtHeight, heightSheet } from './height.js';
import { weighSheet } from './weigh-in-sheet.js';
/* #body: weight, waist and height, with their trends. */

const RANGES = { '4w': '4 weeks', '12w': '12 weeks', yr: 'Year' };
const SETTLE_DAYS = 180; // weigh-ins from before the chart settle its smoothed line
const ROWS_SHOWN = 3;
const DOTS_EXPLAINED_FROM = 3; // weigh-ins
const TOP_SCORE_BELOW = 0.5; // waist-to-height ratio

// The choices on this screen last for this visit.
let shownRange = '12w';
let showsAll = false;

/** The smoothed line of a measurement, with a faint dot for each check-in. */
function bodyChart(measure, range, dashboard) {
  const settleFrom = addDays(range.from, -SETTLE_DAYS);
  const from = dashboard.first > settleFrom ? dashboard.first : settleFrom;
  const trend = trendOf(weighIns({ from, to: range.to }, dashboard, measure));
  const byDay = new Map(trend.map(entry => [entry.d, entry]));
  const points = [...eachDay(range.from, range.to)].map(day => {
    const entry = byDay.get(day);
    return { v: entry ? entry.t : null, raw: entry ? [entry.v] : [], label: shortDay(day) };
  });
  const unit = measure === 'bw' ? weightUnit() : lengthUnit();
  return trendChart(points, { dp: 1, unit: ` ${unit}`, plain: true });
}

/** A grey line that says what to do. */
const hint = text => `<p class="muted m0">${text}</p>`;

/** The weight card: the newest weigh-in and its chart. */
function weightCard(range, dashboard) {
  const last = lastOf('bw');
  const count = weighIns(range, dashboard, 'bw').length;
  let chart = hint('No weigh-ins in this range.');
  if (count) chart = bodyChart('bw', range, dashboard);
  if (!last) chart = hint('Weigh in once a week, before you eat or drink, to see your trend.');
  return `<section class="card stack mt12 bd"><div class="bd-h"><b class="big">${last ? esc(fmtW(last.bw)) : 'Weight'}</b><span class="muted fs14">${rateWords(weightRate(dashboard))}</span></div>
      ${chart}
      ${count >= DOTS_EXPLAINED_FROM ? '<p class="muted fs12 m0">Dots are weigh-ins. The line smooths out the daily swings.</p>' : ''}</section>`;
}

/** "Down 1.5 in" over the range, or nothing with a single measurement. */
function waistChange(entries) {
  if (entries.length < 2) return '';
  const change = +trimN(entries[entries.length - 1].v - entries[0].v);
  if (!change) return 'No change';
  return `${change < 0 ? 'Down' : 'Up'} ${trimN(Math.abs(change))} ${lengthUnit()}`;
}

/** The waist to height ratio, in words. */
function ratioText(waist, height) {
  const ratio = waist && height ? whtr(waist, height) : null;
  if (ratio == null) return '<span class="muted">Waist to height</span>';
  const band = whtrBand(ratio).split(' · ')[0].toLowerCase();
  return `Waist to height <b>${fmtRatio(ratio)}</b> <span class="${ratio < TOP_SCORE_BELOW ? 'c-ok' : 'muted'}">${esc(band)}</span>`;
}

/** The waist card: the newest measurement, the ratio and the chart. */
function waistCard(range, dashboard) {
  const last = lastOf('waist');
  const height = heightIn();
  const entries = weighIns(range, dashboard, 'waist');
  let chart = hint('No waist measurements in this range.');
  if (entries.length) chart = bodyChart('waist', range, dashboard);
  if (!last) chart = hint('Add your waist when you weigh in.');
  const title = last ? `${esc(showLen(last.waist))} ${lengthUnit()} waist` : 'Waist';
  return `<section class="card stack mt12 bd"><div class="bd-h"><b class="big">${title}</b><span class="muted fs14">${waistChange(entries)}</span></div>
      ${chart}
      <div class="bd-f"><span>${ratioText(last?.waist, height)}</span><button class="linkbtn" id="htBtn">${height ? `Height ${fmtHeight(height)}` : 'Add your height'}</button></div></section>`;
}

/** One weigh-in. A tap opens it. */
const weighInRow = ({ id, date, bw: weight, waist }) =>
  `<button class="slot wi" data-wi="${esc(id)}"><span>${esc(fmtDate(date))}</span><span class="num">${weight ? esc(fmtW(weight)) : '—'}</span><span class="num">${waist ? `${esc(showLen(waist))} ${lengthUnit()}` : '—'}</span><i aria-hidden="true">›</i></button>`;

/** The weigh-ins, newest first. It starts short, with a button for the rest. */
function weighInList() {
  const entries = [...state.body].sort((a, b) => b.date.localeCompare(a.date));
  if (!entries.length) return '';
  const shown = showsAll ? entries : entries.slice(0, ROWS_SHOWN);
  const more = showsAll ? 'Show fewer' : `See all ${entries.length} weigh-ins`;
  return `<div class="slots mt12">${shown.map(weighInRow).join('')}
    ${entries.length > ROWS_SHOWN ? `<button class="slot more" id="wiAll">${more}</button>` : ''}</div>`;
}

/** #body: weight, waist and height, with every weigh-in. */
export function viewBody() {
  const dashboard = dashData();
  const range = rangeOf(shownRange, dashboard);
  const rangeButtons = Object.entries(RANGES).map(
    ([key, label]) =>
      `<button type="button" data-br="${key}" aria-pressed="${key === shownRange}">${label}</button>`,
  );
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Body</h2><button class="btn primary" id="weighBtn">Weigh in</button></div>
    <div class="seg seg3" role="group" aria-label="Range">${rangeButtons.join('')}</div>
    ${weightCard(range, dashboard)}
    ${waistCard(range, dashboard)}${weighInList()}`;
}

/** Makes #body work. */
export function wireBody() {
  $('#view').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { br: pickedRange, wi: weighInId } = button.dataset;
    if (pickedRange) {
      shownRange = pickedRange;
      render();
    } else if (weighInId) weighSheet(weighInId);
    else if (button.id === 'weighBtn') weighSheet();
    else if (button.id === 'htBtn') heightSheet();
    else if (button.id === 'wiAll') {
      showsAll = !showsAll;
      render();
    }
  });
}
