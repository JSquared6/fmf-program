import { Sfx } from '../../device/sound.js';
import { $, esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { state } from '../../store/state.js';
import { leftOut } from '../../training/workout-state.js';
import { closeSheet, sheet } from '../../ui/sheet.js';
import { markSet, setKey } from './check-set.js';
import { redrawBlocks } from './redraw.js';

/** True for a set with a number in the log but no ✓. A half-typed time isn't in the log yet, so it isn't a set. */
function isTypedOnly(row) {
  const { sid, key } = row.closest('.sets').dataset;
  const log = own(state.logs, sid) ? state.logs[sid] : {};
  const set = (log[key] || [])[row.dataset.k];
  if (!set || set.ok || leftOut.has(setKey(row))) return false;
  return [...row.querySelectorAll('input')].some(
    input => input.value.trim() && set[input.dataset.f],
  );
}

/** The question, with how many sets of each exercise it's about. */
function questionHTML(rows) {
  const isOne = rows.length === 1;
  const counts = new Map();
  for (const row of rows) {
    const { name } = row.closest('.sets').dataset;
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const lines = [...counts].map(
    ([name, count]) =>
      `<div class="hrow"><div class="t"><b>${esc(name)}</b></div><span>${count} ${count === 1 ? 'set' : 'sets'}</span></div>`,
  );
  return `<div class="sheet-h"><h2>Count ${isOne ? 'this set' : `these ${rows.length} sets`}?</h2></div><p class="m0">You typed ${isOne ? 'a number' : 'numbers'} but didn't tap ✓.</p>
    <div class="list mt10">${lines.join('')}</div>
    <div class="stack mt10"><button class="btn primary wide" id="typedYes">Yes, count ${isOne ? 'it' : 'them'}</button><button class="btn wide" id="typedNo">No, leave ${isOne ? 'it' : 'them'} out</button></div>`;
}

/**
 * Asks "Count these 7 sets?" when some were typed but not checked, then goes on. Closing the question goes nowhere: they are
 * still in the block.
 * @param {string} id the session
 * @param {Element} root where to look
 * @param {() => void} onward
 */
export function askTyped(id, root, onward) {
  const rows = [...root.querySelectorAll('.sets .set')].filter(isTypedOnly);
  if (!rows.length) {
    onward();
    return;
  }
  sheet(questionHTML(rows));
  $('#typedYes').addEventListener('click', () => {
    closeSheet();
    rows.forEach(row => markSet(row, true));
    Sfx.click();
    // an On-Ramp test sets the reps further on
    if (rows.some(row => row.closest('.sets').dataset.test)) redrawBlocks(id);
    onward();
  });
  $('#typedNo').addEventListener('click', () => {
    closeSheet();
    rows.forEach(row => leftOut.add(setKey(row)));
    onward();
  });
}
