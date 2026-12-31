import { $, $$, esc } from '../../lib/dom.js';
import { pickCatalog } from '../../training/exercises.js';
import { closeSheet, sheet, sheetHead } from '../../ui/sheet.js';
import { draft, isUntouched } from './draft.js';
/* The picker: a sheet with every exercise and workout of the book, to fill one card of the editor. */

const LONGEST_NAME = 60;
const HEADING_GAP_PX = 8;

let pickFor = null; // the place of the card the open picker fills
let redrawEditor = null;

/** Tells the picker how to draw the editor again after a pick. */
export function onPicked(redraw) {
  redrawEditor = redraw;
}

/** What stands under a name: the equipment, or what kind of thing it is. */
function noteOf({ i: index, free: isWorkout }, group, subgroup) {
  if (isWorkout) return group === 'Run' ? 'Run session' : 'Cardio';
  const equipment = index == null ? [] : (TY.exercises[index].eq ?? []);
  return equipment.length ? equipment.join(', ') : subgroup || group;
}

/** One exercise in the picker, with the words the search looks at. */
function itemButton(item, group, subgroup) {
  const note = noteOf(item, group, subgroup);
  const searched = [item.label, group, subgroup, note].join(' ').toLowerCase();
  return `<button type="button" class="li pk" data-pick="${esc(item.label)}" data-k="${esc(searched)}"><div class="t"><b>${esc(item.label)}</b><span>${esc(note)}</span></div></button>`;
}

/** One part of a group, with its heading if it has one. */
const subgroupHTML = ({ g: group, sub: subgroup, items }) =>
  `<div class="pk-s">${subgroup ? `<h4 class="pk-sh">${esc(subgroup)}</h4>` : ''}${items.map(item => itemButton(item, group, subgroup)).join('')}</div>`;

/** One group of exercises. */
const groupHTML = (group, catalog) =>
  `<div class="pk-g" data-g="${esc(group)}"><h3 class="pk-h">${esc(group)}</h3>${catalog
    .filter(part => part.g === group)
    .map(subgroupHTML)
    .join('')}</div>`;

/** A shorter name where the button would be too wide. */
const SHORT_NAMES = { 'Swim, Row & Bike': 'Swim' };

/** The button that scrolls to a group. */
const jumpButton = group =>
  `<button type="button" class="chip" data-jump="${esc(group)}">${esc(SHORT_NAMES[group] ?? group)}</button>`;

/** Opens the picker for the card at this place in the draft. */
export function openPicker(index) {
  pickFor = index;
  const catalog = pickCatalog();
  const groups = [...new Set(catalog.map(part => part.g))];
  sheet(`${sheetHead('Add an Exercise')}
    <div class="pk-top"><input type="search" class="search pk-q" id="pkQ" placeholder="Search exercises" autocomplete="off" aria-label="Search exercises">
      <div class="chips pk-jump" role="group" aria-label="Jump to">${groups.map(jumpButton).join('')}</div></div>
    <div class="pick-list" id="pkList">
      <button type="button" class="li pk pk-custom" data-pick-custom><div class="t"><b id="pkCustomT">✎ Custom exercise</b><span>Your own movement</span></div></button>
      ${groups.map(group => groupHTML(group, catalog)).join('')}</div>
    <p class="empty" id="pkNone" hidden>No match in the book. Tap Custom exercise above to add it by name.</p>`);
}

/** Shows only what matches every typed word. */
function filterPicker(typed) {
  const words = typed.toLowerCase().trim().split(/\s+/);
  let matches = 0;
  $$('#pkList .pk[data-pick]').forEach(button => {
    button.hidden = !words.every(word => button.dataset.k.includes(word));
    if (!button.hidden) matches++;
  });
  /** Hides the headings that have nothing left under them. */
  const hideEmpty = (selector, content) =>
    $$(`#pkList ${selector}`).forEach(part => {
      part.hidden = !$(`${content}:not([hidden])`, part);
    });
  hideEmpty('.pk-s', '.pk');
  hideEmpty('.pk-g', '.pk-s');
  $('#pkCustomT').textContent = typed.trim() ? `✎ Custom: “${typed.trim()}”` : '✎ Custom exercise';
  $('#pkNone').hidden = matches > 0;
}

/** Better numbers than 3 × 8 for a mobility exercise or a cardio session, or null for anything else. */
function usualNumbers(label) {
  const part = pickCatalog().find(({ items }) => items.some(item => item.label === label));
  if (part?.g === 'Mobility') {
    const isFlow = /Flow|Routine/.test(label);
    return { sets: '1', reps: isFlow ? '1 round' : '30 s', rest: '' };
  }
  const isWorkout = part?.items.find(item => item.label === label).free;
  return isWorkout ? { sets: '1', reps: '20 min', rest: '' } : null;
}

/** Puts the choice into its card. @param {boolean} isCustom it isn't from the book: the user names it */
function choose(label, isCustom) {
  const index = pickFor;
  const item = draft?.items[index];
  closeSheet();
  if (!item || !redrawEditor) return;
  item.name = label;
  if (isCustom) item._custom = true;
  else {
    delete item._custom;
    if (isUntouched(item)) Object.assign(item, usualNumbers(label));
  }
  redrawEditor();
  const target = isCustom ? 'input[data-k=name]' : '[data-pick-open]';
  $(`#rItems .ritem[data-i="${index}"] ${target}`)?.focus();
}

/** Scrolls a group's heading to just under the search bar. */
function jumpTo(groupName) {
  const group = $$('#pkList .pk-g').find(({ dataset }) => dataset.g === groupName);
  if (!group || group.hidden) return;
  const heading = $('.pk-h', group);
  /** Scrolls the group's heading to just under the search box. */
  const scrollCloser = () => {
    const distance =
      heading.getBoundingClientRect().top - $('.pk-top').getBoundingClientRect().bottom;
    $('#sheetBody').scrollTop += distance - HEADING_GAP_PX;
  };
  scrollCloser();
  scrollCloser(); // again: the search bar only sticks once the sheet has scrolled
}

$('#sheet').addEventListener('click', ({ target }) => {
  if (pickFor == null || !$('#pkList')) return;
  const jump = target.closest('[data-jump]');
  const picked = target.closest('[data-pick]');
  if (jump) jumpTo(jump.dataset.jump);
  else if (picked) choose(picked.dataset.pick, false);
  else if (target.closest('[data-pick-custom]'))
    choose($('#pkQ').value.trim().slice(0, LONGEST_NAME), true);
});

$('#sheet').addEventListener('input', ({ target }) => {
  if (target.id === 'pkQ') filterPicker(target.value);
});

$('#sheet').addEventListener('close', () => {
  pickFor = null;
});
