import { trendChart } from '../../lib/charts.js';
import { addDays, dayGap, fmtDate, today } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { fmtNum, mean } from '../../lib/numbers.js';
import { mmss } from '../../lib/time.js';
import { state } from '../../store/state.js';
import { fmtW, lengthUnit, showLen, showW, weightUnit } from '../../store/units.js';
import { RECOMP, recompWords } from '../../training/insights.js';
import { dayVal, weighIns } from '../../training/progress-data.js';
import { buckets } from '../../training/ranges.js';
import { bodyweight, bwOn } from '../../training/results.js';
import { strengthRows } from '../../training/standards.js';
import { strengthBars } from './strength-bars.js';

// Every insight, in order: { id, title, ready, head, line, need, body }.
export function insightList(D) {
  const t = today(),
    out = [];
  // 1. Bodyweight vs waist, the last 12 weeks
  {
    const r = { k: '12w', from: addDays(t, -83), to: t, days: 84 };
    const bwP = weighIns(r, D, 'bw'),
      waP = weighIns(r, D, 'waist');
    const span = waP.length ? dayGap(waP[0].d, waP[waP.length - 1].d) : 0;
    const ready = bwP.length >= 3 && waP.length >= 3 && span >= 21;
    const it = {
      id: 'recomp',
      title: 'Bodyweight vs waist · 12 wk',
      ready,
      need: `Weigh in with your waist at least 3 times over 3 weeks${waP.length ? ` (${waP.length} so far${span ? `, over ${span} days` : ''})` : ''}.`,
    };
    if (ready) {
      const dw = bwP[bwP.length - 1].lb - bwP[0].lb,
        dwa = waP[waP.length - 1].lb - waP[0].lb,
        w = recompWords(dw, dwa);
      const b = buckets(r, 'd'),
        wpts = b.map(x => ({ label: x.label, v: dayVal('bw', x.from, D) })),
        apts = b.map(x => {
          const m = D.body.get(x.from),
            v = m && mean(m.waist);
          return { label: x.label, v: v == null ? null : +showLen(v) };
        });
      Object.assign(it, {
        head: w.head,
        line: w.line,
        body: `<p class="eyebrow m0 mt8">Bodyweight (${weightUnit()})</p>${trendChart(wpts, { unit: ' ' + weightUnit(), dp: 1 })}<p class="eyebrow m0 mt8">Waist (${lengthUnit()})</p>${trendChart(apts, { unit: ' ' + lengthUnit(), dp: 1 })}
        <div class="rc-chips">${Object.entries(RECOMP)
          .map(
            ([k, l]) => `<span class="rc" aria-current="${k === w.key}">${l[0]}<br>${l[1]}</span>`,
          )
          .join('')}</div>`,
      });
    }
    out.push(it);
  }
  // 2. Strength vs bodyweight
  {
    const rows = strengthRows();
    const it = {
      id: 'strength',
      title: 'Strength vs bodyweight',
      ready: rows.length > 0,
      need: bodyweight()
        ? 'Log a back squat, bench press or deadlift 1RM test.'
        : 'Log a 1RM test and a weigh-in.',
    };
    if (it.ready) {
      const T = rows.filter(x => x.target),
        at = T.filter(x => x.x >= x.target);
      Object.assign(it, {
        head: !T.length
          ? `${rows[0].label} at ${rows[0].x.toFixed(2)}× bodyweight.`
          : at.length === T.length
            ? `All ${T.length === 3 ? 'three lifts' : 'your tested lifts'} at Proven or better.`
            : `${at.length} of ${T.length} lifts at Proven.`,
        line: rows.map(x => `${x.label} ${x.x.toFixed(2)}×`).join(' · '),
        body: strengthBars(rows),
      });
    }
    out.push(it);
  }
  // 3. Ruck load vs bodyweight
  {
    const ruck = [...state.cardio]
        .filter(c => c.kind === 'ruck' && c.pack)
        .sort((a, b) => b.date.localeCompare(a.date))[0],
      b = ruck && bwOn(ruck.date);
    const it = {
      id: 'ruck',
      title: 'Ruck load vs bodyweight',
      ready: !!(ruck && b),
      need: ruck
        ? 'Log a weigh-in on or before your ruck.'
        : 'Log a ruck with its pack weight from the ＋ button.',
    };
    if (it.ready) {
      const pc = (ruck.pack / b) * 100;
      Object.assign(it, {
        head: `${fmtW(ruck.pack)} pack is ${fmtNum(pc)}% of your bodyweight`,
        line:
          pc > 34 ? "More than the book's one-third rule." : "Inside the book's one-third rule.",
        body: `<div class="sbar mt8"><span class="${pc <= 34 ? 'ok' : ''}" data-pct="${Math.min(100, (pc / 50) * 100).toFixed(1)}"></span><i class="mark" data-left="${((33.3 / 50) * 100).toFixed(1)}"></i></div><p class="muted fs12 m0 mt4">The mark is one third of bodyweight. Ruck on ${esc(fmtDate(ruck.date))}.</p>`,
      });
    }
    out.push(it);
  }
  // 4. 2-mile time vs bodyweight
  {
    const two = state.tests
      .filter(x => x.type === 'two')
      .sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts);
    const it = {
      id: 'two',
      title: '2-mile vs bodyweight',
      ready: two.length >= 2,
      need: `Log 2 two-mile tests (${two.length} so far).`,
    };
    if (it.ready) {
      const a = two[0],
        z = two[two.length - 1],
        dv = z.value - a.value,
        ba = bwOn(a.date),
        bz = bwOn(z.date);
      Object.assign(it, {
        head: `2-mile ${mmss(a.value)} to ${mmss(z.value)}${Math.abs(dv) >= 1 ? ` (${mmss(Math.abs(dv))} ${dv < 0 ? 'faster' : 'slower'})` : ''}`,
        line:
          ba && bz
            ? `Bodyweight ${showW(ba)} to ${showW(bz)} ${weightUnit()} over the same tests.`
            : 'Weigh in near each test to compare bodyweight.',
        body: `<div class="list mt8">${two
          .slice(-8)
          .reverse()
          .map(x => {
            const b = bwOn(x.date);
            return `<div class="hrow"><div class="t"><b>${esc(mmss(x.value))}</b><span>${esc(fmtDate(x.date))}</span></div><span class="muted">${b ? esc(fmtW(b)) : '—'}</span></div>`;
          })
          .join('')}</div>`,
      });
    }
    out.push(it);
  }
  return out;
}
