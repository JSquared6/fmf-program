import { esc } from '../../lib/dom.js';
import { fmtNum } from '../../lib/numbers.js';
import { sparkBars, sparkLine } from '../../lib/small-charts.js';
import { plural } from '../../lib/words.js';
import { DASH_RANGES } from '../../store/defaults.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, weightUnit } from '../../store/units.js';
import { ENOUGH_WEIGH_INS, moreWeighIns } from '../../training/insights.js';
import {
  burnOver,
  bw7,
  eventsIn,
  METRIC,
  seriesOf,
  sumOver,
  weighIns,
} from '../../training/progress-data.js';
import { RANGE_LBL, RANGE_WORDS, rangeOf, weekdays, weeksIn } from '../../training/ranges.js';
import { allSets, prEvents } from '../../training/records.js';
import { bodyweight } from '../../training/results.js';
import { fmtRatio, heightIn, strengthRows, whtr } from '../../training/standards.js';
import { arrow } from './change-arrow.js';
import { insightCard } from './insights.js';
/* The tiles at the top of Progress, one for each number in METRIC. */

const NOTHING = '—';
const TWO_WEEKS = 14;
const ONE_WEEK = 7;
const KCAL_STEP = 10; // an estimate: shown to the nearest 10

/**
 * @typedef {object} Tile
 * @property {string} v the number, or a dash
 * @property {string} [unit]
 * @property {string} sub the line under it. Without a number it says how to get one
 * @property {boolean} [html] `sub` is HTML already
 * @property {string} [label] instead of the metric's own
 * @property {string} [mini] its small chart
 */

/** @returns {Tile} */
const emptyTile = sub => ({ v: NOTHING, sub });

/** Small bars: a day each for a one-week range, else a week each. */
const miniBars = (metric, range, dashboard) =>
  sparkBars(seriesOf(metric, range, range.k === 'wk' ? 'd' : 'w', dashboard).map(point => point.v));

/** How many of the planned sessions were done. */
function sessionsTile(range, dashboard) {
  const done = sumOver('sessions', range, dashboard);
  const planned = weekdays(range);
  if (!done && !dashboard.done.size) return emptyTile('Finish a session to count it');
  return {
    v: fmtNum(done),
    unit: planned ? ` / ${planned}` : '',
    sub: planned ? `${fmtNum((done / planned) * 100)}% of planned` : 'none planned yet this week',
    mini: miniBars('sessions', range, dashboard),
  };
}

/** The hours trained. */
function timeTile(range, dashboard) {
  const hours = sumOver('time', range, dashboard);
  if (!(hours > 0)) return emptyTile('Finish a workout to see your time');
  return {
    v: fmtNum(hours, 1),
    unit: ' h',
    sub:
      range.days >= TWO_WEEKS
        ? `about ${fmtNum(hours / weeksIn(range), 1)} h a week`
        : `in ${RANGE_WORDS[range.k]}`,
    mini: miniBars('time', range, dashboard),
  };
}

/** The estimated calories: a week's average, or the total of a shorter range. */
function burnTile(range, dashboard) {
  const { kcal, workouts, needsWeighIn } = burnOver(range, dashboard);
  if (!workouts)
    return emptyTile(
      needsWeighIn ? 'Calories need a weigh-in' : 'Finish a workout to see an estimate',
    );
  const isPerWeek = range.days >= ONE_WEEK;
  const shown = isPerWeek ? kcal / weeksIn(range) : kcal;
  return {
    v: `~${fmtNum(Math.round(shown / KCAL_STEP) * KCAL_STEP)}`,
    unit: isPerWeek ? ' /wk' : ' kcal',
    sub: plural(workouts, 'timed workout'),
    mini: miniBars('burn', range, dashboard),
  };
}

/** The 7-day average, with a small chart. */
function bodyweightTile(range, dashboard, isBig) {
  const entries = weighIns(range, dashboard, 'bw');
  if (!entries.length)
    return emptyTile(
      dashboard.body.size ? 'No weigh-in in this range' : 'Weigh in from the ＋ button',
    );
  const averages = entries.map(entry => bw7(entry.d, dashboard));
  const last = averages[averages.length - 1];
  const change = arrow(last - averages[0], ` ${weightUnit()}`, 'down');
  return {
    v: fmtNum(last, 1),
    unit: ` ${weightUnit()}`,
    sub:
      entries.length >= ENOUGH_WEIGH_INS
        ? `${change} in ${RANGE_WORDS[range.k]}`
        : moreWeighIns(entries.length),
    html: true,
    label: isBig ? 'Bodyweight · 7-day avg' : 'Bodyweight',
    mini: sparkLine(averages),
  };
}

/** The newest waist measurement, with the ratio to the height. */
function waistTile(range, dashboard) {
  const entries = weighIns(range, dashboard, 'waist');
  if (!entries.length)
    return emptyTile(
      dashboard.body.size ? 'Add your waist at a weigh-in' : 'Weigh in from the ＋ button',
    );
  const last = entries[entries.length - 1];
  const height = heightIn();
  const ratio = height ? whtr(last.lb, height) : null;
  const ratioText = ratio == null ? '' : `ratio ${fmtRatio(ratio)}`;
  const change = entries.length > 1 ? arrow(last.v - entries[0].v, ` ${lengthUnit()}`, 'down') : '';
  return {
    v: fmtNum(last.v, 1),
    unit: ` ${lengthUnit()}`,
    sub: [height ? ratioText : 'add height for the ratio', change].filter(Boolean).join(' · '),
    html: true,
    mini: sparkLine(entries.map(entry => (height ? whtr(entry.lb, height) : entry.v))),
  };
}

/** The new records, and the last one. */
function recordsTile(range) {
  const events = prEvents();
  if (!events.length && !allSets().length) return emptyTile('Log sets to track PRs');
  const recent = eventsIn(range, events);
  const [newest] = recent;
  return {
    v: fmtNum(recent.length),
    unit: ' new',
    sub: newest
      ? `Latest: ${newest.name} ${fmtW(newest.w)} × ${newest.r}`
      : `None in ${RANGE_WORDS[range.k]} yet`,
  };
}

/** How many lifts reached their target. */
function strengthTile() {
  const rows = strengthRows();
  if (!rows.length)
    return emptyTile(
      bodyweight() ? 'Log a squat, bench or deadlift 1RM' : 'Log a 1RM test and a weigh-in',
    );
  const withTarget = rows.filter(row => row.target);
  const reached = withTarget.filter(row => row.x >= row.target);
  /** How many times the bodyweight a lift is. */
  const timesBodyweight = row => `${row.x.toFixed(2)}×`;
  return {
    v: withTarget.length ? `${reached.length}/${withTarget.length}` : timesBodyweight(rows[0]),
    unit: withTarget.length ? ' at Proven' : '',
    sub: rows.map(row => `${row.label.split(' ')[0]} ${timesBodyweight(row)}`).join(' · '),
  };
}

/** @type {Record<string, (range: object, dashboard: object, isBig: boolean) => Tile>} */
const TILES = {
  sessions: sessionsTile,
  time: timeTile,
  burn: burnTile,
  bw: bodyweightTile,
  waist: waistTile,
  prs: recordsTile,
  strength: strengthTile,
};

/** One tile. A tap opens its chart. */
function tileHTML(metric, range, dashboard, isBig) {
  const { v: value, unit, sub, html: isHTML, label, mini } = TILES[metric](range, dashboard, isBig);
  return `<a class="dash-tile${isBig ? ' big' : ''}" href="#progress/chart/${metric}" data-metric="${metric}"><div class="dt-txt"><span class="k">${esc(label || METRIC[metric].label)}</span>
    <span class="v">${esc(value)}${unit && value !== NOTHING ? `<small>${esc(unit)}</small>` : ''}</span><span class="s">${isHTML ? sub : esc(sub)}</span></div>${isBig && mini ? `<div class="dt-mini">${mini}</div>` : ''}</a>`;
}

/** The buttons that pick the range. @param {string} picked a key of RANGE_LBL */
export const rangeChips = picked =>
  `<div class="chips range" role="group" aria-label="Range">${DASH_RANGES.map(
    key =>
      `<button class="chip" data-range="${key}" aria-pressed="${key === picked}">${RANGE_LBL[key]}</button>`,
  ).join('')}</div>`;

/** The top of Progress: the range buttons, the numbers the user starred (large, with a small chart), the others, and an insight. */
export function dashTop(dashboard) {
  const range = rangeOf(state.settings.ui.range, dashboard);
  const { focus, order } = state.settings.dash;
  /** Several tiles, all large or all small. */
  const tiles = (metrics, isBig) =>
    metrics.map(metric => tileHTML(metric, range, dashboard, isBig)).join('');
  const others = order.filter(metric => !focus.includes(metric));
  const starred = `<div class="eyebrow mt12 mb6">★ Your focus</div><div class="focus">${tiles(focus, true)}</div>`;
  const rest = `<details class="more-tiles mt8"${focus.length ? '' : ' open'}><summary>All numbers</summary><div class="tiles mt8">${tiles(others, false)}</div></details>`;
  return `${rangeChips(range.k)}${range.note ? `<p class="adapt">${esc(range.note)}</p>` : ''}
    ${focus.length ? starred : ''}
    ${others.length ? rest : ''}
    ${insightCard(dashboard)}`;
}
