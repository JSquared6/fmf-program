import { trendChart } from '../../lib/charts.js';
import { addDays, dayGap, fmtDate, today } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { fmtNum, mean } from '../../lib/numbers.js';
import { mmss } from '../../lib/time.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, showLen, showW, weightUnit } from '../../store/units.js';
import { ENOUGH_WEIGH_INS, RECOMP, recompWords } from '../../training/insights.js';
import { dayVal, weighIns } from '../../training/progress-data.js';
import { buckets } from '../../training/ranges.js';
import { bodyweight, bwOn, byDate } from '../../training/results.js';
import { strengthRows } from '../../training/standards.js';
import { strengthBars } from './strength-bars.js';
/* The insights: numbers from different parts of the log, compared with each other. To add one, write a function that returns an
   Insight and put it in INSIGHTS. */

/**
 * @typedef {object} Insight
 * @property {string} id
 * @property {string} title
 * @property {boolean} ready there is enough logged to show it
 * @property {string} need what to log first, when it isn't ready
 * @property {string} [head]
 * @property {string} [line]
 * @property {string} [body] HTML
 */

const RECOMP_DAYS = 84; // 12 weeks
const RECOMP_SPAN_DAYS = 21; // from the first waist measurement to the last

/** The two charts of bodyweight vs waist, and which of the four usual combinations it is. */
function recompHTML(range, dashboard, currentKey) {
  const days = buckets(range, 'd');
  const weightPoints = days.map(({ label, from }) => ({
    label,
    v: dayVal('bw', from, dashboard),
  }));
  const waistPoints = days.map(({ label, from }) => {
    const waist = mean(dashboard.body.get(from)?.waist ?? []);
    return { label, v: waist == null ? null : +showLen(waist) };
  });
  const chips = Object.entries(RECOMP).map(
    ([key, [weight, waist]]) =>
      `<span class="rc" aria-current="${key === currentKey}">${weight}<br>${waist}</span>`,
  );
  return `<p class="eyebrow m0 mt8">Bodyweight (${weightUnit()})</p>${trendChart(weightPoints, { unit: ` ${weightUnit()}`, dp: 1 })}<p class="eyebrow m0 mt8">Waist (${lengthUnit()})</p>${trendChart(waistPoints, { unit: ` ${lengthUnit()}`, dp: 1 })}
        <div class="rc-chips">${chips.join('')}</div>`;
}

/** How much the weight changed from the first entry to the last, in pounds. */
const changeOver = entries => entries[entries.length - 1].lb - entries[0].lb;

/** Bodyweight vs waist, the last 12 weeks. */
function recompInsight(dashboard) {
  const to = today();
  const range = { k: '12w', from: addDays(to, 1 - RECOMP_DAYS), to, days: RECOMP_DAYS };
  const weights = weighIns(range, dashboard, 'bw');
  const waists = weighIns(range, dashboard, 'waist');
  const count = waists.length;
  const span = count ? dayGap(waists[0].d, waists[count - 1].d) : 0;
  const soFar = count ? ` (${count} so far${span ? `, over ${span} days` : ''})` : '';
  const insight = {
    id: 'recomp',
    title: 'Bodyweight vs waist · 12 wk',
    ready:
      weights.length >= ENOUGH_WEIGH_INS && count >= ENOUGH_WEIGH_INS && span >= RECOMP_SPAN_DAYS,
    need: `Weigh in with your waist at least 3 times over 3 weeks${soFar}.`,
  };
  if (!insight.ready) return insight;
  const { key, head, line } = recompWords(changeOver(weights), changeOver(waists));
  return { ...insight, head, line, body: recompHTML(range, dashboard, key) };
}

const ALL_MAIN_LIFTS = 3;

/** The headline about strength: how many lifts reached their target. */
function strengthHead(rows) {
  const withTarget = rows.filter(row => row.target);
  const reached = withTarget.filter(row => row.x >= row.target);
  if (!withTarget.length) return `${rows[0].label} at ${rows[0].x.toFixed(2)}× bodyweight.`;
  if (reached.length < withTarget.length)
    return `${reached.length} of ${withTarget.length} lifts at Proven.`;
  const lifts = withTarget.length === ALL_MAIN_LIFTS ? 'three lifts' : 'your tested lifts';
  return `All ${lifts} at Proven or better.`;
}

/** Lifts as multiples of the bodyweight. */
function strengthInsight() {
  const rows = strengthRows();
  const insight = {
    id: 'strength',
    title: 'Strength vs bodyweight',
    ready: rows.length > 0,
    need: bodyweight()
      ? 'Log a back squat, bench press or deadlift 1RM test.'
      : 'Log a 1RM test and a weigh-in.',
  };
  if (!insight.ready) return insight;
  return {
    ...insight,
    head: strengthHead(rows),
    line: rows.map(row => `${row.label} ${row.x.toFixed(2)}×`).join(' · '),
    body: strengthBars(rows),
  };
}

/** The book's rule: carry up to a third of your bodyweight. All are percents of bodyweight. */
const RUCK_RULE = { mark: 33.3, most: 34, barEnd: 50 };

/** The newest ruck's pack, next to the bodyweight. */
function ruckInsight() {
  const [ruck] = state.cardio
    .filter(run => run.kind === 'ruck' && run.pack)
    .sort((a, b) => b.date.localeCompare(a.date));
  const weight = ruck && bwOn(ruck.date);
  const insight = {
    id: 'ruck',
    title: 'Ruck load vs bodyweight',
    ready: !!weight,
    need: ruck
      ? 'Log a weigh-in on or before your ruck.'
      : 'Log a ruck with its pack weight from the ＋ button.',
  };
  if (!insight.ready) return insight;
  const percent = (ruck.pack / weight) * 100;
  const isInside = percent <= RUCK_RULE.most;
  /** A place on the ruck's bar, in percent. */
  const onBar = value => ((value / RUCK_RULE.barEnd) * 100).toFixed(1);
  return {
    ...insight,
    head: `${fmtW(ruck.pack)} pack is ${fmtNum(percent)}% of your bodyweight`,
    line: isInside ? "Inside the book's one-third rule." : "More than the book's one-third rule.",
    body: `<div class="sbar mt8"><span class="${isInside ? 'ok' : ''}" data-pct="${onBar(Math.min(RUCK_RULE.barEnd, percent))}"></span><i class="mark" data-left="${onBar(RUCK_RULE.mark)}"></i></div><p class="muted fs12 m0 mt4">The mark is one third of bodyweight. Ruck on ${esc(fmtDate(ruck.date))}.</p>`,
  };
}

const LAST_TESTS_SHOWN = 8;

/** One 2-mile test, with the bodyweight on that day. */
function twoMileRow({ value, date }) {
  const weight = bwOn(date);
  return `<div class="hrow"><div class="t"><b>${esc(mmss(value))}</b><span>${esc(fmtDate(date))}</span></div><span class="muted">${weight ? esc(fmtW(weight)) : '—'}</span></div>`;
}

/** The headline about the 2-mile: the first and the newest time. */
function twoMileHead(first, last) {
  const change = last.value - first.value;
  const difference = Math.abs(change);
  const words = difference < 1 ? '' : ` (${mmss(difference)} ${change < 0 ? 'faster' : 'slower'})`;
  return `2-mile ${mmss(first.value)} to ${mmss(last.value)}${words}`;
}

/** The 2-mile times next to the bodyweight. */
function twoMileInsight() {
  const tests = state.tests.filter(test => test.type === 'two').sort((a, b) => byDate(b, a));
  const insight = {
    id: 'two',
    title: '2-mile vs bodyweight',
    ready: tests.length >= 2,
    need: `Log 2 two-mile tests (${tests.length} so far).`,
  };
  if (!insight.ready) return insight;
  const first = tests[0];
  const last = tests[tests.length - 1];
  const weightBefore = bwOn(first.date);
  const weightAfter = bwOn(last.date);
  return {
    ...insight,
    head: twoMileHead(first, last),
    line:
      weightBefore && weightAfter
        ? `Bodyweight ${showW(weightBefore)} to ${showW(weightAfter)} ${weightUnit()} over the same tests.`
        : 'Weigh in near each test to compare bodyweight.',
    body: `<div class="list mt8">${tests.slice(-LAST_TESTS_SHOWN).reverse().map(twoMileRow).join('')}</div>`,
  };
}

const INSIGHTS = [recompInsight, strengthInsight, ruckInsight, twoMileInsight];

/** Every insight, in the order of the screen. @param {import('../../training/progress-data.js').Dashboard} dashboard */
export const insightList = dashboard => INSIGHTS.map(insight => insight(dashboard));
