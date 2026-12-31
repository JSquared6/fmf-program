import { barChart, trendChart } from '../../lib/charts.js';
import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { fmtNum } from '../../lib/numbers.js';
import { ring } from '../../lib/small-charts.js';
import { plural } from '../../lib/words.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, weightUnit } from '../../store/units.js';
import {
  dashData,
  eventsIn,
  grpFor,
  METRIC,
  seriesOf,
  sumOver,
} from '../../training/progress-data.js';
import { buckets, RANGE_WORDS, rangeOf, weekdays } from '../../training/ranges.js';
import { prEvents } from '../../training/records.js';
import { bodyweight } from '../../training/results.js';
import { heightIn, strengthRows } from '../../training/standards.js';
import { chartSummary } from './chart-summary.js';
import { strengthBars } from './strength-bars.js';
import { rangeChips } from './tiles.js';
/* #progress/chart/<metric>: one number from Progress as a large chart. */

/** How a chart can group its days: the button, what the bars are, and whose total each one is. */
const GROUPINGS = {
  d: { button: 'Daily', bars: 'days', whose: "day's" },
  w: { button: 'Weekly', bars: 'weeks', whose: "week's" },
  m: { button: 'Monthly', bars: 'months', whose: "month's" },
};

const SESSIONS_PER_WEEK = 5;
const TOP_SCORE_RATIO = 0.5; // the waist-to-height ratio to stay under
const RECORDS_SHOWN = 30;

/** Says why the chart groups the days in another way than was picked. */
const adaptNote = note => (note ? `<p class="adapt">${esc(note)}</p>` : '');

/** The buttons for days, weeks and months. */
const groupingButtons = picked =>
  `<div class="seg seg3 mt12" role="group" aria-label="Group by">${Object.entries(GROUPINGS)
    .map(
      ([key, { button }]) =>
        `<button type="button" data-grp="${key}" aria-pressed="${key === picked}">${button}</button>`,
    )
    .join('')}</div>`;

/** A metric that adds up, as bars. */
function sumChart(metric, points, grouping) {
  const { unit, dp } = METRIC[metric];
  const hasPlan = metric === 'sessions' && grouping === 'w';
  const { bars, whose } = GROUPINGS[grouping];
  const chart = barChart(points, {
    ref: hasPlan ? SESSIONS_PER_WEEK : null,
    refLabel: 'planned',
    unit,
    dp,
    what: bars,
  });
  return `${chart}<p class="muted fs13 m0 mt6">Each bar is the ${whose} total.</p>`;
}

/** The chart of the bodyweight, and what its points are. */
function weightChart(points, grouping) {
  const words =
    grouping === 'd'
      ? 'The line is the 7-day average. Faint dots are each weigh-in.'
      : 'Each point is the average of the weigh-ins in it.';
  return `${trendChart(points, { unit: ` ${weightUnit()}`, dp: 1 })}<p class="muted fs13 m0 mt6">${words}</p>`;
}

/** The waist as a ratio to height, or in the unit on screen while the height isn't known. */
const waistChart = points =>
  heightIn()
    ? trendChart(points, {
        dp: 2,
        ref: TOP_SCORE_RATIO,
        refLabel: TOP_SCORE_RATIO.toFixed(2),
      })
    : trendChart(points, { unit: ` ${lengthUnit()}`, dp: 1 });

/** The chart that fits this number. */
function metricChart(metric, points, grouping) {
  if (metric === 'bw') return weightChart(points, grouping);
  return metric === 'waist' ? waistChart(points) : sumChart(metric, points, grouping);
}

/** The share of the planned sessions that is done, as a ring. */
function plannedCard(range, dashboard) {
  const done = sumOver('sessions', range, dashboard);
  const planned = weekdays(range);
  if (!planned) return '';
  const percent = (done / planned) * 100;
  return `<div class="card row mt12">${ring(percent, `${fmtNum(percent)}% of planned sessions done`)}<div class="grow"><b>Done in ${esc(RANGE_WORDS[range.k])}</b><p class="muted fs13 m0">${fmtNum(done)} of ${planned} planned</p></div></div>`;
}

/** The page of one chart: its summary, its buttons and the chart. */
function chartHTML(metric, range, dashboard) {
  const { g: grouping, note } = grpFor(metric, range);
  const points = seriesOf(metric, range, grouping, dashboard);
  const { top, sub } = chartSummary(metric, range, dashboard);
  return `<p class="ch-sum">${top}</p><p class="muted fs14 m0">${esc(sub)}</p>
    ${groupingButtons(grouping)}
    <div class="mt10">${rangeChips(range.k)}</div>${adaptNote(note || range.note)}${metricChart(metric, points, grouping)}${metric === 'sessions' ? plannedCard(range, dashboard) : ''}`;
}

/** One record. A tap opens the exercise's progress. */
const recordRow = ({ name, date, w: pounds, r: reps }) =>
  `<button class="li" data-prog="${esc(name)}"><span class="pr-tag">PR</span><div class="t"><b>${esc(name)}</b><span>${fmtDate(date)}</span></div><span class="num">${esc(fmtW(pounds))} × ${esc(reps)}</span></button>`;

/** The new records in this range: how many, a chart of when, and the newest ones. */
function recordsHTML(range) {
  const records = eventsIn(range, prEvents());
  const { g: grouping, note } = grpFor('prs', range);
  const points = buckets(range, grouping).map(bucket => ({
    label: bucket.label,
    v: eventsIn(bucket, records).length,
  }));
  const words = esc(RANGE_WORDS[range.k]);
  const rows = records.slice(0, RECORDS_SHOWN).map(recordRow).join('');
  return `<p class="ch-sum">${plural(records.length, 'new PR')} in ${words}</p><p class="muted fs14 m0">A PR here is a heavier weight than you'd lifted before on that exercise.</p>
    <div class="mt10">${rangeChips(range.k)}</div>${adaptNote(note)}
    ${records.length ? barChart(points, { what: GROUPINGS[grouping].bars }) : ''}
    <div class="list mt12">${rows || `<p class="empty">No new PRs in ${words}. Pick a longer range, or keep logging your sets.</p>`}</div>
    <p class="muted fs13">Tap a lift to see its estimated 1RM over time.</p>`;
}

/** The lifts as multiples of the bodyweight, or what to log first. */
function strengthHTML(range) {
  const rows = strengthRows();
  const chips = `<div class="mt12">${rangeChips(range.k)}</div>`;
  if (!rows.length) {
    const need = bodyweight()
      ? 'Log a back squat, bench press or deadlift 1RM test'
      : 'Log a 1RM test and a weigh-in';
    return `<p class="empty">${need} to see your lifts as multiples of bodyweight.</p>${chips}`;
  }
  const people = state.settings.bracket === 'F' ? 'women' : 'men';
  return `<p class="ch-sum">Your latest 1RMs ÷ your latest bodyweight</p><p class="muted fs14 m0">The mark is the book's Proven tier for ${people}.</p>${strengthBars(rows)}${chips}`;
}

/** @param {string} metric a key of METRIC */
export function viewChart(metric) {
  const dashboard = dashData();
  const range = rangeOf(state.settings.ui.range, dashboard);
  let content;
  if (metric === 'strength') content = strengthHTML(range);
  else if (metric === 'prs') content = recordsHTML(range);
  else content = chartHTML(metric, range, dashboard);
  return `<button class="back" data-back="#progress">← Progress</button><div class="cyc-head"><h2>${esc(METRIC[metric].label)}</h2></div>${content}`;
}
