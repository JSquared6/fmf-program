import { ageFrom, isDay } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { trimN } from '../../lib/numbers.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { CM_PER_INCH, isKg } from '../../store/units.js';
import { go } from '../../ui/router.js';
import { heightExample, heightProblem, readHeight } from '../progress/height.js';
import { setGender, showChoice, wireChoice } from '../shared/choice-buttons.js';
/* #settings/profile: name, birthday, height and gender. All of it is optional. */

const LONGEST_NAME = 40;

/** One name box. */
const nameInput = (id, value, placeholder = '') =>
  `<input id="${id}" maxlength="${LONGEST_NAME}" value="${esc(value)}"${placeholder && ` placeholder="${placeholder}"`}>`;

/** The age, or a dash without a birthday. */
const ageText = birthday => ageFrom(birthday) ?? '—';

/** The height in the user's unit, for the box. */
function heightText({ height }) {
  if (!height) return '';
  return isKg() ? String(Math.round(height * CM_PER_INCH)) : trimN(height);
}

/** #settings/profile: name, age, height and goals. */
export function viewProfile() {
  const { profile } = state;
  const { preferred, first, middle, last, birthday } = profile;
  /** Marks the picked gender. */
  const isPressed = gender => `aria-pressed="${state.settings.bracket === gender}"`;
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Your Profile</h2><p>Optional. It stays on this phone and goes into your backups.</p></div>
  <form class="stack mt10" id="pForm" autocomplete="off">
    <div class="card stack"><label class="f">Preferred name or username${nameInput('pPref', preferred, 'What the app calls you')}</label>
      <div class="grid3"><label class="f">First${nameInput('pFirst', first)}</label><label class="f">Middle${nameInput('pMid', middle)}</label><label class="f">Last${nameInput('pLast', last)}</label></div>
      <div class="grid2"><label class="f">Birthday<input id="pBday" type="date" value="${esc(birthday)}"></label><div class="f ob-age"><span>Age</span><b id="pAge">${ageText(birthday)}</b></div></div>
      <label class="f">Height (${isKg() ? 'cm' : 'inches'})<input id="pHt" type="text" inputmode="decimal" value="${esc(heightText(profile))}" placeholder="${heightExample()}"></label>
      <p class="muted note">Sets your broad jump tiers and your waist-to-height ratio.</p></div>
    <div class="card stack"><b>Gender</b><div class="seg" id="pG"><button type="button" data-v="M" ${isPressed('M')}>Male</button><button type="button" data-v="F" ${isPressed('F')}>Female</button></div>
      <p class="muted note">Sets your Phantoms Combine bracket and the book's loads for men or women.</p></div>
    <button class="btn primary wide">Save</button>
  </form>`;
}

/** What is typed in a name box, cut to the longest name. */
const nameIn = id => $(id).value.trim().slice(0, LONGEST_NAME);

/** Checks and saves the profile. */
function saveProfile(event) {
  event.preventDefault();
  const birthday = $('#pBday').value;
  if (birthday && !isDay(birthday)) {
    toast('Check the birthday');
    return;
  }
  const height = readHeight($('#pHt').value);
  if (height == null) {
    toast(heightProblem());
    return;
  }
  Object.assign(state.profile, {
    preferred: nameIn('#pPref'),
    first: nameIn('#pFirst'),
    middle: nameIn('#pMid'),
    last: nameIn('#pLast'),
    birthday,
    height,
  });
  save();
  toast('Profile saved');
  go('#more');
}

/** Makes #settings/profile work. Every field saves when it changes. */
export function wireProfile() {
  $('#pBday').addEventListener('input', ({ target }) => {
    $('#pAge').textContent = ageText(target.value);
  });
  wireChoice('#pG', gender => {
    setGender(gender);
    showChoice('#pG', gender);
  });
  $('#pForm').addEventListener('submit', saveProfile);
}
