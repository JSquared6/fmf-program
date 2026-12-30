import { $, esc, paint } from '../lib/dom.js';
import { sheetGuard } from './nav-trail.js';

/* The sheet: one <dialog> that slides up over the screen, for questions, forms and details. */

/** The top of a sheet: its title and the button that closes it. */
export const sheetHead = (title, closeLabel = 'Close') =>
  `<div class="sheet-h"><h2>${esc(title)}</h2><button class="btn small" data-close>${closeLabel}</button></div>`;

/** The same with a ✕, for the short forms of Body. */
export const closableHead = title =>
  `<div class="sheet-h"><h2>${esc(title)}</h2><button type="button" class="sheet-x" data-close aria-label="Close">✕</button></div>`;

/** Opens the sheet with this content, or replaces what's in it. An element with data-close closes it. */
export function sheet(html) {
  const dialog = $('#sheet');
  const body = $('#sheetBody');
  body.innerHTML = html;
  paint(body);
  if (!dialog.open) {
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute('open', ''); // an older browser: it shows, but doesn't hold the focus
    }
    sheetGuard();
  }
  body.scrollTop = 0;
}

/** Closes the sheet. */
export function closeSheet() {
  const dialog = $('#sheet');
  if (dialog.open) dialog.close();
}

/* A tap beside the sheet lands on the dialog itself. */
$('#sheet').addEventListener('click', event => {
  if (event.target.id === 'sheet' || event.target.closest('[data-close]')) closeSheet();
});
