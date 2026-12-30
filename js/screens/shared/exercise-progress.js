import { historyChart } from '../../lib/charts.js';
import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { weightUnit, fmtW, showW } from '../../store/units.js';
import { prTable, series } from '../../training/records.js';
import { sheet } from '../../ui/sheet.js';

export function showProgress(name) {
  const s = series(name),
    p = prTable(true).find(x => x.name === name);
  const weighted = s.some(d => d.w > 0);
  const lbl = d => {
    const [, m, dd] = d.split('-');
    return `${+m}/${+dd}`;
  };
  const main = weighted
    ? s.filter(d => d.e).map(d => ({ y: Math.round(+showW(d.e)), label: lbl(d.date) }))
    : s.map(d => ({ y: d.r, label: lbl(d.date) }));
  const vol = s.filter(d => d.vol).map(d => ({ y: Math.round(+showW(d.vol)), label: lbl(d.date) }));
  sheet(`<div class="sheet-h"><h2>${esc(name)}</h2><button class="btn small" data-close>Close</button></div>
    ${
      p
        ? `<div class="stat-grid">
      ${p.w ? `<div class="stat"><span class="k">Heaviest</span><span class="v">${fmtW(p.w)}</span><span class="s">× ${p.wr || '?'} · ${fmtDate(p.wd)}</span></div>` : ''}
      ${p.e ? `<div class="stat"><span class="k">Est. 1RM</span><span class="v">${Math.round(+showW(p.e))} ${weightUnit()}</span><span class="s">${fmtDate(p.ed)}</span></div>` : ''}
      ${p.r ? `<div class="stat"><span class="k">Most reps</span><span class="v">${p.r}</span><span class="s">${fmtDate(p.rd)}</span></div>` : ''}
      ${p.vol ? `<div class="stat"><span class="k">Best session volume</span><span class="v">${Math.round(+showW(p.vol)).toLocaleString()} ${weightUnit()}</span><span class="s">${fmtDate(p.vd)}</span></div>` : ''}
    </div>`
        : '<p class="empty">Nothing logged for this exercise yet.</p>'
    }
    <h3>${weighted ? `Estimated 1RM (${weightUnit()})` : 'Best set (reps)'}</h3>${historyChart(main, weighted ? weightUnit() : 'reps')}
    ${weighted ? `<h3>Session volume (${weightUnit()})</h3>${historyChart(vol, weightUnit())}` : ''}
    <p class="muted fs12 m0">Estimated 1RM uses the Epley formula on sets of 12 reps or fewer. It's a tracking guide, not a test. Your real 1RMs come from testing days.</p>`);
}
