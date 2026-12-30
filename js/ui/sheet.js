import { $, paint } from '../lib/dom.js';
import { sheetGuard } from './nav-trail.js';

export function sheet(html) {
  const d = $('#sheet');
  $('#sheetBody').innerHTML = html;
  paint($('#sheetBody'));
  if (!d.open) {
    try {
      d.showModal();
    } catch (e) {
      d.setAttribute('open', '');
    }
    sheetGuard();
  }
  $('#sheetBody').scrollTop = 0;
}

export function closeSheet() {
  const d = $('#sheet');
  if (d.open) d.close();
}

$('#sheet').addEventListener('click', e => {
  if (e.target.id === 'sheet') return closeSheet();
  const c = e.target.closest('[data-close]');
  if (c) {
    closeSheet();
  }
});
