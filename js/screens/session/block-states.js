import { $, $$ } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { state } from '../../store/state.js';
import { sessUi } from '../../training/workout-state.js';

/** The blocks of the workout on screen, in order. */
export const blockSections = () => $$('#view .blocks > .blk');

/** The first block that isn't done: progress-strip.js marks it. */
export const curBlk = () => $('#view .blocks > .blk.cur');

/** Each block of the workout on screen: true when it's ticked, or when every set in it is checked. */
export function blockStates(id) {
  const ticked = (own(state.logs, id) && state.logs[id]._bd) || {};
  return blockSections().map(section => {
    const checks = [...section.querySelectorAll('.chk')];
    const allChecked = checks.length > 0 && checks.every(check => check.classList.contains('on'));
    return !!ticked[section.dataset.bk] || allChecked;
  });
}

/**
 * The place of the block being worked on: the one they started or opened. -1 when they just finished one and haven't gone on
 * yet.
 * @param {string} id
 * @param {boolean[]} states from blockStates()
 */
export function atBlk(id, states) {
  const open = sessUi(id)?.bk;
  const index = open ? blockSections().findIndex(section => section.dataset.bk === open) : -1;
  return index >= 0 && !states[index] ? index : -1;
}
