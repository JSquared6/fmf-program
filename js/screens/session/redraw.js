import { $, paint } from '../../lib/dom.js';
import { SESS } from '../../program/sessions.js';
import { dayFor } from '../../training/readiness.js';
import { blockHTML } from './block.js';
import { blockSections } from './block-states.js';
import { refreshBlocks } from './progress-strip.js';
import { sessCtx, sessHint } from './session-context.js';

/** All blocks of a session as HTML. */
export const blocksHTML = (id, ctx) =>
  dayFor(id)
    .blocks.map((block, i) => blockHTML(id, block, ctx, i))
    .join('');

/** True when the user is typing in this part of the page. */
const isBeingTypedIn = element =>
  element.contains(document.activeElement) && document.activeElement.matches('input');

/**
 * Works the numbers of a workout out again after a test, a weigh-in or a weight was typed. The block being typed in is left
 * alone.
 * @param {string} id
 * @param {Element} [keep] another block to leave alone
 */
export function redrawBlocks(id, keep) {
  const ctx = sessCtx(SESS[id]);
  // the same escaped markup viewSession() makes, read in a template: nothing in one runs
  const template = document.createElement('template');
  template.innerHTML = `${blocksHTML(id, ctx)}<div class="new-hint">${sessHint(ctx)}</div>`;
  const fresh = [...template.content.children];
  blockSections().forEach((section, i) => {
    const body = section.querySelector('.blk-body');
    const freshBody = fresh[i]?.querySelector('.blk-body');
    if (!freshBody || section === keep || isBeingTypedIn(body)) return;
    body.replaceWith(freshBody);
    paint(freshBody);
  });
  const freshHint = template.content.querySelector('.new-hint');
  $('#sHint')?.replaceChildren(...freshHint.childNodes);
  refreshBlocks(id);
}
