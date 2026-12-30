import { $, $$, cssScale } from '../../lib/dom.js';
import { isDone } from '../../program/sessions.js';
import { atBlk, curBlk } from './block-states.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { sessStarted } from '../../training/workout-state.js';

/* ---------- the next set (v1.20.0) ----------
   In a superset or a circuit the next set is the other exercise. Worked out from the checks, so a reload points to the same set. */
export function nextSet(sec) {
  let rows = [...sec.querySelectorAll('.set, .tres')];
  const on = r => r.querySelector('.chk').classList.contains('on');
  if (sec.dataset.rr)
    rows = rows
      .map((r, i) => [r, i])
      .sort((a, b) => (+a[0].dataset.k || 0) - (+b[0].dataset.k || 0) || a[1] - b[1])
      .map(x => x[0]);
  const last = rows.map(on).lastIndexOf(true);
  return rows.slice(last + 1).find(r => !on(r)) || rows.find(r => !on(r)) || null;
}

// The rest timer names the set that comes after it.
export function restNext(sec) {
  const n = nextSet(sec);
  if (n && state.timer && Rest.by && Rest.by.end === state.timer.end) {
    state.timer.label = setName(n);
    save();
    Rest.draw();
  }
}

export function setName(row) {
  const box = row.closest('.sets, .tres');
  return (
    box.dataset.name +
    (box.querySelectorAll('.set').length > 1 ? `, set ${+row.dataset.k + 1}` : '')
  );
}

export function drawNow(id, st) {
  const el = $('#sNow');
  if (!el) return null;
  const secs = $$('#view .blocks > .blk'),
    sec = sessStarted(id) && !isDone(id) ? secs[atBlk(id, st)] || curBlk() : null,
    row = sec ? nextSet(sec) : null;
  $$('#view .now').forEach(x => {
    if (x !== row) x.classList.remove('now');
  });
  if (row) row.classList.add('now');
  const txt = row ? `Now: ${setName(row)}` : '';
  if (el.textContent !== txt) el.textContent = txt;
  el.hidden = !txt;
  return row;
}

// Brings the next set between the strip and the bars at the bottom, with its exercise name when it is another exercise.
export function toNext(from) {
  setTimeout(() => {
    const row = $('#view .now'),
      st = $('.s-strip');
    if (!row || !st || document.body.classList.contains('typing')) return;
    const ex = row.closest('.ex'),
      top = st.getBoundingClientRect().bottom + 8,
      k = cssScale();
    const low =
      Math.min(
        ...['.complete-bar', '#restBar', '.tabbar']
          .map(s => $(s))
          .filter(x => x && !x.hidden && x.offsetHeight && x.getBoundingClientRect().top > top)
          .map(x => x.getBoundingClientRect().top),
        window.innerHeight,
      ) - 12;
    const r = row.getBoundingClientRect(),
      e = ex && ex !== from.closest('.ex') ? ex.getBoundingClientRect() : r,
      a = r.bottom - e.top <= low - top ? e : r;
    const d =
      a.top < top ? a.top - top : r.bottom > low ? Math.min(r.bottom - low, a.top - top) : 0;
    if (Math.abs(d) > 1)
      window.scrollBy({
        top: d / k,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  }, 80);
}
