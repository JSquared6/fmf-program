import { $, $$, esc } from '../../lib/dom.js';
import { inline } from '../../lib/inline-text.js';
import { FLOW_KINDS } from '../../program/flow-list.js';
import { flowName } from '../../program/flows.js';
import { viewWhatsNew, wireWhatsNew } from './whats-new.js';
import { showFlow } from '../shared/how-to.js';
import { md } from '../../ui/markdown.js';
import { go } from '../../ui/router.js';

const flowRows = keep =>
  `<div class="list mt10">${TY.flows.map((f, i) => (!keep(f) ? '' : `<button class="li" data-flow="${i}"><div class="t"><b>${esc(f.n ? flowName(f) : f.title)}</b>${f.n ? `<span>${esc(f.sub)}</span>` : ''}</div><span class="chev">›</span></button>`)).join('')}</div>`;

export function viewFlows() {
  return `<button class="back" data-back="#more/learn">← Learn the Movements</button><div class="cyc-head"><h2>Mobility Flows</h2></div>${flowRows(f => !f.kind)}${FLOW_KINDS.map(k => `<div class="eyebrow m0 mt14 mb6">${k === 'Deep' ? 'Deep stretch' : k} flows</div>${flowRows(f => f.n && f.kind === k)}`).join('')}`;
}

export const wireFlows = () =>
  $('#view').addEventListener('click', e => {
    const b = e.target.closest('[data-flow]');
    if (b) showFlow(+b.dataset.flow);
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });

export function viewGlossary() {
  return `<button class="back" data-back="#more/info">← Program Info</button><div class="cyc-head"><h2>Glossary</h2></div>
  <input type="search" class="search mt10" id="gQ" placeholder="Search terms">
  <div class="list" id="gList">${TY.glossary.map(g => `<div class="card" data-k="${esc((g.term + ' ' + g.definition).toLowerCase())}"><b>${esc(g.term)}</b><div class="fs14">${inline(g.definition)}</div></div>`).join('')}</div>`;
}

export const wireGlossary = () => {
  const q = $('#gQ');
  q.addEventListener('input', () => {
    const s = q.value.toLowerCase().trim();
    $$('#gList .card').forEach(c => (c.hidden = s && !c.dataset.k.includes(s)));
  });
  $('#view').addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
};

export function viewInfo(k) {
  if (k === 'new') return viewWhatsNew();
  const back = `<button class="back" data-back="#more/info">← Program Info</button>`;
  if (k === 'nutrition')
    return (
      back +
      `<div class="cyc-head"><h2>Nutrition</h2></div><div class="card mt10">${md(TY.nutrition)}</div>`
    );
  if (k === 'subs')
    return `<button class="back" data-back="#more/learn">← Learn the Movements</button><div class="cyc-head"><h2>Equipment Substitutions</h2></div><div class="card mt10">${md(TY.subs)}</div>`;
  return (
    back +
    `<div class="cyc-head"><h2>Tests</h2></div><div class="card mt10">${md(TY.tests.minor)}</div><div class="sec-h"><h2>Testing Calendar</h2></div><div class="card">${md(TY.tests.calendar)}</div>`
  );
}

export const wireInfo = k => {
  $('#view').addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  if (k === 'new') wireWhatsNew();
};
