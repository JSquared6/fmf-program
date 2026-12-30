import { $, $$, esc } from '../../lib/dom.js';
import { draft } from './draft.js';
import { pickCatalog } from '../../training/exercises.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

let pickFor = null,
  pickDone = null; // which exercise card the open picker fills, and how to redraw it

export function onPicked(redraw) {
  pickDone = redraw;
}

export function openPicker(i) {
  pickFor = i;
  const cat = pickCatalog();
  const row = (it, g, sub) => {
    const e = it.i != null ? TY.exercises[it.i] : null;
    const note = it.free
      ? g === 'Run'
        ? 'Run session'
        : 'Cardio'
      : e && e.eq && e.eq.length
        ? e.eq.join(', ')
        : sub || g;
    return `<button type="button" class="li pk" data-pick="${esc(it.label)}" data-k="${esc((it.label + ' ' + g + ' ' + sub + ' ' + note).toLowerCase())}"><div class="t"><b>${esc(it.label)}</b><span>${esc(note)}</span></div></button>`;
  };
  let html = '',
    lastG = '';
  cat.forEach(c => {
    if (c.g !== lastG) {
      if (lastG) html += '</div>';
      html += `<div class="pk-g" data-g="${esc(c.g)}"><h3 class="pk-h">${esc(c.g)}</h3>`;
      lastG = c.g;
    }
    html += `<div class="pk-s">${c.sub ? `<h4 class="pk-sh">${esc(c.sub)}</h4>` : ''}${c.items.map(it => row(it, c.g, c.sub)).join('')}</div>`;
  });
  sheet(`<div class="sheet-h"><h2>Add an Exercise</h2><button class="btn small" data-close>Close</button></div>
    <div class="pk-top"><input type="search" class="search pk-q" id="pkQ" placeholder="Search exercises" autocomplete="off" aria-label="Search exercises">
      <div class="chips pk-jump" role="group" aria-label="Jump to">${[...new Set(cat.map(c => c.g))].map(g => `<button type="button" class="chip" data-jump="${esc(g)}">${esc(g === 'Swim, Row & Bike' ? 'Swim' : g)}</button>`).join('')}</div></div>
    <div class="pick-list" id="pkList">
      <button type="button" class="li pk pk-custom" data-pick-custom><div class="t"><b id="pkCustomT">✎ Custom exercise</b><span>Your own movement</span></div></button>
      ${html}</div></div>
    <p class="empty" id="pkNone" hidden>No match in the book. Tap Custom exercise above to add it by name.</p>`);
}

function filterPicker(q) {
  q = q.toLowerCase().trim();
  let n = 0;
  $$('#pkList .pk[data-pick]').forEach(b => {
    const ok = !q || q.split(/\s+/).every(w => b.dataset.k.includes(w));
    b.hidden = !ok;
    if (ok) n++;
  });
  $$('#pkList .pk-s').forEach(s => {
    s.hidden = !s.querySelector('.pk:not([hidden])');
  });
  $$('#pkList .pk-g').forEach(g => {
    g.hidden = !g.querySelector('.pk-s:not([hidden])');
  });
  $('#pkCustomT').textContent = q ? `✎ Custom: “${$('#pkQ').value.trim()}”` : '✎ Custom exercise';
  $('#pkNone').hidden = n > 0;
}

function pickChosen(label, custom) {
  const it = draft && draft.items[pickFor];
  closeSheet();
  if (!it || !pickDone) return;
  if (custom) {
    it._custom = true;
    it.name = label;
  } else {
    delete it._custom;
    it.name = label;
    const c = pickCatalog().find(x => x.items.some(y => y.label === label)),
      fresh = it.sets === '3' && it.reps === '8' && it.rest === '90 s';
    if (fresh && c && (c.g === 'Mobility' || c.items.find(y => y.label === label).free)) {
      it.sets = '1';
      it.reps = c.g === 'Mobility' ? (/Flow|Routine/.test(label) ? '1 round' : '30 s') : '20 min';
      it.rest = '';
    }
  }
  const at = pickFor;
  pickDone();
  const card = $(`#rItems .ritem[data-i="${at}"]`);
  const f =
    card &&
    (custom ? card.querySelector('input[data-k=name]') : card.querySelector('[data-pick-open]'));
  f && f.focus();
}

$('#sheet').addEventListener('click', e => {
  if (pickFor == null || !$('#pkList')) return;
  const j = e.target.closest('[data-jump]');
  if (j) {
    const g = [...$$('#pkList .pk-g')].find(x => x.dataset.g === j.dataset.jump);
    // Scroll the group's heading to just under the search bar. Measure twice: the bar only sticks once the pane has scrolled.
    const body = $('#sheetBody'),
      h = g && !g.hidden && g.querySelector('.pk-h');
    if (h)
      for (let k = 0; k < 2; k++)
        body.scrollTop +=
          h.getBoundingClientRect().top - $('.pk-top').getBoundingClientRect().bottom - 8;
    return;
  }
  const b = e.target.closest('[data-pick],[data-pick-custom]');
  if (!b) return;
  if (b.dataset.pick !== undefined) pickChosen(b.dataset.pick, false);
  else pickChosen($('#pkQ').value.trim().slice(0, 60), true);
});

$('#sheet').addEventListener('input', e => {
  if (e.target.id === 'pkQ') filterPicker(e.target.value);
});

$('#sheet').addEventListener('close', () => {
  pickFor = null;
});
