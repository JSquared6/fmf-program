import { eachDay } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { fmtNum } from '../../lib/numbers.js';
import { sparkBars, sparkLine } from '../../lib/small-charts.js';
import { DASH_RANGES } from '../../store/defaults.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, weightUnit } from '../../store/units.js';
import { bw7, METRIC, seriesOf, sumOver, weighIns } from '../../training/progress-data.js';
import { RANGE_LBL, RANGE_WORDS, rangeOf, weekdays, weeksIn } from '../../training/ranges.js';
import { allSets, prEvents } from '../../training/records.js';
import { bodyweight } from '../../training/results.js';
import { fmtRatio, heightIn, strengthRows, whtr } from '../../training/standards.js';
import { arrow } from './change-arrow.js';
import { insightCard } from './insights.js';

// { v, unit, sub, mini } for one metric. v '—' with a hint when there's nothing to show.
function tileOf(id, r, D, big) {
  const wks = weeksIn(r);
  if (id === 'sessions') {
    const n = sumOver('sessions', r, D),
      plan = weekdays(r);
    const s = seriesOf('sessions', r, r.k === 'wk' ? 'd' : 'w', D);
    if (!n && !D.done.size) return { v: '—', sub: 'Finish a session to count it', mini: '' };
    return {
      v: fmtNum(n),
      unit: plan ? ` / ${plan}` : '',
      sub: plan ? `${fmtNum((n / plan) * 100)}% of planned` : 'none planned yet this week',
      mini: sparkBars(s.map(p => p.v)),
    };
  }
  if (id === 'time') {
    const h = sumOver('time', r, D);
    if (!(h > 0)) return { v: '—', sub: 'Finish a workout to see your time', mini: '' };
    return {
      v: fmtNum(h, 1),
      unit: ' h',
      sub: r.days >= 14 ? `about ${fmtNum(h / wks, 1)} h a week` : `in ${RANGE_WORDS[r.k]}`,
      mini: sparkBars(seriesOf('time', r, r.k === 'wk' ? 'd' : 'w', D).map(p => p.v)),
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
    if (!n)
      return {
        v: '—',
        sub: need ? 'Calories need a weigh-in' : 'Finish a workout to see an estimate',
        mini: '',
      };
    return {
      v: `~${fmtNum(Math.round((r.days >= 7 ? k / wks : k) / 10) * 10)}`,
      unit: r.days >= 7 ? ' /wk' : ' kcal',
      sub: `${n} timed workout${n === 1 ? '' : 's'}`,
      mini: sparkBars(seriesOf('burn', r, r.k === 'wk' ? 'd' : 'w', D).map(p => p.v)),
    };
  }
  if (id === 'bw') {
    const w = weighIns(r, D, 'bw');
    if (!w.length)
      return {
        v: '—',
        sub: D.body.size ? 'No weigh-in in this range' : 'Weigh in from the ＋ button',
        mini: '',
      };
    const last = bw7(w[w.length - 1].d, D),
      first = bw7(w[0].d, D);
    const sub =
      w.length >= 3
        ? `${arrow(last - first, ' ' + weightUnit(), 'down')} in ${RANGE_WORDS[r.k]}`
        : `Log ${3 - w.length} more weigh-in${w.length === 2 ? '' : 's'} to see a trend`;
    return {
      v: fmtNum(last, 1),
      unit: ' ' + weightUnit(),
      sub,
      html: true,
      label: big ? 'Bodyweight · 7-day avg' : 'Bodyweight',
      mini: sparkLine(w.map(x => bw7(x.d, D))),
    };
  }
  if (id === 'waist') {
    const w = weighIns(r, D, 'waist');
    if (!w.length)
      return {
        v: '—',
        sub: D.body.size ? 'Add your waist at a weigh-in' : 'Weigh in from the ＋ button',
        mini: '',
      };
    const last = w[w.length - 1],
      h = heightIn(),
      ratio = h ? whtr(last.lb, h) : null;
    const chg = w.length >= 2 ? arrow(last.v - w[0].v, ' ' + lengthUnit(), 'down') : '';
    return {
      v: fmtNum(last.v, 1),
      unit: ' ' + lengthUnit(),
      sub: [ratio != null ? `ratio ${fmtRatio(ratio)}` : h ? '' : 'add height for the ratio', chg]
        .filter(Boolean)
        .join(' · '),
      html: true,
      mini: sparkLine(w.map(x => (h ? whtr(x.lb, h) : x.v))),
    };
  }
  if (id === 'prs') {
    const ev = prEvents(),
      inR = ev.filter(e => e.date >= r.from && e.date <= r.to);
    if (!ev.length && !allSets().length) return { v: '—', sub: 'Log sets to track PRs', mini: '' };
    return {
      v: fmtNum(inR.length),
      unit: inR.length === 1 ? ' new' : ' new',
      sub: inR.length
        ? `Latest: ${inR[0].name} ${fmtW(inR[0].w)} × ${inR[0].r}`
        : `None in ${RANGE_WORDS[r.k]} yet`,
      mini: '',
    };
  }
  if (id === 'strength') {
    const rows = strengthRows();
    if (!rows.length)
      return {
        v: '—',
        sub: bodyweight() ? 'Log a squat, bench or deadlift 1RM' : 'Log a 1RM test and a weigh-in',
        mini: '',
      };
    const T = rows.filter(x => x.target),
      at = T.filter(x => x.x >= x.target).length;
    return {
      v: T.length ? `${at}/${T.length}` : rows[0].x.toFixed(2) + '×',
      unit: T.length ? ' at Proven' : '',
      sub: rows.map(x => `${x.label.split(' ')[0]} ${x.x.toFixed(2)}×`).join(' · '),
      mini: '',
    };
  }
  return { v: '—', sub: '', mini: '' };
}

function tileHTML(id, r, D, big) {
  const t = tileOf(id, r, D, big);
  return `<a class="dash-tile${big ? ' big' : ''}" href="#progress/chart/${id}" data-metric="${id}"><div class="dt-txt"><span class="k">${esc(t.label || METRIC[id].label)}</span>
    <span class="v">${esc(t.v)}${t.unit && t.v !== '—' ? `<small>${esc(t.unit)}</small>` : ''}</span><span class="s">${t.html ? t.sub : esc(t.sub)}</span></div>${big && t.mini ? `<div class="dt-mini">${t.mini}</div>` : ''}</a>`;
}

export const rangeChips = (k, id) =>
  `<div class="chips range" role="group" aria-label="Range"${id ? ` id="${id}"` : ''}>${DASH_RANGES.map(x => `<button class="chip" data-range="${x}" aria-pressed="${x === k}">${RANGE_LBL[x]}</button>`).join('')}</div>`;

// The top of Progress: range chips, the focus metrics (large, with a mini chart), the other tiles, then the Insights card.
export function dashTop(D) {
  const r = rangeOf(state.settings.ui.range, D),
    dash = state.settings.dash;
  const rest = dash.order.filter(x => !dash.focus.includes(x));
  return `${rangeChips(r.k)}${r.note ? `<p class="adapt">${esc(r.note)}</p>` : ''}
    ${dash.focus.length ? `<div class="eyebrow mt12 mb6">★ Your focus</div><div class="focus">${dash.focus.map(id => tileHTML(id, r, D, true)).join('')}</div>` : ''}
    ${rest.length ? `<details class="more-tiles mt8"${dash.focus.length ? '' : ' open'}><summary>All numbers</summary><div class="tiles mt8">${rest.map(id => tileHTML(id, r, D, false)).join('')}</div></details>` : ''}
    ${insightCard(D)}`;
}
