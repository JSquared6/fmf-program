import { historyChart } from '../../lib/charts.js';
import { fmtDate } from '../../lib/dates.js';
import { fmtW, showW, weightUnit } from '../../store/units.js';
import { prTable, series } from '../../training/records.js';
import { sheet, sheetHead } from '../../ui/sheet.js';

/** "2026-12-30" as "12/30", short enough for a chart. */
const monthAndDay = day => day.split('-').slice(1).map(Number).join('/');

/** One record of the exercise. */
const recordTile = (label, value, detail) =>
  `<div class="stat"><span class="k">${label}</span><span class="v">${value}</span><span class="s">${detail}</span></div>`;

/** A weight in the user's unit, without decimals. */
const wholeWeight = pounds => Math.round(+showW(pounds));

/** The best of each kind. @param {object} [record] from prTable() */
function recordTiles(record) {
  if (!record) return '<p class="empty">Nothing logged for this exercise yet.</p>';
  const { w: heaviest, wr: reps, wd: heaviestDay, e: estimate, ed: estimateDay } = record;
  const { r: mostReps, rd: repsDay, vol: volume, vd: volumeDay } = record;
  const volumeText = `${wholeWeight(volume).toLocaleString()} ${weightUnit()}`;
  return `<div class="stat-grid">
      ${heaviest ? recordTile('Heaviest', fmtW(heaviest), `× ${reps || '?'} · ${fmtDate(heaviestDay)}`) : ''}
      ${estimate ? recordTile('Est. 1RM', `${wholeWeight(estimate)} ${weightUnit()}`, fmtDate(estimateDay)) : ''}
      ${mostReps ? recordTile('Most reps', mostReps, fmtDate(repsDay)) : ''}
      ${volume ? recordTile('Best session volume', volumeText, fmtDate(volumeDay)) : ''}
    </div>`;
}

/** Opens one exercise's records and charts. @param {string} name */
export function showProgress(name) {
  const days = series(name);
  const record = prTable(true).find(other => other.name === name);
  const isWeighted = days.some(day => day.w > 0);
  /** The days that have `key`, as points in the weight unit on screen. */
  const weightPoints = key =>
    days
      .filter(day => day[key])
      .map(day => ({ y: wholeWeight(day[key]), label: monthAndDay(day.date) }));
  /** The most reps of each day, for the chart of a bodyweight exercise. */
  const repPoints = () => days.map(day => ({ y: day.r, label: monthAndDay(day.date) }));
  const mainChart = isWeighted
    ? `<h3>Estimated 1RM (${weightUnit()})</h3>${historyChart(weightPoints('e'), weightUnit())}`
    : `<h3>Best set (reps)</h3>${historyChart(repPoints(), 'reps')}`;
  const volumeChart = `<h3>Session volume (${weightUnit()})</h3>${historyChart(weightPoints('vol'), weightUnit())}`;
  sheet(`${sheetHead(name)}
    ${recordTiles(record)}
    ${mainChart}
    ${isWeighted ? volumeChart : ''}
    <p class="muted fs12 m0">Estimated 1RM uses the Epley formula on sets of 12 reps or fewer. It's a tracking guide, not a test. Your real 1RMs come from testing days.</p>`);
}
