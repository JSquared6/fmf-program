import { $, esc } from '../../lib/dom.js';
import { figure } from '../../program/figures.js';
import { FLOWS } from '../../program/flow-list.js';
import { flowIndex, flowMd, flowName, flowOf } from '../../program/flows.js';
import { hasHistory } from '../../training/records.js';
import { md } from '../../ui/markdown.js';
import { sheet } from '../../ui/sheet.js';
import { showProgress } from './exercise-progress.js';
import { linkNames } from './links.js';

export function showExercise(i) {
  const e = TY.exercises[i];
  if (e.qflow) return showQuickFlow(e.qflow);
  if (e.flow != null) return showFlow(e.flow);
  sheet(`<div class="sheet-h"><h2>${esc(e.title)}</h2><button class="btn small" data-close>Close</button></div>
    ${figure(e.title)}
    ${e.mus && e.mus.length ? `<div class="eyebrow">${esc(e.mus.join(', '))}</div>` : ''}
    ${hasHistory(e.title) ? `<button class="btn small" data-prog="${esc(e.title)}">See my progress</button>` : ''}${md(e.md)}`);
}

export function showFlow(i) {
  const f = TY.flows[i];
  if (!f) return;
  if (f.pick) return pickFlow(f.kind, false);
  sheet(
    `<div class="sheet-h"><h2>${esc(f.title)}</h2><button class="btn small" data-close>Close</button></div>${f.n ? md(f.md) : linkNames(md(f.md))}`,
  );
}

// k is "Hip 2", or "Hip" for the list.
export function showQuickFlow(k) {
  const [kind, n] = String(k).split(' '),
    f = flowOf(kind, n);
  if (!f) return pickFlow(kind, true);
  sheet(`<div class="sheet-h"><h2>Quick ${esc(flowName(f))}: ${esc(f.sub)}</h2><button class="btn small" data-close>Close</button></div>
    ${f.steps ? '' : '<p class="m0">Three movements, one round.</p>'}${md(flowMd(f, true))}`);
}

function pickFlow(kind, quick) {
  const list = FLOWS.filter(f => f.kind === kind);
  if (!list.length) return;
  sheet(`<div class="sheet-h"><h2>${quick ? 'Quick ' : ''}${esc(kind)} Flow</h2><button class="btn small" data-close>Close</button></div>
    <p class="m0">Pick any one${kind === 'Deep' ? ', about 10 minutes.' : ', one round.'}</p>
    <div class="list mt10">${list.map(f => `<button class="li" ${quick ? `data-qflow="${f.kind} ${f.n}"` : `data-flow="${flowIndex(f.kind, f.n)}"`}><div class="t"><b>${esc(flowName(f))}</b><span>${esc(f.sub)}</span></div><span class="chev">›</span></button>`).join('')}</div>`);
}

$('#sheet').addEventListener('click', e => {
  const x = e.target.closest('[data-ex]');
  if (x) showExercise(+x.dataset.ex);
  const pg = e.target.closest('[data-prog]');
  if (pg) showProgress(pg.dataset.prog);
  const fl = e.target.closest('[data-flow]');
  if (fl) showFlow(+fl.dataset.flow);
  const qf = e.target.closest('[data-qflow]');
  if (qf) showQuickFlow(qf.dataset.qflow);
});
