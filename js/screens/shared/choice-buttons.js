import { $, $$ } from '../../lib/dom.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
/* A row of buttons to pick one of a few values: units, gender, theme. */

/**
 * Calls `onPick` with the picked button's data-v.
 * @param {string} id of the row, as "#setU"
 * @param {(value: string) => void} onPick
 */
export function wireChoice(id, onPick) {
  $(id)?.addEventListener('click', event => {
    const picked = event.target.closest('button');
    if (picked) onPick(picked.dataset.v);
  });
}

/** Shows which value is picked, without drawing the screen again. */
export function showChoice(id, value) {
  $$(`${id} button`).forEach(button =>
    button.setAttribute('aria-pressed', button.dataset.v === value),
  );
}

/** One place for the two choices that more than one screen offers. */
export function setGender(gender) {
  state.settings.bracket = state.profile.gender = gender;
  save();
}

/** @param {'lb'|'kg'} units */
export function setUnits(units) {
  state.settings.units = units;
  save();
}
