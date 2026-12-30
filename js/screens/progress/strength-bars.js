import { esc } from '../../lib/dom.js';

export function strengthBars(rows) {
  return `<div class="card stack mt12 sbars">${rows
    .map(x => {
      const top = Math.max(x.x, x.target || 0) * 1.15;
      return `<div><div class="row"><b class="grow">${esc(x.label)}</b><span class="num">${x.x.toFixed(2)}× ${x.target ? `<span class="muted">target ${x.target}×</span>` : ''}</span></div>
    <div class="sbar"><span class="${x.target && x.x >= x.target ? 'ok' : ''}" data-pct="${((x.x / top) * 100).toFixed(1)}"></span>${x.target ? `<i class="mark" data-left="${((x.target / top) * 100).toFixed(1)}"></i>` : ''}</div></div>`;
    })
    .join('')}</div>`;
}
