import { Haptic } from '../../device/sound.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { save } from '../../storage/save.js';
import { DASH_FOCUS, DASH_FOCUS_MAX, DASH_IDS } from '../../store/defaults.js';
import { state } from '../../store/state.js';
import { METRIC } from '../../training/progress-data.js';
import { render } from '../../ui/router.js';

export function viewDashEdit() {
  const d = state.settings.dash;
  return `<div class="sec-h page-h mt4"><h2>Edit Progress</h2><a class="btn small primary" href="#progress" id="dashDone">Done</a></div>
    <p class="muted m0">Star up to ${DASH_FOCUS_MAX} to show them large at the top. Drag ≡ or use the arrows to reorder.</p>
    <div class="list edit-list mt12" id="dashList">${d.order
      .map(
        (id, i) => `<div class="li ed-row" data-id="${id}">
      <button class="star" data-star="${id}" aria-pressed="${d.focus.includes(id)}" aria-label="Focus on ${esc(METRIC[id].label)}">${d.focus.includes(id) ? '★' : '☆'}</button>
      <b class="grow">${esc(METRIC[id].label)}</b>
      <button class="mv" data-mv="-1" aria-label="Move ${esc(METRIC[id].label)} up" ${i === 0 ? 'disabled' : ''}>▲</button><button class="mv" data-mv="1" aria-label="Move ${esc(METRIC[id].label)} down" ${i === d.order.length - 1 ? 'disabled' : ''}>▼</button>
      <span class="grip" aria-hidden="true">≡</span></div>`,
      )
      .join('')}</div>
    <p class="center mt12"><button class="linkbtn" id="dashReset">Reset to default</button></p>`;
}

export function wireDashEdit() {
  const list = $('#dashList'),
    d = state.settings.dash;
  const commit = () => {
    d.order = $$('.ed-row', list).map(x => x.dataset.id);
    d.focus.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b));
    save();
    render();
  };
  list.addEventListener('click', e => {
    const st = e.target.closest('[data-star]');
    if (st) {
      const id = st.dataset.star,
        on = d.focus.includes(id);
      if (!on && d.focus.length >= DASH_FOCUS_MAX)
        return toast(`Up to ${DASH_FOCUS_MAX}. Unstar one first.`);
      d.focus = on ? d.focus.filter(x => x !== id) : [...d.focus, id];
      // focus tiles show in the same order as the list
      d.focus.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b));
      save();
      Haptic.tap();
      render();
      return;
    }
    const mv = e.target.closest('[data-mv]');
    if (mv) {
      const row = mv.closest('.ed-row'),
        i = d.order.indexOf(row.dataset.id),
        j = i + +mv.dataset.mv;
      if (j < 0 || j >= d.order.length) return;
      [d.order[i], d.order[j]] = [d.order[j], d.order[i]];
      d.focus.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b));
      save();
      render();
      $(`.ed-row[data-id="${row.dataset.id}"] [data-mv="${mv.dataset.mv}"]`)?.focus();
    }
  });
  $('#dashReset').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to reset', () => {
      state.settings.dash = { focus: [...DASH_FOCUS], order: [...DASH_IDS] };
      save();
      render();
      toast('Progress reset to the default order');
    }),
  );
  // Drag a row by its ≡ handle. Only here, in edit mode, so tiles never move while scrolling Progress.
  let drag = null;
  list.addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip');
    if (!g) return;
    e.preventDefault();
    const row = g.closest('.ed-row');
    drag = { row, id: e.pointerId };
    row.classList.add('dragging');
    try {
      g.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  list.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const rows = $$('.ed-row', list).filter(x => x !== drag.row);
    const after = rows.find(x => {
      const b = x.getBoundingClientRect();
      return e.clientY < b.top + b.height / 2;
    });
    if (after) list.insertBefore(drag.row, after);
    else list.appendChild(drag.row);
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.row.classList.remove('dragging');
    drag = null;
    commit();
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);
}
