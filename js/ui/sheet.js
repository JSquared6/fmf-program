import { $, paint } from '../lib/dom.js';
import { sheetGuard } from './nav-trail.js';

/* The sheet: one <dialog> that slides up over the screen, for questions, forms and details. */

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
