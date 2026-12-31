import { Haptic } from '../../device/sound.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { save } from '../../storage/save.js';
import { DASH_FOCUS, DASH_FOCUS_MAX, DASH_IDS } from '../../store/defaults.js';
import { state } from '../../store/state.js';
import { METRIC } from '../../training/progress-data.js';
import { render } from '../../ui/router.js';
/* #progress/edit: which numbers are large on Progress, and the order of all of them. */

/** One number of the dashboard, with its star and its buttons to move it. */
function metricRow(metric, index, { focus, order }) {
  const label = esc(METRIC[metric].label);
  const isStarred = focus.includes(metric);
  const isLast = index === order.length - 1;
  return `<div class="li ed-row" data-id="${metric}">
      <button class="star" data-star="${metric}" aria-pressed="${isStarred}" aria-label="Focus on ${label}">${isStarred ? '★' : '☆'}</button>
      <b class="grow">${label}</b>
      <button class="mv" data-mv="-1" aria-label="Move ${label} up" ${index === 0 ? 'disabled' : ''}>▲</button><button class="mv" data-mv="1" aria-label="Move ${label} down" ${isLast ? 'disabled' : ''}>▼</button>
      <span class="grip" aria-hidden="true">≡</span></div>`;
}

/** #progress/edit: which tiles and lifts show at the top of Progress. */
export function viewDashEdit() {
  const { dash } = state.settings;
  const rows = dash.order.map((metric, index) => metricRow(metric, index, dash));
  return `<div class="sec-h page-h mt4"><h2>Edit Progress</h2><a class="btn small primary" href="#progress" id="dashDone">Done</a></div>
    <p class="muted m0">Star up to ${DASH_FOCUS_MAX} to show them large at the top. Drag ≡ or use the arrows to reorder.</p>
    <div class="list edit-list mt12" id="dashList">${rows.join('')}</div>
    <p class="center mt12"><button class="linkbtn" id="dashReset">Reset to default</button></p>`;
}

/** Saves a new list of starred numbers or a new order. The starred ones always follow the order of the list. */
function saveDashboard({ focus = state.settings.dash.focus, order = state.settings.dash.order }) {
  const { dash } = state.settings;
  dash.order = order;
  dash.focus = [...focus].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  save();
  render();
}

/** Puts a number at the top of the dashboard, or takes it down again. */
function toggleStar(metric) {
  const { focus } = state.settings.dash;
  const isStarred = focus.includes(metric);
  if (!isStarred && focus.length >= DASH_FOCUS_MAX) {
    toast(`Up to ${DASH_FOCUS_MAX}. Unstar one first.`);
    return;
  }
  Haptic.tap();
  saveDashboard({
    focus: isStarred ? focus.filter(other => other !== metric) : [...focus, metric],
  });
}

/** Moves a number one place. @param {number} step -1 up, 1 down */
function moveMetric(metric, step) {
  const order = [...state.settings.dash.order];
  const from = order.indexOf(metric);
  const to = from + step;
  if (to < 0 || to >= order.length) return;
  [order[from], order[to]] = [order[to], order[from]];
  saveDashboard({ order });
  $(`.ed-row[data-id="${metric}"] [data-mv="${step}"]`)?.focus(); // so it can be tapped again from a keyboard
}

/** Lets a row be dragged by its ≡ handle. Only on this screen, so tiles never move while scrolling Progress. */
function wireDragging(list) {
  let drag = null;
  /** True while this finger is the one that drags a row. */
  const isDragging = event => drag?.pointerId === event.pointerId;

  list.addEventListener('pointerdown', event => {
    const grip = event.target.closest('.grip');
    if (!grip) return;
    event.preventDefault();
    drag = { row: grip.closest('.ed-row'), pointerId: event.pointerId };
    drag.row.classList.add('dragging');
    try {
      grip.setPointerCapture(event.pointerId);
    } catch {
      // the finger is up already
    }
  });
  list.addEventListener('pointermove', event => {
    if (!isDragging(event)) return;
    /** True when the finger is above the middle of this row. The dragged row goes before the first one where it is. */
    const isBelow = row => {
      const { top, height } = row.getBoundingClientRect();
      return event.clientY < top + height / 2;
    };
    const next = $$('.ed-row', list).find(row => row !== drag.row && isBelow(row));
    list.insertBefore(drag.row, next ?? null);
  });
  /** Ends the drag and saves the new order. */
  const drop = event => {
    if (!isDragging(event)) return;
    drag.row.classList.remove('dragging');
    drag = null;
    saveDashboard({ order: $$('.ed-row', list).map(row => row.dataset.id) });
  };
  list.addEventListener('pointerup', drop);
  list.addEventListener('pointercancel', drop);
}

/** Makes #progress/edit work. */
export function wireDashEdit() {
  const list = $('#dashList');
  list.addEventListener('click', event => {
    const star = event.target.closest('[data-star]');
    const arrowButton = event.target.closest('[data-mv]');
    if (star) toggleStar(star.dataset.star);
    else if (arrowButton)
      moveMetric(arrowButton.closest('.ed-row').dataset.id, +arrowButton.dataset.mv);
  });
  $('#dashReset').addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to reset', () => {
      state.settings.dash = { focus: [...DASH_FOCUS], order: [...DASH_IDS] };
      save();
      render();
      toast('Progress reset to the default order');
    }),
  );
  wireDragging(list);
}
