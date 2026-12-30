import { historyChart } from '../../lib/charts.js';
import { fmtDate, shortDay } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { TESTS } from '../../program/standards.js';
import { cardioList } from './cardio-sheets.js';
import { prRow, testRow } from './rows.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, isKg, showW } from '../../store/units.js';
import { prTable } from '../../training/records.js';
import { bodyweight, byDate, latest } from '../../training/results.js';
import { fmtVal, tierOf, tierText } from '../../training/standards.js';

export function viewTestDetail(type) {
  const t = TESTS[type],
    br = state.settings.bracket,
    list = state.tests.filter(x => x.type === type).sort(byDate),
    l = list[0];
  const tr = l ? tierOf(type, l.value, br) : null;
  const pts = [...list].reverse().map(x => ({
    y:
      t.unit === 'time'
        ? Math.round((x.value / 60) * 100) / 100
        : t.unit === 'lb'
          ? Math.round(+showW(x.value))
          : t.unit === 'in' && isKg()
            ? Math.round(x.value * 2.54)
            : x.value,
    label: shortDay(x.date),
  }));
  const unit =
    t.unit === 'time'
      ? 'min'
      : t.unit === 'lb'
        ? weightUnit()
        : t.unit === 'in'
          ? isKg()
            ? 'cm'
            : 'in'
          : 'reps';
  return `<button class="back" data-back="#progress">← Progress</button><div class="cyc-head"><h2>${esc(t.label)}</h2></div>
    <div class="card stack mt10"><div class="row"><div class="grow"><span class="eyebrow">Latest</span><div class="big-v">${l ? fmtVal(type, l.value) : '—'}</div><span class="muted fs13">${l ? esc(fmtDate(l.date)) : 'Not tested yet'}</span></div><button class="btn primary small" data-logtest="${type}">+ Log</button></div>
    ${t.tiers ? `<p class="m0 fs14 ${tr != null && tr >= 0 ? 'c-ok' : ''}">${esc(tierText(type, br, l ? l.value : null))}</p>` : ''}</div>
    <h3 class="mt14">Over time (${unit}${t.lower ? ', lower is better' : ''})</h3>${historyChart(pts, unit)}
    <div class="sec-h"><h2>History</h2></div><div class="list">${list.map(testRow).join('') || '<p class="empty">No results yet. Tap + Log to add one.</p>'}</div>`;
}

export function viewTestHistory() {
  const hist = [...state.tests].sort(byDate),
    br = state.settings.bracket,
    b = bodyweight();
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Tests</h2><button class="btn small primary" id="tAddBtn">+ Log a test</button></div>
    <div class="stat-grid">${Object.entries(TESTS)
      .map(([k, t]) => {
        const l = latest(k),
          s = tierText(k, br, l ? l.value : null),
          tr = l ? tierOf(k, l.value, br) : null;
        return `<a class="stat nodeco cinherit" href="#progress/test/${k}" data-test="${k}"><span class="k">${esc(t.label)}</span><span class="v">${l ? fmtVal(k, l.value) : '—'}</span><span class="s ${tr != null && tr >= 0 ? 'good' : ''}">${esc(s || (l ? fmtDate(l.date) : 'Not tested yet'))}</span></a>`;
      })
      .join('')}
  <div class="stat"><span class="k">Bodyweight</span><span class="v">${b ? fmtW(b) : '—'}</span><span class="s">Weigh in from ＋ or Body</span></div></div>
    <div class="sec-h"><h2>Test History</h2></div>
    <div class="list mt10">${hist.map(testRow).join('') || '<p class="empty">No tests logged yet. The Entry Week sets your first numbers.</p>'}</div>
    <div class="sec-h"><h2>Combine History</h2></div><div class="list">${
      [...state.combine]
        .sort(byDate)
        .map(
          c =>
            `<div class="hrow"><div class="t"><b>${c.tot} / 36</b><span>${fmtDate(c.date)} · ${c.br === 'F' ? 'Female' : 'Male'} bracket</span></div></div>`,
        )
        .join('') || '<p class="empty">Score a Combine from ＋ → Run the Combine.</p>'
    }</div>`;
}

export function viewPRList() {
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Lift PRs</h2><button class="btn small primary" id="logLift">+ Log a lift</button></div><p class="muted m0">Every lift you've logged. Tap one for its chart.</p><div class="list mt10">${prTable().map(prRow).join('') || '<p class="empty">Log sets inside a session and your PRs build here.</p>'}</div>`;
}

export function viewRunList() {
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Runs and Rucks</h2><button class="btn small primary" id="cAddBtn">+ Log</button></div><p class="muted m0">Newest first. Tap one to delete it.</p><div class="list mt10">${cardioList(true) || '<p class="empty">Log a run or ruck with the ＋ button.</p>'}</div>`;
}
