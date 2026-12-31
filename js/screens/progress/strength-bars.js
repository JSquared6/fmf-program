import { esc } from '../../lib/dom.js';

const HEADROOM = 1.15; // so the longest bar doesn't fill the whole width

/** A bar for each main lift as a multiple of bodyweight, with a mark at the Proven tier. @param {object[]} rows from strengthRows() */
export function strengthBars(rows) {
  const bars = rows.map(({ label, x: multiple, target }) => {
    const top = Math.max(multiple, target || 0) * HEADROOM;
    /** A place on the bar, in percent. */
    const onBar = value => ((value / top) * 100).toFixed(1);
    const isReached = target && multiple >= target;
    return `<div><div class="row"><b class="grow">${esc(label)}</b><span class="num">${multiple.toFixed(2)}× ${target ? `<span class="muted">target ${target}×</span>` : ''}</span></div>
    <div class="sbar"><span class="${isReached ? 'ok' : ''}" data-pct="${onBar(multiple)}"></span>${target ? `<i class="mark" data-left="${onBar(target)}"></i>` : ''}</div></div>`;
  });
  return `<div class="card stack mt12 sbars">${bars.join('')}</div>`;
}
