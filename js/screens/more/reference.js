import { $, $$, esc } from '../../lib/dom.js';
import { inline } from '../../lib/inline-text.js';
import { FLOW_KINDS, flowName } from '../../program/flows/flow-list.js';
import { md } from '../../ui/markdown.js';
import { viewWhatsNew, wireWhatsNew } from './whats-new.js';
/* The reference pages under More: mobility flows (#flows), the glossary (#glossary), and the texts from the book (#info/<page>). */

/** The back button to a page. */
const backTo = (hash, name) => `<button class="back" data-back="${hash}">← ${name}</button>`;
const toLearn = backTo('#more/learn', 'Learn the Movements');
const toInfo = backTo('#more/info', 'Program Info');

/** The title of a page. */
const heading = title => `<div class="cyc-head"><h2>${title}</h2></div>`;

/** A card with a text from the book. */
const bookCard = text => `<div class="card mt10">${md(text)}</div>`;

/** The flows that pass `isShown`, each with its index in TY.flows. */
function flowRows(isShown) {
  const rows = TY.flows.map((flow, index) => {
    if (!isShown(flow)) return '';
    const name = flow.n ? flowName(flow) : flow.title;
    return `<button class="li" data-flow="${index}"><div class="t"><b>${esc(name)}</b>${flow.n ? `<span>${esc(flow.sub)}</span>` : ''}</div><span class="chev">›</span></button>`;
  });
  return `<div class="list mt10">${rows.join('')}</div>`;
}

/** The mobility flows, by kind. */
export function viewFlows() {
  const kinds = FLOW_KINDS.map(
    kind =>
      `<div class="eyebrow m0 mt14 mb6">${kind === 'Deep' ? 'Deep stretch' : kind} flows</div>${flowRows(flow => flow.n && flow.kind === kind)}`,
  );
  return `${toLearn}${heading('Mobility Flows')}${flowRows(flow => !flow.kind)}${kinds.join('')}`;
}

/** The glossary, with a search box. */
export function viewGlossary() {
  const cards = TY.glossary.map(
    ({ term, definition }) =>
      `<div class="card" data-k="${esc(`${term} ${definition}`.toLowerCase())}"><b>${esc(term)}</b><div class="fs14">${inline(definition)}</div></div>`,
  );
  return `${toInfo}${heading('Glossary')}
  <input type="search" class="search mt10" id="gQ" placeholder="Search terms">
  <div class="list" id="gList">${cards.join('')}</div>`;
}

/** Makes the glossary's search work. */
export function wireGlossary() {
  $('#gQ').addEventListener('input', ({ target }) => {
    const typed = target.value.toLowerCase().trim();
    $$('#gList .card').forEach(card => {
      card.hidden = !card.dataset.k.includes(typed);
    });
  });
}

/** The tests and the testing calendar. */
const testsPage = () =>
  `${toInfo}${heading('Tests')}${bookCard(TY.tests.minor)}<div class="sec-h"><h2>Testing Calendar</h2></div><div class="card">${md(TY.tests.calendar)}</div>`;

const INFO_VIEWS = {
  new: viewWhatsNew,
  /** The nutrition guide. */
  nutrition: () => `${toInfo}${heading('Nutrition')}${bookCard(TY.nutrition)}`,
  /** What to use when equipment is missing. */
  subs: () => `${toLearn}${heading('Equipment Substitutions')}${bookCard(TY.subs)}`,
  tests: testsPage,
};

/** @param {string} [page] a key of INFO_VIEWS */
export const viewInfo = (page = 'tests') => INFO_VIEWS[page]();

/** Makes a page of Program Info work. @param {string} page the last part of its address */
export function wireInfo(page) {
  if (page === 'new') wireWhatsNew();
}
