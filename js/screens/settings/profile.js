import { isDay } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { trimN } from '../../lib/numbers.js';
import { obAge } from '../welcome/welcome.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { inRange, isKg } from '../../store/units.js';
import { go } from '../../ui/router.js';

export function viewProfile() {
  const P = state.profile,
    st = state.settings,
    age = obAge(P.birthday);
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Your Profile</h2><p>Optional. It stays on this phone and goes into your backups.</p></div>
  <form class="stack mt10" id="pForm" autocomplete="off">
    <div class="card stack"><label class="f">Preferred name or username<input id="pPref" maxlength="40" value="${esc(P.preferred)}" placeholder="What the app calls you"></label>
      <div class="grid3"><label class="f">First<input id="pFirst" maxlength="40" value="${esc(P.first)}"></label><label class="f">Middle<input id="pMid" maxlength="40" value="${esc(P.middle)}"></label><label class="f">Last<input id="pLast" maxlength="40" value="${esc(P.last)}"></label></div>
      <div class="grid2"><label class="f">Birthday<input id="pBday" type="date" value="${esc(P.birthday)}"></label><div class="f ob-age"><span>Age</span><b id="pAge">${age ?? '—'}</b></div></div>
      <label class="f">Height (${isKg() ? 'cm' : 'inches'})<input id="pHt" type="text" inputmode="decimal" value="${P.height ? esc(isKg() ? String(Math.round(P.height * 2.54)) : trimN(P.height)) : ''}" placeholder="${isKg() ? '178' : '70'}"></label>
      <p class="muted note">Sets your broad jump tiers and your waist-to-height ratio.</p></div>
    <div class="card stack"><b>Gender</b><div class="seg" id="pG"><button type="button" data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button type="button" data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div>
      <p class="muted note">Sets your Phantoms Combine bracket and the book's loads for men or women.</p></div>
    <button class="btn primary wide">Save</button>
  </form>`;
}

export function wireProfile() {
  $('#view').addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  $('#pBday').addEventListener('input', e => {
    $('#pAge').textContent = obAge(e.target.value) ?? '—';
  });
  $('#pG').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    state.settings.bracket = state.profile.gender = b.dataset.v;
    save();
    $$('#pG button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('#pForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = id =>
        $('#' + id)
          .value.trim()
          .slice(0, 40),
      bd = $('#pBday').value;
    if (bd && !isDay(bd)) return toast('Check the birthday');
    const hv = $('#pHt').value.trim().replace(',', '.'),
      ht = hv ? Math.round((isKg() ? +hv / 2.54 : +hv) * 10) / 10 : '';
    if (hv && !inRange(ht, 'height'))
      return toast(isKg() ? 'Check the height, in cm' : 'Check the height, in inches');
    Object.assign(state.profile, {
      preferred: v('pPref'),
      first: v('pFirst'),
      middle: v('pMid'),
      last: v('pLast'),
      birthday: bd,
      height: ht === '' ? '' : String(ht),
    });
    save();
    toast('Profile saved');
    go('#more');
  });
}
