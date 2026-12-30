import { Haptic, Sfx } from '../../device/sound.js';
import { formDay, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, fromW, inRange } from '../../store/units.js';
import { allSets } from '../../training/records.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

export function liftForm() {
  const names = Object.keys(TY.exmap).sort();
  sheet(`<div class="sheet-h"><h2>Log a Lift</h2><button class="btn small" data-close>Close</button></div>
  <form class="stack" id="xForm" autocomplete="off"><label class="f">Exercise<input id="xName" list="exNames" placeholder="Start typing"></label><datalist id="exNames">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <label class="f">Date<input type="date" id="xDate" value="${today()}"></label>
  <div id="xSets" class="sets">${[0, 1, 2].map(k => `<div class="set" data-k="${k}"><span class="sn">${k + 1}</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="${weightUnit()}" data-f="w"><input type="number" min="0" inputmode="numeric" placeholder="reps" data-f="r"><span></span><span></span></div>`).join('')}</div>
  <button type="button" class="btn small" id="xMore">+ Add a set</button><button class="btn primary wide">Save</button></form>`);
  $('#xMore').addEventListener('click', () => {
    const n = $$('#xSets .set').length;
    $('#xSets').insertAdjacentHTML(
      'beforeend',
      `<div class="set" data-k="${n}"><span class="sn">${n + 1}</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="${weightUnit()}" data-f="w"><input type="number" min="0" inputmode="numeric" placeholder="reps" data-f="r"><span></span><span></span></div>`,
    );
  });
  $('#xForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#xName').value.trim();
    if (!name) return toast('Pick an exercise');
    const sets = $$('#xSets .set')
      .map(r => ({
        w: r.querySelector('[data-f=w]').value.trim(),
        r: r.querySelector('[data-f=r]').value.trim(),
      }))
      .filter(x => x.w || x.r)
      .map(x => ({ w: fromW(x.w), r: x.r }));
    if (sets.some(x => (x.w !== '' && !inRange(+x.w, 'weight')) || (x.r && !inRange(+x.r, 'reps'))))
      return toast('Check the weights and reps');
    if (!sets.length) return toast('Enter at least one set');
    sets.forEach(x => {
      if (x.r) x.r = String(Math.round(+x.r) || 0);
    }); // reps are whole numbers
    const best = Math.max(...sets.map(x => +x.w || 0));
    const prevBest = Math.max(
      0,
      ...allSets()
        .filter(s => s.name === name)
        .map(s => s.w),
    );
    const date = formDay($('#xDate').value);
    if (!date) return toast('Check the date');
    state.extra.push({ id: uid(), name, date, sets });
    save();
    closeSheet();
    render();
    const isPR = best > prevBest && prevBest;
    if (isPR) {
      Sfx.triad();
      Haptic.win();
    }
    toast(isPR ? `New PR: ${name} ${fmtW(best)}` : 'Lift saved');
  });
}
