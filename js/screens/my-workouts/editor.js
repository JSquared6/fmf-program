import { $, esc, paint } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { wholeNumberIn } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { exIndex, isKnownEx } from '../../training/exercises.js';
import { routineById } from '../../training/routines.js';
import { go } from '../../ui/router.js';
import { blankItem, draft, setDraft } from './draft.js';
import { onPicked, openPicker } from './exercise-picker.js';
/* #my/edit/<id> and #my/edit/new: the form for a workout. It changes `draft`; only Save writes it to `state`. */

const LETTERS = 26;
const MOST_SETS = 10;
const LONGEST_NAME = 60;

/** A workout with one empty exercise, not saved yet. */
const newWorkout = () => ({ id: uid(), name: '', notes: '', items: [blankItem()] });

/** @param {string} id a workout, or 'new' */
export function viewMyEdit(id) {
  const existing = id === 'new' ? null : routineById(id);
  if (draft?._for !== id) setDraft(existing ? JSON.parse(JSON.stringify(existing)) : newWorkout());
  draft._for = id;
  return `<button class="back" data-back="#my">← My Workouts</button>
  <div class="cyc-head"><h2>${existing ? 'Edit Workout' : 'New Workout'}</h2></div>
  <form class="stack mt10" id="rForm" autocomplete="off">
    <label class="f">Name this workout<input id="rName" value="${esc(draft.name)}" placeholder="e.g. Hotel Leg Day" maxlength="${LONGEST_NAME}"></label>
    <label class="f">Workout notes (optional)<textarea id="rNotes" class="notes" placeholder="Warm up with the Upper Flow first.">${esc(draft.notes || '')}</textarea></label>
    <div class="stack" id="rItems">${itemCards()}</div>
    <button type="button" class="btn wide" id="rAdd">+ Add exercise</button>
    <div class="row"><button class="btn primary grow">Save workout</button></div>
    ${existing ? `<button type="button" class="btn ghost c-bad" id="rDel">Delete this workout</button>` : ''}
  </form>`;
}

/** The cards of all exercises. */
const itemCards = () => draft.items.map(itemCard).join('');

/** The card of one exercise: its letter, its boxes, and the buttons to move or remove it. */
function itemCard(item, index, items) {
  const letter = String.fromCharCode('A'.charCodeAt(0) + (index % LETTERS));
  const isLast = index === items.length - 1;
  return `<div class="card stack ritem" data-i="${index}">
    <div class="row"><span class="blk-id">${letter}</span><b class="grow">Exercise ${index + 1}</b>
      <button type="button" class="btn small" data-mv="-1" ${index === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
      <button type="button" class="btn small" data-mv="1" ${isLast ? 'disabled' : ''} aria-label="Move down">↓</button>
      <button type="button" class="btn small" data-rm aria-label="Remove exercise">✕</button></div>
    ${exerciseField(item)}
    <div class="grid3"><label class="f">Sets<input type="number" min="1" max="${MOST_SETS}" inputmode="numeric" data-k="sets" value="${esc(item.sets)}"></label>
      <label class="f">Reps<input data-k="reps" value="${esc(item.reps)}" placeholder="8 or 30 s"></label>
      <label class="f">Rest<input data-k="rest" value="${esc(item.rest)}" placeholder="90 s"></label></div>
    <label class="f">Load or note (optional)<input data-k="load" value="${esc(item.load)}" placeholder="75% of 1RM, RPE 8, 20 lb vest"></label>
  </div>`;
}

/** An exercise from the book: a button with its name (tap to change) and a how-to link. The user's own: also a box for its name. */
function exerciseField({ name, _custom: isMarkedCustom }) {
  const isCustom = isMarkedCustom || (name && !isKnownEx(name));
  const guide = name && !isCustom ? exIndex(name) : null;
  const label = isCustom ? 'Custom exercise' : esc(name) || 'Choose an exercise';
  const nameBox = `<input data-k="name" value="${esc(name)}" placeholder="Name this exercise, e.g. Sled Push" maxlength="${LONGEST_NAME}" aria-label="Custom exercise name">`;
  return `<div class="f"><span>Exercise</span>
    <button type="button" class="btn pick-btn ${name || isCustom ? '' : 'unset'}" data-pick-open aria-haspopup="dialog">
      <span class="grow">${label}</span><span aria-hidden="true">▾</span></button>
    ${isCustom ? nameBox : ''}
    ${guide == null ? '' : `<button type="button" class="ex-link fs13 how" data-ex="${guide}">How to do it</button>`}</div>`;
}

/** Draws the exercises again after one was added, moved or removed. */
function redrawItems() {
  const list = $('#rItems');
  if (!list) return; // the picker was still open when the user left the editor
  list.innerHTML = itemCards();
  paint(list);
}

/** Moves an exercise up (-1) or down (1). */
function moveItem(from, step) {
  const { items } = draft;
  const to = from + step;
  [items[from], items[to]] = [items[to], items[from]];
  redrawItems();
}

/** Removes an exercise. The last one is replaced by an empty one. */
function removeItem(index) {
  draft.items.splice(index, 1);
  if (!draft.items.length) draft.items.push(blankItem());
  redrawItems();
}

/** Handles a tap on an exercise's buttons. */
function onItemTap(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const index = +button.closest('.ritem').dataset.i;
  const { pickOpen, mv: step, rm: isRemove } = button.dataset;
  if (pickOpen !== undefined) openPicker(index);
  else if (step) moveItem(index, +step);
  else if (isRemove !== undefined) removeItem(index);
}

/** A number of sets within the limits, as text. Nonsense gives the usual number. */
const setCount = typed =>
  String(Math.min(MOST_SETS, Math.max(1, wholeNumberIn(typed) || +blankItem().sets)));

/** The exercises as they are saved: without the ones that have no name. */
const namedItems = () =>
  draft.items
    .map(({ name, sets, reps, rest, load }) => ({
      name: name.trim(),
      sets: setCount(sets),
      reps,
      rest,
      load,
    }))
    .filter(item => item.name);

/** Checks and saves the workout. Exercises without a name are left out. */
function saveWorkout() {
  const name = draft.name.trim();
  if (!name) {
    toast('Give the workout a name');
    $('#rName').focus();
    return;
  }
  const items = namedItems();
  if (!items.length) {
    toast('Add at least one exercise');
    return;
  }
  const workout = { id: draft.id, name, notes: (draft.notes || '').trim(), items };
  const place = state.routines.findIndex(other => other.id === workout.id);
  if (place >= 0) state.routines[place] = workout;
  else state.routines.push(workout);
  leaveEditor('Workout saved');
}

/** Deletes a workout and every run of it. */
function deleteWorkout(id) {
  state.routines = state.routines.filter(workout => workout.id !== id);
  state.runs = state.runs.filter(run => run.rid !== id);
  leaveEditor('Workout deleted');
}

/** Saves, closes the editor, and goes back to My Workouts. */
function leaveEditor(message) {
  save();
  setDraft(null);
  toast(message);
  go('#my');
}

/** Makes the editor work. @param {string} id of the workout, or 'new' */
export function wireEditor(id) {
  onPicked(redrawItems);
  $('#rName').addEventListener('input', ({ target }) => {
    draft.name = target.value;
  });
  $('#rNotes').addEventListener('input', ({ target }) => {
    draft.notes = target.value;
  });
  $('#rItems').addEventListener('input', ({ target }) => {
    const card = target.closest('.ritem');
    if (card && target.dataset.k) draft.items[+card.dataset.i][target.dataset.k] = target.value;
  });
  $('#rItems').addEventListener('click', onItemTap);
  $('#rAdd').addEventListener('click', () => {
    draft.items.push(blankItem());
    redrawItems();
    openPicker(draft.items.length - 1);
  });
  $('#rForm').addEventListener('submit', event => {
    event.preventDefault();
    saveWorkout();
  });
  $('#rDel')?.addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to delete', () => deleteWorkout(id)),
  );
}
