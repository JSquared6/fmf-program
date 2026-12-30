import { barChart, trendChart } from '../../lib/charts.js';
import { eachDay, fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { fmtNum } from '../../lib/numbers.js';
import { ring } from '../../lib/small-charts.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, weightUnit } from '../../store/units.js';
import {
  bw7,
  dashData,
  grpFor,
  METRIC,
  seriesOf,
  sumOver,
  weighIns,
} from '../../training/progress-data.js';
import { buckets, RANGE_WORDS, rangeOf, weekdays, weeksIn } from '../../training/ranges.js';
import { prEvents } from '../../training/records.js';
import { bodyweight } from '../../training/results.js';
import { fmtRatio, heightIn, strengthRows, whtr, whtrBand } from '../../training/standards.js';
import { strengthBars } from './strength-bars.js';
import { rangeChips } from './tiles.js';

export function viewChart(id) {
  const D = dashData(),
    r = rangeOf(state.settings.ui.range, D),
    m = METRIC[id];
  const back = `<button class="back" data-back="#progress">← Progress</button>`;
  let h = `${back}<div class="cyc-head"><h2>${esc(m.label)}</h2></div>`;
  if (id === 'strength') return h + strengthChart() + `<div class="mt12">${rangeChips(r.k)}</div>`;
  if (id === 'prs') return h + prChart(r, D);
  const { g, note } = grpFor(id, r),
    pts = seriesOf(id, r, g, D);
  const sum = chartSummary(id, r, D, g);
  h += `<p class="ch-sum">${sum.top}</p>${sum.sub ? `<p class="muted fs14 m0">${esc(sum.sub)}</p>` : ''}
    <div class="seg seg3 mt12" role="group" aria-label="Group by">${[
      ['d', 'Daily'],
      ['w', 'Weekly'],
      ['m', 'Monthly'],
    ]
      .map(
        ([k, l]) => `<button type="button" data-grp="${k}" aria-pressed="${k === g}">${l}</button>`,
      )
      .join('')}</div>
    <div class="mt10">${rangeChips(r.k)}</div>${note || r.note ? `<p class="adapt">${esc(note || r.note)}</p>` : ''}`;
  if (m.bar)
    h += barChart(pts, {
      ref: id === 'sessions' ? (g === 'w' ? 5 : null) : null,
      refLabel: 'planned',
      unit: m.unit,
      dp: m.dp,
      what: g === 'd' ? 'days' : g === 'w' ? 'weeks' : 'months',
    });
  else
    h += trendChart(pts, {
      unit:
        id === 'bw' ? ' ' + weightUnit() : id === 'waist' && heightIn() ? '' : ' ' + lengthUnit(),
      dp: id === 'waist' && heightIn() ? 2 : 1,
      ref: id === 'waist' && heightIn() ? 0.5 : null,
      refLabel: '0.50',
    });
  if (m.sum)
    h += `<p class="muted fs13 m0 mt6">Each bar is the ${g === 'd' ? "day's" : g === 'w' ? "week's" : "month's"} total.</p>`;
  else if (id === 'bw')
    h += `<p class="muted fs13 m0 mt6">${g === 'd' ? 'The line is the 7-day average. Faint dots are each weigh-in.' : 'Each point is the average of the weigh-ins in it.'}</p>`;
  h += chartExtra(id, r, D, pts);
  return h;
}

function chartSummary(id, r, D, g) {
  const days = `${r.days} day${r.days === 1 ? '' : 's'}`;
  if (id === 'sessions') {
    const n = sumOver('sessions', r, D),
      p = weekdays(r);
    return {
      top: `${fmtNum(n)} of ${p} planned session${p === 1 ? '' : 's'}${p ? ` (${fmtNum((n / p) * 100)}%)` : ''}`,
      sub: 'Planned is 5 a week, Monday to Friday.',
    };
  }
  if (id === 'time') {
    const h = sumOver('time', r, D);
    return {
      top:
        h > 0
          ? `${fmtNum(h, 1)} h in all, about ${fmtNum(h / weeksIn(r), 1)} h a week`
          : `No timed workouts in ${RANGE_WORDS[r.k]}`,
      sub: "From the times your sets were checked, or the minutes in a block's title.",
    };
  }
  if (id === 'burn') {
    let k = 0,
      n = 0,
      need = false;
    for (const d of eachDay(r.from, r.to)) {
      const x = D.train.get(d);
      if (x) {
        k += x.kcal;
        n += x.n;
        need = need || x.need;
      }
    }
    return {
      top: n
        ? `About ${fmtNum(Math.round(k / weeksIn(r) / 10) * 10)} kcal a week, estimated, from ${n} workout${n === 1 ? '' : 's'}`
        : need
          ? 'Calories need a weigh-in'
          : `No timed workouts in ${RANGE_WORDS[r.k]}`,
      sub: 'An estimate from the time and type of work and your bodyweight.',
    };
  }
  if (id === 'bw') {
    const w = weighIns(r, D, 'bw');
    if (!w.length)
      return { top: `No weigh-ins in ${RANGE_WORDS[r.k]}`, sub: 'Weigh in from the ＋ button.' };
    const last = bw7(w[w.length - 1].d, D),
      first = bw7(w[0].d, D),
      dv = last - first;
    return {
      top:
        w.length >= 3
          ? `7-day average ${fmtNum(last, 1)} ${weightUnit()}, ${Math.abs(dv) < 0.05 ? 'steady' : `${dv < 0 ? 'down' : 'up'} ${fmtNum(Math.abs(dv), 1)} ${weightUnit()}`} in ${RANGE_WORDS[r.k]}`
          : `7-day average ${fmtNum(last, 1)} ${weightUnit()}`,
      sub:
        w.length >= 3
          ? `From ${w.length} weigh-ins.`
          : `Log ${3 - w.length} more weigh-in${w.length === 2 ? '' : 's'} to see a trend.`,
    };
  }
  if (id === 'waist') {
    const w = weighIns(r, D, 'waist'),
      h = heightIn();
    if (!w.length)
      return {
        top: `No waist measurements in ${RANGE_WORDS[r.k]}`,
        sub: 'Add your waist at a weigh-in.',
      };
    const last = w[w.length - 1],
      ratio = h ? whtr(last.lb, h) : null;
    return {
      top: `Latest ${fmtNum(last.v, 1)} ${lengthUnit()}${ratio != null ? `, ratio ${fmtRatio(ratio)}` : ''}`,
      sub:
        ratio != null
          ? `${whtrBand(ratio)}. The chart shows the ratio, with a line at 0.50.`
          : 'Add your height in Settings → Your profile to see the ratio.',
    };
  }
  return { top: '', sub: '' };
}

function chartExtra(id, r, D, pts) {
  if (id === 'sessions') {
    const n = sumOver('sessions', r, D),
      p = weekdays(r);
    return p
      ? `<div class="card row mt12">${ring((n / p) * 100, `${fmtNum((n / p) * 100)}% of planned sessions done`)}<div class="grow"><b>Done in ${esc(RANGE_WORDS[r.k])}</b><p class="muted fs13 m0">${fmtNum(n)} of ${p} planned</p></div></div>`
      : '';
  }
  return '';
}

function prChart(r, D) {
  const ev = prEvents(),
    inR = ev.filter(e => e.date >= r.from && e.date <= r.to);
  const { g, note } = grpFor('prs', r);
  const pts = buckets(r, g).map(b => ({
    label: b.label,
    v: inR.filter(e => e.date >= b.from && e.date <= b.to).length,
  }));
  return `<p class="ch-sum">${inR.length} new PR${inR.length === 1 ? '' : 's'} in ${esc(RANGE_WORDS[r.k])}</p><p class="muted fs14 m0">A PR here is a heavier weight than you'd lifted before on that exercise.</p>
    <div class="mt10">${rangeChips(r.k)}</div>${note ? `<p class="adapt">${esc(note)}</p>` : ''}
    ${inR.length ? barChart(pts, { what: g === 'd' ? 'days' : 'weeks' }) : ''}
    <div class="list mt12">${
      inR
        .slice(0, 30)
        .map(
          e =>
            `<button class="li" data-prog="${esc(e.name)}"><span class="pr-tag">PR</span><div class="t"><b>${esc(e.name)}</b><span>${fmtDate(e.date)}</span></div><span class="num">${esc(fmtW(e.w))} × ${esc(e.r)}</span></button>`,
        )
        .join('') ||
      `<p class="empty">No new PRs in ${esc(RANGE_WORDS[r.k])}. Pick a longer range, or keep logging your sets.</p>`
    }</div>
    <p class="muted fs13">Tap a lift to see its estimated 1RM over time.</p>`;
}

function strengthChart() {
  const rows = strengthRows(),
    g = state.settings.bracket === 'F' ? 'women' : 'men';
  if (!rows.length)
    return `<p class="empty">${bodyweight() ? 'Log a back squat, bench press or deadlift 1RM test' : 'Log a 1RM test and a weigh-in'} to see your lifts as multiples of bodyweight.</p>`;
  return `<p class="ch-sum">Your latest 1RMs ÷ your latest bodyweight</p><p class="muted fs14 m0">The mark is the book's Proven tier for ${g}.</p>${strengthBars(rows)}`;
}
