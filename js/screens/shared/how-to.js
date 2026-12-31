import { esc } from '../../lib/dom.js';
import { figure } from '../../program/figures/figure.js';
import { flowIndex, flowName, flowOf, FLOWS } from '../../program/flows/flow-list.js';
import { flowMd } from '../../program/flows/flow-texts.js';
import { hasHistory } from '../../training/records.js';
import { md } from '../../ui/markdown.js';
import { sheet, sheetHead } from '../../ui/sheet.js';
import { showProgress } from './exercise-progress.js';
import { linkNames } from './links.js';
/* The how-to sheets of exercises and mobility flows. Any button or link with one of these attributes opens one, on any screen:
   data-ex="<index in TY.exercises>", data-flow="<index in TY.flows>", data-qflow="Hip 2", data-prog="<exercise name>". */

/** @param {number} index in TY.exercises */
export function showExercise(index) {
  const { title, md: text, mus: muscles = [], qflow, flow } = TY.exercises[index];
  if (qflow) {
    showQuickFlow(qflow);
    return;
  }
  if (flow != null) {
    showFlow(flow);
    return;
  }
  const progressButton = `<button class="btn small" data-prog="${esc(title)}">See my progress</button>`;
  sheet(`${sheetHead(title)}
    ${figure(title)}
    ${muscles.length ? `<div class="eyebrow">${esc(muscles.join(', '))}</div>` : ''}
    ${hasHistory(title) ? progressButton : ''}${md(text)}`);
}

/** @param {number} index in TY.flows */
export function showFlow(index) {
  const flow = TY.flows[index];
  if (!flow) return;
  if (flow.pick) {
    pickFlow(flow.kind, false);
    return;
  }
  const text = md(flow.md);
  sheet(sheetHead(flow.title) + (flow.n ? text : linkNames(text)));
}

/** One round of a flow. @param {string} name "Hip 2", or "Hip" for the list to pick from */
export function showQuickFlow(name) {
  const [kind, number] = String(name).split(' ');
  const flow = flowOf(kind, number);
  if (!flow) {
    pickFlow(kind, true);
    return;
  }
  sheet(`${sheetHead(`Quick ${flowName(flow)}: ${flow.sub}`)}
    ${flow.steps ? '' : '<p class="m0">Three movements, one round.</p>'}${md(flowMd(flow, true))}`);
}

/** The list of one kind of flow. @param {string} kind Hip, Upper, Run or Deep @param {boolean} isQuick one round only */
function pickFlow(kind, isQuick) {
  const flows = FLOWS.filter(flow => flow.kind === kind);
  if (!flows.length) return;
  const rows = flows.map(flow => {
    const target = isQuick
      ? `data-qflow="${kind} ${flow.n}"`
      : `data-flow="${flowIndex(kind, flow.n)}"`;
    return `<button class="li" ${target}><div class="t"><b>${esc(flowName(flow))}</b><span>${esc(flow.sub)}</span></div><span class="chev">›</span></button>`;
  });
  sheet(`${sheetHead(`${isQuick ? 'Quick ' : ''}${kind} Flow`)}
    <p class="m0">Pick any one${kind === 'Deep' ? ', about 10 minutes.' : ', one round.'}</p>
    <div class="list mt10">${rows.join('')}</div>`);
}

const OPENERS = {
  /** The page of a movement. */
  ex: value => showExercise(+value),
  /** The page of a mobility flow. */
  flow: value => showFlow(+value),
  qflow: showQuickFlow,
  prog: showProgress,
};

document.addEventListener('click', event => {
  for (const [name, open] of Object.entries(OPENERS)) {
    const link = event.target.closest(`[data-${name}]`);
    if (link) {
      open(link.dataset[name]);
      return;
    }
  }
});
