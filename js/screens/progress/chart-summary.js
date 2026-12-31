import { fmtNum } from '../../lib/numbers.js';
import { plural } from '../../lib/words.js';
import { lengthUnit, weightUnit } from '../../store/units.js';
import { ENOUGH_WEIGH_INS, moreWeighIns } from '../../training/insights.js';
import { burnOver, bw7, sumOver, weighIns } from '../../training/progress-data.js';
import { RANGE_WORDS, weekdays, weeksIn } from '../../training/ranges.js';
import { fmtRatio, heightIn, whtr, whtrBand } from '../../training/standards.js';
/* The words above the chart of a number on Progress: a sentence with the result, and a line on where it comes from. */

const KCAL_STEP = 10; // an estimate: shown to the nearest 10

/** How many of the planned sessions were done. */
function sessionsSummary(range, dashboard) {
  const done = sumOver('sessions', range, dashboard);
  const planned = weekdays(range);
  const percent = planned ? ` (${fmtNum((done / planned) * 100)}%)` : '';
  return {
    top: `${fmtNum(done)} of ${plural(planned, 'planned session')}${percent}`,
    sub: 'Planned is 5 a week, Monday to Friday.',
  };
}

/** The line for a range without timed workouts. */
const noWorkouts = range => `No timed workouts in ${RANGE_WORDS[range.k]}`;

/** The hours trained, in all and for each week. */
function timeSummary(range, dashboard) {
  const hours = sumOver('time', range, dashboard);
  return {
    top:
      hours > 0
        ? `${fmtNum(hours, 1)} h in all, about ${fmtNum(hours / weeksIn(range), 1)} h a week`
        : noWorkouts(range),
    sub: "From the times your sets were checked, or the minutes in a block's title.",
  };
}

/** The estimated calories for each week, or that a weigh-in is missing. */
function burnSummary(range, dashboard) {
  const { kcal, workouts, needsWeighIn } = burnOver(range, dashboard);
  const perWeek = Math.round(kcal / weeksIn(range) / KCAL_STEP) * KCAL_STEP;
  let top = `About ${fmtNum(perWeek)} kcal a week, estimated, from ${plural(workouts, 'workout')}`;
  if (!workouts) top = needsWeighIn ? 'Calories need a weigh-in' : noWorkouts(range);
  return { top, sub: 'An estimate from the time and type of work and your bodyweight.' };
}

const STEADY = 0.05; // rounds to 0.0

/** The 7-day average, and how much it changed. */
function bodyweightSummary(range, dashboard) {
  const entries = weighIns(range, dashboard, 'bw');
  if (!entries.length)
    return { top: `No weigh-ins in ${RANGE_WORDS[range.k]}`, sub: 'Weigh in from the ＋ button.' };
  const last = bw7(entries[entries.length - 1].d, dashboard);
  const average = `7-day average ${fmtNum(last, 1)} ${weightUnit()}`;
  if (entries.length < ENOUGH_WEIGH_INS)
    return { top: average, sub: `${moreWeighIns(entries.length)}.` };
  const change = last - bw7(entries[0].d, dashboard);
  const size = Math.abs(change);
  const words =
    size < STEADY ? 'steady' : `${change < 0 ? 'down' : 'up'} ${fmtNum(size, 1)} ${weightUnit()}`;
  return {
    top: `${average}, ${words} in ${RANGE_WORDS[range.k]}`,
    sub: `From ${entries.length} weigh-ins.`,
  };
}

/** The newest waist measurement, and its ratio to the height. */
function waistSummary(range, dashboard) {
  const entries = weighIns(range, dashboard, 'waist');
  if (!entries.length)
    return {
      top: `No waist measurements in ${RANGE_WORDS[range.k]}`,
      sub: 'Add your waist at a weigh-in.',
    };
  const last = entries[entries.length - 1];
  const latestText = `Latest ${fmtNum(last.v, 1)} ${lengthUnit()}`;
  const height = heightIn();
  const ratio = height ? whtr(last.lb, height) : null;
  if (ratio == null)
    return {
      top: latestText,
      sub: 'Add your height in Settings → Your profile to see the ratio.',
    };
  return {
    top: `${latestText}, ratio ${fmtRatio(ratio)}`,
    sub: `${whtrBand(ratio)}. The chart shows the ratio, with a line at 0.50.`,
  };
}

const SUMMARIES = {
  sessions: sessionsSummary,
  time: timeSummary,
  burn: burnSummary,
  bw: bodyweightSummary,
  waist: waistSummary,
};

/**
 * @param {string} metric a key of METRIC
 * @param {import('../../training/ranges.js').Range} range
 * @param {import('../../training/progress-data.js').Dashboard} dashboard
 * @returns {{ top: string, sub: string }}
 */
export const chartSummary = (metric, range, dashboard) => SUMMARIES[metric](range, dashboard);
