import { esc } from '../../lib/dom.js';
import { insightList } from './insight-list.js';
import { dashData } from '../../training/progress-data.js';

// The one highlighted card on Progress.
export function insightCard(D) {
  const first = insightList(D).find(x => x.ready);
  if (!first)
    return `<a class="card insight-card mt12 nodeco cinherit" href="#progress/insights"><span class="eyebrow">Insights</span><b>Insights appear as you log</b><span class="muted">Weigh in with your waist for 3 weeks, or log a 1RM test, to see the first one. ›</span></a>`;
  return `<a class="card insight-card mt12 nodeco cinherit" href="#progress/insights"><span class="eyebrow ac">Insight</span><b>${esc(first.head)}</b><span class="muted">${esc(first.line)} ›</span></a>`;
}

export function viewInsights() {
  const D = dashData(),
    list = insightList(D),
    ready = list.filter(x => x.ready);
  return `<button class="back" data-back="#progress">← Progress</button><div class="cyc-head"><h2>Insights</h2><p>Your numbers compared with each other. Worked out from your logs, never saved.</p></div>
    ${ready.length ? '' : `<div class="card mt10"><b>Nothing to compare yet</b><p class="muted m0 mt4">Each insight below shows once there's enough logged. Each one says what it needs.</p></div>`}
    ${list
      .map(x =>
        x.ready
          ? `<section class="card stack mt12 ins" data-ins="${x.id}"><span class="eyebrow">${esc(x.title)}</span><b class="ins-h">${esc(x.head)}</b><p class="m0">${esc(x.line)}</p>${x.body || ''}</section>`
          : `<section class="card mt12 ins locked" data-ins="${x.id}"><span class="eyebrow">${esc(x.title)}</span><p class="muted m0 mt4">${esc(x.need)}</p></section>`,
      )
      .join('')}`;
}
