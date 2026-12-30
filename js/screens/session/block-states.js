import { $, $$ } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { state } from '../../store/state.js';
import { sessUi } from '../../training/workout-state.js';

export const curBlk = () => $('#view .blocks > .blk.cur');

// The block being worked on: the one they started or opened. -1 when they just finished one and haven't gone on yet.
export function atBlk(id, st) {
  const u = sessUi(id),
    i = u && u.bk ? $$('#view .blocks > .blk').findIndex(x => x.dataset.bk === u.bk) : -1;
  return i >= 0 && !st[i] ? i : -1;
}

// Each block: done (ticked, or every set checked), or not. The current block is the first one not done.
export function blockStates(id) {
  const v = $('#view'),
    bd = (own(state.logs, id) && state.logs[id]._bd) || {};
  return [...v.querySelectorAll('.blocks > .blk')].map(sec => {
    const chk = [...sec.querySelectorAll('.chk')];
    return !!bd[sec.dataset.bk] || (chk.length > 0 && chk.every(c => c.classList.contains('on')));
  });
}
