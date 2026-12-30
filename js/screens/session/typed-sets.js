import { Sfx } from '../../device/sound.js';
import { $, esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { markSet, setKey } from './check-set.js';
import { redrawBlocks } from './redraw.js';
import { state } from '../../store/state.js';
import { leftOut } from '../../training/workout-state.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

function typedRows(root) {
  return [...root.querySelectorAll('.sets .set')].filter(row => {
    const box = row.closest('.sets'),
      log = own(state.logs, box.dataset.sid) ? state.logs[box.dataset.sid] : {},
      x = (log[box.dataset.key] || [])[row.dataset.k];
    return (
      x &&
      !x.ok &&
      !leftOut.has(setKey(row)) &&
      [...row.querySelectorAll('input')].some(i => i.value.trim() && x[i.dataset.f])
    ); // what the log took: a half-typed time isn't a set yet
  });
}

// Asks "Count these 7 sets?" when there are any, then goes on. Closing the question goes nowhere: they are still in the block.
export function askTyped(id, root, onward) {
  const rows = typedRows(root),
    n = rows.length;
  if (!n) return onward();
  const names = new Map();
  rows.forEach(r => {
    const x = r.closest('.sets').dataset.name;
    names.set(x, (names.get(x) || 0) + 1);
  });
  sheet(`<div class="sheet-h"><h2>Count ${n === 1 ? 'this set' : `these ${n} sets`}?</h2></div><p class="m0">You typed ${n === 1 ? 'a number' : 'numbers'} but didn't tap ✓.</p>
    <div class="list mt10">${[...names].map(([x, k]) => `<div class="hrow"><div class="t"><b>${esc(x)}</b></div><span>${k} ${k === 1 ? 'set' : 'sets'}</span></div>`).join('')}</div>
    <div class="stack mt10"><button class="btn primary wide" id="typedYes">Yes, count ${n === 1 ? 'it' : 'them'}</button><button class="btn wide" id="typedNo">No, leave ${n === 1 ? 'it' : 'them'} out</button></div>`);
  const answer = yes => {
    closeSheet();
    if (yes) {
      rows.forEach(r => markSet(r, true));
      Sfx.click();
      if (rows.some(r => r.closest('.sets').dataset.test)) redrawBlocks(id);
    } // an On-Ramp test sets the reps further on
    else rows.forEach(r => leftOut.add(setKey(r)));
    onward();
  };
  $('#typedYes').addEventListener('click', () => answer(true));
  $('#typedNo').addEventListener('click', () => answer(false));
}
