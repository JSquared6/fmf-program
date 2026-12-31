import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { trimN, typedNumber } from '../../lib/numbers.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { CM_PER_INCH, fromLen, INCHES_PER_FOOT, inRange, isKg } from '../../store/units.js';
import { heightIn } from '../../training/standards.js';
import { render } from '../../ui/router.js';
import { closableHead, closeSheet, sheet } from '../../ui/sheet.js';
/* The user's height: how it's shown and typed, and the sheet to change it. Stored in inches. */

/** The grey example in an empty height box. */
export const heightExample = () => (isKg() ? '178' : '70');

/** A height as people say it: "178 cm", or feet and inches to the half inch. */
export function fmtHeight(inches) {
  if (isKg()) return `${Math.round(inches * CM_PER_INCH)} cm`;
  const total = Math.round(inches * 2) / 2;
  const feet = Math.floor(total / INCHES_PER_FOOT);
  return `${feet}′${trimN(total - feet * INCHES_PER_FOOT)}″`;
}

const FEET_AND_INCHES = /^([4-7])\s*(?:'|′|’|-|\s|ft)\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|”|''|in)?$/;

/**
 * A typed height in inches, as text: "70", "5'10", "5 10" or "5-10"; in kilograms mode a plain number of centimetres.
 * @returns {string|null} '' when blank, null when it makes no sense
 */
export function readHeight(typed) {
  const text = typedNumber(typed);
  if (!text) return '';
  const match = isKg() ? null : text.match(FEET_AND_INCHES);
  let height = +fromLen(text);
  if (match) {
    const [, feet, inches] = match;
    height = +inches < INCHES_PER_FOOT ? +feet * INCHES_PER_FOOT + +inches : NaN;
  }
  return height > 0 && inRange(height, 'height') ? trimN(height) : null;
}

/** What to say when readHeight() gives null. */
export const heightProblem = () =>
  isKg() ? 'Height must be 122–243 cm' : "Height must be 48–96 inches, like 70 or 5'10";

/** The box a height is typed in. @param {string} [value] a value attribute, for what it starts with */
export const heightInput = (id, value = '') =>
  `<input id="${id}" type="text" inputmode="${isKg() ? 'decimal' : 'text'}"${value} placeholder="${heightExample()}">`;

/** Opens the sheet to add or change the height. */
export function heightSheet() {
  const height = heightIn();
  const inUnit = isKg() ? String(Math.round(height * CM_PER_INCH)) : trimN(height);
  sheet(`${closableHead('Height')}<form class="stack" id="hForm" autocomplete="off"><label class="f">${isKg() ? 'Centimetres' : "Inches, or feet and inches like 5'10"}${heightInput('hV', ` value="${height ? esc(inUnit) : ''}"`)}</label>
    <p class="muted fs14 m0">Used for your waist-to-height ratio and your broad jump target.</p><button class="btn primary wide">Save height</button></form>`);
  $('#hForm').addEventListener('submit', event => {
    event.preventDefault();
    const typed = readHeight($('#hV').value);
    if (!typed) {
      toast(heightProblem());
      return;
    }
    state.profile.height = typed;
    save();
    closeSheet();
    render();
    toast('Height saved');
  });
}
