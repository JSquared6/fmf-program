import { fmtDate, formDay, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { roundTo5 } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { parseTime } from '../../lib/time.js';
import { TESTS, testValue } from '../../program/standards.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, fromW, inRange, isKg } from '../../store/units.js';
import { fmtVal, heightIn, tierText } from '../../training/standards.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

// Detail sheets: what was logged, and Delete (tap twice).
export function testSheet(id) {
  const t = state.tests.find(x => x.id === id);
  if (!t) return;
  sheet(`<div class="sheet-h"><h2>${esc(TESTS[t.type].label)}</h2><button class="btn small" data-close>Close</button></div>
    <p class="big-v m0">${fmtVal(t.type, t.value)}</p><p class="muted m0">${esc(fmtDate(t.date))}${t.note ? ' · ' + esc(t.note) : ''}</p>
    ${TESTS[t.type].tiers ? `<p class="m0 fs14">${esc(tierText(t.type, state.settings.bracket, t.value))}</p>` : ''}
    <button class="btn wide" id="tDel">Delete this result</button>`);
  $('#tDel').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to delete', () => {
      state.tests = state.tests.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
      toast('Result deleted');
    }),
  );
}

export function testForm(type) {
  const opts = Object.entries(TESTS)
    .map(
      ([k, t]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(t.label)}</option>`,
    )
    .join('');
  sheet(`<div class="sheet-h"><h2>Log a Test</h2><button class="btn small" data-close>Close</button></div>
  <form class="stack" id="tForm" autocomplete="off"><label class="f">Test<select id="tType">${opts}</select></label>
  <div class="grid2"><label class="f">Date<input type="date" id="tDate" value="${today()}"></label><label class="f"><span id="tLbl">Result</span><input id="tVal" inputmode="decimal"></label></div>
  <label class="f" id="tSet3Wrap" hidden><span><input type="checkbox" id="tSet3" class="wauto"> I did a hard set of 3, estimate my 1RM</span></label>
  <p class="muted fs13 m0" id="tHelp"></p>
  ${state.profile.gender ? '' : `<div class="f"><span>Gender</span><div class="seg" id="tG"><button type="button" data-v="M" aria-pressed="${state.settings.bracket === 'M'}">Male</button><button type="button" data-v="F" aria-pressed="${state.settings.bracket === 'F'}">Female</button></div><span class="muted fs12">Sets your tiers. Asked once.</span></div>`}
  <label class="f" id="tHtW" hidden>Height (${isKg() ? 'cm' : 'inches'})<input id="tHt" inputmode="decimal" placeholder="${isKg() ? '178' : '70'}"></label>
  <label class="f">Note (optional)<input id="tNote" placeholder="Treadmill, 1% incline"></label>
  <button class="btn primary wide">Save</button></form>`);
  const tg = $('#tG');
  if (tg)
    tg.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      $$('#tG button').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
  const upd = () => {
    const t = TESTS[$('#tType').value];
    $('#tLbl').textContent =
      t.unit === 'time'
        ? 'Time (m:ss)'
        : t.unit === 'in'
          ? isKg()
            ? 'Distance (cm)'
            : 'Distance (inches or 7-3)'
          : t.unit === 'lb'
            ? `Weight (${weightUnit()})`
            : 'Reps';
    $('#tVal').placeholder =
      t.unit === 'time'
        ? t.label.includes('400')
          ? '1:12'
          : t.label.includes('Ruck')
            ? '52:00'
            : t.label.includes('Plank')
              ? '2:30'
              : '14:30'
        : t.unit === 'in'
          ? isKg()
            ? '221'
            : '7-3'
          : '';
    $('#tSet3Wrap').hidden = t.kind !== 'lift';
    $('#tHelp').textContent =
      t.kind === 'lift' ? 'A hard set of 3 at RPE 9 is about 93% of your 1RM.' : '';
    $('#tHtW').hidden = !(t.htx && !heightIn());
  };
  $('#tType').addEventListener('change', upd);
  upd();
  $('#tForm').addEventListener('submit', e => {
    e.preventDefault();
    const type = $('#tType').value,
      t = TESTS[type];
    let raw = $('#tVal').value.trim(),
      v;
    if (t.unit === 'time')
      v = type === 'plank' && /^\d{1,3}$/.test(raw) ? +raw : parseTime(raw); // a bare plank number is seconds ("150" is 2:30), a bare run number minutes (14)
    else if (t.unit === 'in') {
      const m = raw.match(/^(\d+)\s*[-' ]\s*(\d+)/);
      v = isKg() ? parseFloat(raw) / 2.54 : m ? +m[1] * 12 + +m[2] : parseFloat(raw);
    } else if (t.unit === 'lb') v = +fromW(parseFloat(raw));
    else v = parseFloat(raw);
    v = testValue(t.unit, v); // same limits and rounding as a restored backup
    if (v == null) return toast('Check the result');
    let note = $('#tNote').value.trim();
    if (t.kind === 'lift' && $('#tSet3').checked) {
      const est = roundTo5(v / 0.93);
      if (testValue(t.unit, est) == null) return toast('Check the result');
      note = `Estimated from a set of 3 at ${fmtW(v)}${note ? ' · ' + note : ''}`;
      v = est;
    }
    const date = formDay($('#tDate').value);
    if (!date) return toast('Check the date');
    const hv = !$('#tHtW').hidden && $('#tHt').value.trim().replace(',', '.');
    if (hv) {
      const ht = Math.round((isKg() ? +hv / 2.54 : +hv) * 10) / 10;
      if (!inRange(ht, 'height')) return toast('Check the height');
      state.profile.height = String(ht);
    }
    const gp = $('#tG [aria-pressed="true"]');
    if (gp) state.settings.bracket = state.profile.gender = gp.dataset.v;
    state.tests.push({ id: uid(), ts: Date.now(), type, date, value: v, note });
    save();
    closeSheet();
    render();
    toast(`${t.label}: ${fmtVal(type, v)} saved`);
  });
}
