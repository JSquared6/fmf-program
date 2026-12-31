import { $, $$, cssScale } from '../../lib/dom.js';
import { isDone } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { sessStarted } from '../../training/workout-state.js';
import { atBlk, blockSections, curBlk } from './block-states.js';

/* The next set: marked with an edge, named in the strip and by the rest timer, and kept in sight. It's worked out from the
   checks each time, so a reload points to the same set. */

/** True when the set is not checked. */
const isOpen = row => !row.querySelector('.chk').classList.contains('on');

/** The rows in the order they are done: set by set across the exercises of a superset or circuit, else top to bottom. */
function rowsInOrder(section) {
  const rows = [...section.querySelectorAll('.set, .tres')];
  if (!section.dataset.rr) return rows;
  return rows.sort((one, two) => (+one.dataset.k || 0) - (+two.dataset.k || 0)); // a sort keeps the order of equals
}

/** The set to do next in a block: the first open one after the last check, else any open one, else null. */
export function nextSet(section) {
  const rows = rowsInOrder(section);
  const lastChecked = rows.map(isOpen).lastIndexOf(false);
  return rows.slice(lastChecked + 1).find(isOpen) || rows.find(isOpen) || null;
}

/** "Back Squat, set 3". */
export function setName(row) {
  const box = row.closest('.sets, .tres');
  const hasNumbers = box.querySelectorAll('.set').length > 1;
  return box.dataset.name + (hasNumbers ? `, set ${+row.dataset.k + 1}` : '');
}

/** The rest timer names the set that comes after it, when this block's check started the rest. */
export function restNext(section) {
  const next = nextSet(section);
  if (!next || !state.timer || Rest.by?.end !== state.timer.end) return;
  state.timer.label = setName(next);
  save();
  Rest.draw();
}

/** Marks the next set, and names it in the strip. */
export function drawNow(id, states) {
  const label = $('#sNow');
  if (!label) return;
  const isUnderWay = sessStarted(id) && !isDone(id);
  const section = isUnderWay ? blockSections()[atBlk(id, states)] || curBlk() : null;
  const next = section ? nextSet(section) : null;
  for (const row of $$('#view .now')) if (row !== next) row.classList.remove('now');
  next?.classList.add('now');
  const text = next ? `Now: ${setName(next)}` : '';
  if (label.textContent !== text) label.textContent = text; // a screen reader reads every change aloud
  label.hidden = !text;
}

const BARS = ['.complete-bar', '#restBar', '.tabbar']; // what can cover the bottom of the screen
const GAP_TOP_PX = 8;
const GAP_BOTTOM_PX = 12;
const BARS_SETTLE_MS = 80; // until the rest bar and the big button are in place

/** The part of the screen between the strip and the bars at the bottom. */
function freeArea(strip) {
  const top = strip.getBoundingClientRect().bottom + GAP_TOP_PX;
  const barTops = BARS.map(selector => $(selector))
    .filter(bar => bar && !bar.hidden && bar.offsetHeight)
    .map(bar => bar.getBoundingClientRect().top)
    .filter(barTop => barTop > top);
  return { top, bottom: Math.min(...barTops, window.innerHeight) - GAP_BOTTOM_PX };
}

/** How far to scroll to show the set in the free area, with its exercise's name when `exercise` is given and both fit. */
function distanceTo(row, exercise, { top, bottom }) {
  const set = row.getBoundingClientRect();
  const whole = exercise ? exercise.getBoundingClientRect() : set;
  const target = set.bottom - whole.top <= bottom - top ? whole : set;
  if (target.top < top) return target.top - top;
  return set.bottom > bottom ? Math.min(set.bottom - bottom, target.top - top) : 0;
}

/**
 * Brings the next set between the strip and the bars at the bottom, with its exercise's name when that is another exercise.
 * @param {Element} [from] what was just checked off. Without it a new block was opened: its title stays on top, unless a rest
 *   is running and its bar would cover the set
 */
export function toNext(from) {
  setTimeout(() => {
    const row = $('#view .now');
    const strip = $('.s-strip');
    const isTyping = document.body.classList.contains('typing');
    if (!row || !strip || isTyping || (!from && !state.timer)) return;
    const exercise = row.closest('.ex');
    const isSameExercise = from && exercise?.contains(from);
    const distance = distanceTo(row, isSameExercise ? null : exercise, freeArea(strip));
    if (Math.abs(distance) <= 1) return;
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: distance / cssScale(), behavior: isCalm ? 'auto' : 'smooth' });
  }, BARS_SETTLE_MS);
}
