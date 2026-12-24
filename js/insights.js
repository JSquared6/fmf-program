/* FMF Program · Insights (v1.9.0): numbers read against each other. Bodyweight vs waist, strength vs bodyweight,
   estimated maintenance calories, protein per lb, ruck load vs bodyweight, and 2-mile vs bodyweight.
   Worked out on screen, never saved. A card shows only once there's enough data; before that it says what to log.
   Two measures never share one chart with two scales: they get stacked charts on the same time axis. */
'use strict';

const LB_STEADY = 1.0, IN_STEADY = 0.25;   // changes smaller than this count as steady (lb, inches)
const RECOMP = {
  dd: ['Weight ↓', 'Waist ↓'], sd: ['Weight =', 'Waist ↓'], uu: ['Weight ↑', 'Waist ↑'], us: ['Weight ↑', 'Waist ='],
};
function recompWords(dw, dwa) {
  const w = Math.abs(dw) < LB_STEADY ? 's' : dw < 0 ? 'd' : 'u', a = Math.abs(dwa) < IN_STEADY ? 's' : dwa < 0 ? 'd' : 'u';
  const W = `${fmtNum(Math.abs(+showW(Math.abs(dw))), 1)} ${U()}`, A = `${fmtNum(+showLen(Math.abs(dwa)), 1)} ${LEN()}`;
  const say = {
    dd: [`Weight down ${W}, waist down ${A}.`, "You're losing fat."],
    sd: [`Weight steady, waist down ${A}.`, 'Likely losing fat and keeping muscle.'],
    ud: [`Weight up ${W}, waist down ${A}.`, 'Likely gaining muscle and losing fat.'],
    us: [`Weight up ${W}, waist steady.`, 'Likely gaining muscle.'],
    uu: [`Weight up ${W}, waist up ${A}.`, 'Some of the gain is likely fat.'],
    ds: [`Weight down ${W}, waist steady.`, 'Keep protein up to hold on to muscle.'],
    ss: ['Weight and waist both steady.', 'No change either way over this stretch.'],
    su: [`Weight steady, waist up ${A}.`, 'Worth watching over the next few weeks.'],
    du: [`Weight down ${W}, waist up ${A}.`, 'This mix is often how the tape was placed. Measure at the same spot each time.'],
  }[w + a];
  return { key: w + a, head: say[0], line: say[1] };
}
// Least-squares slope of [{ x: day number, y }], per day.
function slope(pts) {
  const n = pts.length; if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / n, my = pts.reduce((a, p) => a + p.y, 0) / n;
  const num = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0), den = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return den ? safeNum(num / den) : null;
}

// Every insight, in order: { id, title, ready, head, line, need, body }.
function insightList(D) {
  const t = today(), out = [];
  // 1. Bodyweight vs waist, the last 12 weeks
  {
    const r = { k: '12w', from: addDays(t, -83), to: t, days: 84 };
    const bwP = weighIns(r, D, 'bw'), waP = weighIns(r, D, 'waist');
    const span = waP.length ? dayGap(waP[0].d, waP[waP.length - 1].d) : 0;
    const ready = bwP.length >= 3 && waP.length >= 3 && span >= 21;
    const it = { id: 'recomp', title: 'Bodyweight vs waist · 12 wk', ready, need: `Weigh in with your waist at least 3 times over 3 weeks${waP.length ? ` (${waP.length} so far${span ? `, over ${span} days` : ''})` : ''}.` };
    if (ready) {
      const dw = bwP[bwP.length - 1].lb - bwP[0].lb, dwa = waP[waP.length - 1].lb - waP[0].lb, w = recompWords(dw, dwa);
      const b = buckets(r, 'd'), wpts = b.map(x => ({ label: x.label, v: dayVal('bw', x.from, D) })), apts = b.map(x => { const m = D.body.get(x.from), v = m && mean(m.waist); return { label: x.label, v: v == null ? null : +showLen(v) }; });
      Object.assign(it, { head: w.head, line: w.line, body: `<p class="eyebrow m0 mt8">Bodyweight (${U()})</p>${lineChart2(wpts, { unit: ' ' + U(), dp: 1 })}<p class="eyebrow m0 mt8">Waist (${LEN()})</p>${lineChart2(apts, { unit: ' ' + LEN(), dp: 1 })}
        <div class="rc-chips">${Object.entries(RECOMP).map(([k, l]) => `<span class="rc" aria-current="${k === w.key}">${l[0]}<br>${l[1]}</span>`).join('')}</div>` });
    }
    out.push(it);
  }
  // 2. Strength vs bodyweight
  {
    const rows = strengthRows();
    const it = { id: 'strength', title: 'Strength vs bodyweight', ready: rows.length > 0, need: bw() ? 'Log a back squat, bench press or deadlift 1RM test.' : 'Log a 1RM test and a weigh-in.' };
    if (it.ready) { const T = rows.filter(x => x.target), at = T.filter(x => x.x >= x.target); Object.assign(it, { head: !T.length ? `${rows[0].label} at ${rows[0].x.toFixed(2)}× bodyweight.` : at.length === T.length ? `All ${T.length === 3 ? 'three lifts' : 'your tested lifts'} at Proven or better.` : `${at.length} of ${T.length} lifts at Proven.`, line: rows.map(x => `${x.label} ${x.x.toFixed(2)}×`).join(' · '), body: strengthBars(rows) }); }
    out.push(it);
  }
  // 3. Estimated maintenance calories: 14+ days of calories and 3+ weigh-ins in the last 21 days
  {
    const r = { k: '3w', from: addDays(t, -20), to: t, days: 21 };
    const cal = avgOver('cal', r, D), w = weighIns(r, D, 'bw');
    const it = { id: 'maint', title: 'Your maintenance (estimated)', ready: cal.n >= 14 && w.length >= 3, need: `Log calories on 14 of 21 days (${cal.n} so far) and weigh in 3 times (${w.length} so far).` };
    if (it.ready) {
      const sl = slope(w.map(p => ({ x: dayNum(p.d), y: p.lb }))), est = sl == null ? null : Math.round((cal.avg - sl * 3500) / 50) * 50;
      if (est == null || est < 1000 || est > 6000) Object.assign(it, { ready: false, need: 'Your weigh-ins jump around too much to estimate yet. Weigh in at the same time of day.' });
      else Object.assign(it, { head: `About ${fmtNum(est)} kcal a day`, line: `From ${cal.n} days of meals and ${w.length} weigh-ins in the last 3 weeks.`, body: `<p class="muted fs13 m0">Your average intake, adjusted for how your weight moved (about 3,500 kcal per lb). An estimate, not a test.${S.settings.maint ? ` Your saved maintenance is ${Number(S.settings.maint).toLocaleString('en-US')}.` : ''}</p>` });
    }
    out.push(it);
  }
  // 4. Protein per lb of bodyweight, the last 4 weeks
  {
    const r = { k: '4w', from: addDays(t, -27), to: t, days: 28 }, p = avgOver('protein', r, D), b = bw();
    const it = { id: 'protein', title: 'Protein per lb bodyweight', ready: p.n > 0 && !!b, need: b ? 'Log protein with your meals.' : 'Log protein and a weigh-in.' };
    if (it.ready) { const x = p.avg / b; Object.assign(it, { head: `${x.toFixed(2)} g/lb · book range 0.7 to 1.0`, line: x < 0.7 ? 'Below the book\'s range.' : x > 1.0 ? 'Above the book\'s range.' : 'Inside the book\'s range.', body: `<p class="muted fs13 m0">Average ${fmtNum(p.avg)} g a day on ${p.n} of 28 days logged, at ${esc(fmtW(b))}.</p>` }); }
    out.push(it);
  }
  // 5. Ruck load vs bodyweight
  {
    const ruck = [...S.cardio].filter(c => c.kind === 'ruck' && c.pack).sort((a, b) => b.date.localeCompare(a.date))[0], b = ruck && bwOn(ruck.date);
    const it = { id: 'ruck', title: 'Ruck load vs bodyweight', ready: !!(ruck && b), need: ruck ? 'Log a weigh-in on or before your ruck.' : 'Log a ruck with its pack weight from the ＋ button.' };
    if (it.ready) { const pc = ruck.pack / b * 100; Object.assign(it, { head: `${fmtW(ruck.pack)} pack is ${fmtNum(pc)}% of your bodyweight`, line: pc > 34 ? 'More than the book\'s one-third rule.' : 'Inside the book\'s one-third rule.', body: `<div class="sbar mt8"><span class="${pc <= 34 ? 'ok' : ''}" data-pct="${Math.min(100, pc / 50 * 100).toFixed(1)}"></span><i class="mark" data-left="${(33.3 / 50 * 100).toFixed(1)}"></i></div><p class="muted fs12 m0 mt4">The mark is one third of bodyweight. Ruck on ${esc(fmtDate(ruck.date))}.</p>` }); }
    out.push(it);
  }
  // 6. 2-mile time vs bodyweight
  {
    const two = S.tests.filter(x => x.type === 'two').sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts);
    const it = { id: 'two', title: '2-mile vs bodyweight', ready: two.length >= 2, need: `Log 2 two-mile tests (${two.length} so far).` };
    if (it.ready) {
      const a = two[0], z = two[two.length - 1], dv = z.value - a.value, ba = bwOn(a.date), bz = bwOn(z.date);
      Object.assign(it, { head: `2-mile ${mmss(a.value)} to ${mmss(z.value)}${Math.abs(dv) >= 1 ? ` (${mmss(Math.abs(dv))} ${dv < 0 ? 'faster' : 'slower'})` : ''}`, line: ba && bz ? `Bodyweight ${showW(ba)} to ${showW(bz)} ${U()} over the same tests.` : 'Weigh in near each test to compare bodyweight.',
        body: `<div class="list mt8">${two.slice(-8).reverse().map(x => { const b = bwOn(x.date); return `<div class="hrow"><div class="t"><b>${esc(mmss(x.value))}</b><span>${esc(fmtDate(x.date))}</span></div><span class="muted">${b ? esc(fmtW(b)) : '—'}</span></div>`; }).join('')}</div>` });
    }
    out.push(it);
  }
  return out;
}
// The one highlighted card on Progress.
function insightCard(D) {
  const first = insightList(D).find(x => x.ready);
  if (!first) return `<a class="card insight-card mt12 nodeco cinherit" href="#progress/insights"><span class="eyebrow">Insights</span><b>Insights appear as you log</b><span class="muted">Weigh in with your waist for 3 weeks, or log a 1RM test, to see the first one. ›</span></a>`;
  return `<a class="card insight-card mt12 nodeco cinherit" href="#progress/insights"><span class="eyebrow ac">Insight</span><b>${esc(first.head)}</b><span class="muted">${esc(first.line)} ›</span></a>`;
}
function viewInsights() {
  const D = dashData(), list = insightList(D), ready = list.filter(x => x.ready);
  return `<button class="back" data-back="#progress">← Progress</button><div class="cyc-head"><h2>Insights</h2><p>Your numbers compared with each other. Worked out from your logs, never saved.</p></div>
    ${ready.length ? '' : `<div class="card mt10"><b>Nothing to compare yet</b><p class="muted m0 mt4">Each insight below shows once there's enough logged. Each one says what it needs.</p></div>`}
    ${list.map(x => x.ready ? `<section class="card stack mt12 ins" data-ins="${x.id}"><span class="eyebrow">${esc(x.title)}</span><b class="ins-h">${esc(x.head)}</b><p class="m0">${esc(x.line)}</p>${x.body || ''}</section>`
      : `<section class="card mt12 ins locked" data-ins="${x.id}"><span class="eyebrow">${esc(x.title)}</span><p class="muted m0 mt4">${esc(x.need)}</p></section>`).join('')}`;
}
