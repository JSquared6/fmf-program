import { esc } from '../../lib/dom.js';
import { dashData } from '../../training/progress-data.js';
import { insightList } from './insight-list.js';

/** The card on the dashboard that opens the insights. */
const insightCardHTML = (eyebrow, head, line) =>
  `<a class="card insight-card mt12 nodeco cinherit" href="#progress/insights">${eyebrow}<b>${head}</b><span class="muted">${line} ›</span></a>`;

/** The one highlighted card on Progress: the first insight there is enough logged for. */
export function insightCard(dashboard) {
  const first = insightList(dashboard).find(insight => insight.ready);
  if (first)
    return insightCardHTML(
      '<span class="eyebrow ac">Insight</span>',
      esc(first.head),
      esc(first.line),
    );
  return insightCardHTML(
    '<span class="eyebrow">Insights</span>',
    'Insights appear as you log',
    'Weigh in with your waist for 3 weeks, or log a 1RM test, to see the first one.',
  );
}

/** @param {import('./insight-list.js').Insight} insight */
const readyHTML = ({ id, title, head, line, body = '' }) =>
  `<section class="card stack mt12 ins" data-ins="${id}"><span class="eyebrow">${esc(title)}</span><b class="ins-h">${esc(head)}</b><p class="m0">${esc(line)}</p>${body}</section>`;

/** An insight that can't be shown yet, and what it needs. */
const lockedHTML = ({ id, title, need }) =>
  `<section class="card mt12 ins locked" data-ins="${id}"><span class="eyebrow">${esc(title)}</span><p class="muted m0 mt4">${esc(need)}</p></section>`;

/** #progress/insights: all of them. One without enough data says what it needs. */
export function viewInsights() {
  const insights = insightList(dashData());
  const hasNone = !insights.some(insight => insight.ready);
  return `<button class="back" data-back="#progress">← Progress</button><div class="cyc-head"><h2>Insights</h2><p>Your numbers compared with each other. Worked out from your logs, never saved.</p></div>
    ${hasNone ? `<div class="card mt10"><b>Nothing to compare yet</b><p class="muted m0 mt4">Each insight below shows once there's enough logged. Each one says what it needs.</p></div>` : ''}
    ${insights.map(insight => (insight.ready ? readyHTML(insight) : lockedHTML(insight))).join('')}`;
}
