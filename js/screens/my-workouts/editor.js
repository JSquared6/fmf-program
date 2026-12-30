import { $, esc, paint } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { blankItem, draft, setDraft } from './draft.js';
import { onPicked, openPicker } from './exercise-picker.js';
import { showExercise } from '../shared/how-to.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { exIndex, isKnownEx } from '../../training/exercises.js';
import { routineById } from '../../training/routines.js';
import { go } from '../../ui/router.js';

/* ---------- editor ---------- */
export function viewMyEdit(id) {
  const existing = id !== 'new' && routineById(id);
  if (!draft || draft._for !== id)
    setDraft(
      existing
        ? JSON.parse(JSON.stringify(existing))
        : { id: uid(), name: '', notes: '', items: [blankItem()] },
    );
  draft._for = id;
  return `<button class="back" data-back="#my">← My Workouts</button>
  <div class="cyc-head"><h2>${existing ? 'Edit Workout' : 'New Workout'}</h2></div>
  <form class="stack mt10" id="rForm" autocomplete="off">
    <label class="f">Name this workout<input id="rName" value="${esc(draft.name)}" placeholder="e.g. Hotel Leg Day" maxlength="60"></label>
    <label class="f">Workout notes (optional)<textarea id="rNotes" class="notes" placeholder="Warm up with the Upper Flow first.">${esc(draft.notes || '')}</textarea></label>
    <div class="stack" id="rItems">${draft.items.map((it, i) => itemCard(it, i, draft.items.length)).join('')}</div>
    <button type="button" class="btn wide" id="rAdd">+ Add exercise</button>
    <div class="row"><button class="btn primary grow">Save workout</button></div>
    ${existing ? `<button type="button" class="btn ghost c-bad" id="rDel">Delete this workout</button>` : ''}
  </form>`;
}

function itemCard(it, i, n) {
  return `<div class="card stack ritem" data-i="${i}">
    <div class="row"><span class="blk-id">${String.fromCharCode(65 + (i % 26))}</span><b class="grow">Exercise ${i + 1}</b>
      <button type="button" class="btn small" data-mv="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
      <button type="button" class="btn small" data-mv="1" ${i === n - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
      <button type="button" class="btn small" data-rm aria-label="Remove exercise">✕</button></div>
    ${exField(it)}
    <div class="grid3"><label class="f">Sets<input type="number" min="1" max="10" inputmode="numeric" data-k="sets" value="${esc(it.sets)}"></label>
      <label class="f">Reps<input data-k="reps" value="${esc(it.reps)}" placeholder="8 or 30 s"></label>
      <label class="f">Rest<input data-k="rest" value="${esc(it.rest)}" placeholder="90 s"></label></div>
    <label class="f">Load or note (optional)<input data-k="load" value="${esc(it.load)}" placeholder="75% of 1RM, RPE 8, 20 lb vest"></label>
  </div>`;
}

// Known exercise: a button with its name (tap to change) and a how-to link. Custom: a name box, plus the button to pick instead.
function exField(it) {
  const custom = it._custom || (it.name && !isKnownEx(it.name)),
    i = it.name ? exIndex(it.name) : null;
  return `<div class="f"><span>Exercise</span>
    <button type="button" class="btn pick-btn ${it.name || custom ? '' : 'unset'}" data-pick-open aria-haspopup="dialog">
      <span class="grow">${custom ? 'Custom exercise' : it.name ? esc(it.name) : 'Choose an exercise'}</span><span aria-hidden="true">▾</span></button>
    ${custom ? `<input data-k="name" value="${esc(it.name)}" placeholder="Name this exercise, e.g. Sled Push" maxlength="60" aria-label="Custom exercise name">` : ''}
    ${!custom && i != null ? `<button type="button" class="ex-link fs13 how" data-ex="${i}">How to do it</button>` : ''}</div>`;
}

export function wireEditor(id) {
  const redraw = () => {
    $('#rItems').innerHTML = draft.items
      .map((it, i) => itemCard(it, i, draft.items.length))
      .join('');
    paint($('#rItems'));
  };
  onPicked(() => {
    if ($('#rItems')) redraw();
  });
  $('#rName').addEventListener('input', e => (draft.name = e.target.value));
  $('#rNotes').addEventListener('input', e => (draft.notes = e.target.value));
  $('#rItems').addEventListener('input', e => {
    const c = e.target.closest('.ritem'),
      k = e.target.dataset.k;
    if (c && k) draft.items[+c.dataset.i][k] = e.target.value;
  });
  $('#rItems').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = +b.closest('.ritem').dataset.i;
    if (b.dataset.pickOpen !== undefined) return openPicker(i);
    if (b.dataset.ex !== undefined) return showExercise(+b.dataset.ex);
    if (b.dataset.mv) {
      const j = i + +b.dataset.mv;
      [draft.items[i], draft.items[j]] = [draft.items[j], draft.items[i]];
      redraw();
    }
    if (b.dataset.rm !== undefined) {
      draft.items.splice(i, 1);
      if (!draft.items.length) draft.items.push(blankItem());
      redraw();
    }
  });
  $('#rAdd').addEventListener('click', () => {
    draft.items.push(blankItem());
    redraw();
    openPicker(draft.items.length - 1);
  });
  $('#rForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      toast('Give the workout a name');
      $('#rName').focus();
      return;
    }
    const items = draft.items
      .map(it => ({
        name: it.name.trim(),
        sets: String(Math.min(10, Math.max(1, parseInt(it.sets) || 3))),
        reps: it.reps,
        rest: it.rest,
        load: it.load,
      }))
      .filter(it => it.name);
    if (!items.length) return toast('Add at least one exercise');
    const r = { id: draft.id, name, notes: (draft.notes || '').trim(), items };
    const i = state.routines.findIndex(x => x.id === r.id);
    if (i >= 0) state.routines[i] = r;
    else state.routines.push(r);
    save();
    setDraft(null);
    toast('Workout saved');
    go('#my');
  });
  const d = $('#rDel');
  if (d)
    d.addEventListener('click', () =>
      confirmTap(d, 'Tap again to delete', () => {
        state.routines = state.routines.filter(x => x.id !== id);
        state.runs = state.runs.filter(x => x.rid !== id);
        save();
        setDraft(null);
        toast('Workout deleted');
        go('#my');
      }),
    );
}
