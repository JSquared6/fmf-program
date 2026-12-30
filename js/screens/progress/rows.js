import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { TESTS } from '../../program/standards.js';
import { fmtW, showW } from '../../store/units.js';
import { fmtVal } from '../../training/standards.js';

/** One exercise in the list of records. @param {object} record from prTable() */
export function prRow({ name, w: heaviest, wr: reps, e: estimate, r: mostReps, n: sets }) {
  const facts = [
    heaviest ? `Heaviest ${fmtW(heaviest)} × ${reps || '?'}` : '',
    estimate ? `est. 1RM ${Math.round(+showW(estimate))}` : '',
    mostReps ? `most reps ${mostReps}` : '',
    `${sets} sets`,
  ];
  return `<button class="li" data-prog="${esc(name)}"><div class="t"><b>${esc(name)}</b><span>${facts.filter(Boolean).join(' · ')}</span></div><span class="chev">›</span></button>`;
}

/** One test result in a list. @param {import('../../store/state.js').State['tests'][number]} test */
export const testRow = ({ id, type, value, date, note }) =>
  `<button class="hrow li-btn" data-tid="${esc(id)}"><div class="t"><b>${esc(TESTS[type].label)}: ${fmtVal(type, value)}</b><span>${fmtDate(date)}${note ? ` · ${esc(note)}` : ''}</span></div><span class="chev">›</span></button>`;
