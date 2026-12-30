import { $, $$, paint } from '../../lib/dom.js';
import { SESS } from '../../program/sessions.js';
import { blockHTML } from './block.js';
import { refreshBlocks } from './progress-strip.js';
import { sessCtx, sessHint } from './session-context.js';
import { dayFor } from '../../training/readiness.js';

// Works the numbers out again after a test, a weigh-in or a weight was typed. The block being typed in is left alone.
export function redrawBlocks(id, keep) {
  const s = SESS[id],
    ctx = sessCtx(s),
    t = document.createElement('template');
  // the same escaped markup viewSession() prints, read in a template (nothing in one runs)
  t.innerHTML =
    dayFor(id)
      .blocks.map((b, i) => blockHTML(id, b, ctx, i))
      .join('') + `<div class="new-hint">${sessHint(ctx)}</div>`;
  const now = $$('#view .blocks > .blk'),
    next = [...t.content.children];
  now.forEach((sec, i) => {
    const a = sec.querySelector('.blk-body'),
      b = next[i] && next[i].querySelector('.blk-body');
    if (
      !b ||
      sec === keep ||
      (a.contains(document.activeElement) && document.activeElement.matches('input'))
    )
      return;
    a.replaceWith(b);
    paint(b);
  });
  const h = $('#sHint'),
    nh = t.content.querySelector('.new-hint');
  if (h && nh) h.replaceChildren(...nh.childNodes);
  refreshBlocks(id);
}
