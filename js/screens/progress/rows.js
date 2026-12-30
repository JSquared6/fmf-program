import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { TESTS } from '../../program/standards.js';
import { fmtW, showW } from '../../store/units.js';
import { fmtVal } from '../../training/standards.js';

export const prRow = x =>
  `<button class="li" data-prog="${esc(x.name)}"><div class="t"><b>${esc(x.name)}</b><span>${[x.w ? `Heaviest ${fmtW(x.w)} × ${x.wr || '?'}` : '', x.e ? `est. 1RM ${Math.round(+showW(x.e))}` : '', x.r ? `most reps ${x.r}` : '', `${x.n} sets`].filter(Boolean).join(' · ')}</span></div><span class="chev">›</span></button>`;

export const testRow = t =>
  `<button class="hrow li-btn" data-tid="${esc(t.id)}"><div class="t"><b>${esc(TESTS[t.type].label)}: ${fmtVal(t.type, t.value)}</b><span>${fmtDate(t.date)}${t.note ? ' · ' + esc(t.note) : ''}</span></div><span class="chev">›</span></button>`;
