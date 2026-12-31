import { today } from '../../lib/dates.js';
import { $, $$, cssScale, flash } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { HOUR_MS, SECOND_MS, mmss } from '../../lib/time.js';
import { SESS, isDone } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { isCombineBlk } from '../../training/block-tests.js';
import { isOptional, sessStart, sessStarted } from '../../training/workout-state.js';
import { route } from '../../ui/router.js';
import { blockKey, blockName } from './block-names.js';
import { atBlk, blockSections, blockStates } from './block-states.js';
import { foldFeel } from './feeling.js';
import { drawNow, toNext } from './next-set.js';

/* What shows how far a workout is: the strip at the top, the folded and ticked blocks, and the one big button. All of it is
   redrawn in place, without a full render, so a half-typed set keeps its focus. */

/** Folds, ticks and marks one block. A block the user opened or closed (data-touched) stays how they left it. */
function drawBlock(section, isFinished, isCurrent) {
  section.classList.toggle('done', isFinished);
  section.classList.toggle('cur', isCurrent);
  section.classList.toggle('later', !isFinished && !isCurrent);
  if (!section.dataset.touched) section.classList.toggle('open', isCurrent);
  section.querySelector('.blk-tick')?.setAttribute('aria-pressed', isFinished);
}

/** Redraws the blocks, the strip and the big button after something changed. */
export function refreshBlocks(id) {
  const sections = $('#view') && route.name === 's' ? blockSections() : [];
  if (!sections.length) return;
  foldFeel(id);
  const states = blockStates(id);
  const isWorkoutDone = isDone(id);
  const current = states.indexOf(false);
  /** True for the block the user is at. */
  const isCurrent = index => !isWorkoutDone && index === current;
  sections.forEach((section, i) => drawBlock(section, states[i], isCurrent(i)));

  const count = sections.length;
  const label = $('#sBlk');
  if (label)
    label.textContent = isWorkoutDone
      ? `All ${count} blocks`
      : `Block ${current < 0 ? count : current + 1} of ${count}`;
  $$('#view .sbar-seg i').forEach((segment, i) => {
    segment.classList.toggle('ok', states[i]);
    segment.classList.toggle('cur', isCurrent(i));
  });
  drawBar(id, states);
}

const LONGEST_WORKOUT_SECONDS = (6 * HOUR_MS) / SECOND_MS; // longer than this was another visit

/** Redraws the time since the workout started. */
export function drawElapsed(id) {
  const label = $('#sElapsed');
  if (!label) return;
  const start = sessStart(id);
  if (!start) {
    label.textContent = 'not started';
    return;
  }
  const seconds = Math.max(0, Math.round((Date.now() - start) / SECOND_MS));
  label.textContent =
    seconds > LONGEST_WORKOUT_SECONDS ? 'started earlier' : `${mmss(seconds)} elapsed`;
}

/**
 * What the big button does next. From the current block it goes on to the next open one, then back to any left open, and the
 * last block's tap finishes the workout. An optional block never holds the finish back: opened, it counts.
 * @returns {{ act: 'start'|'combine'|'next'|'finish', label: string, next?: number }} next: the place of the block it opens
 */
export function nextAct(id, states) {
  if (!sessStarted(id)) return { act: 'start', label: 'Start workout' };
  const { blocks } = SESS[id].day;
  const current = atBlk(id, states);
  // saving the score there finishes the workout
  if (blocks[current] && isCombineBlk(blocks[current]))
    return { act: 'combine', label: 'Open the Combine clock' };
  const settled = states.map((isFinished, i) => isFinished || isOptional(blocks[i]));
  let next = settled.indexOf(false, current + 1);
  if (next < 0) next = settled.indexOf(false);
  if (next < 0 || next === current) return { act: 'finish', label: 'Finish workout' };
  const label = `Next block: ${blockKey(blocks[next], next)} · ${blockName(blocks[next])}`;
  return { act: 'next', next, label };
}

/** Redraws the big button and the next set. */
export function drawBar(id, states) {
  const button = $('#mainAct');
  if (!button) return;
  const { act, label } = nextAct(id, states);
  button.textContent = label;
  button.dataset.act = act;
  button.className = `btn wide ${act === 'finish' ? 'ok' : 'primary'}`;
  const early = $('#early');
  if (early) {
    early.hidden = act === 'finish';
    early.textContent = act === 'start' ? 'Already did it? Mark it done' : 'Finish early';
  }
  drawNow(id, states);
}

const GAP_UNDER_STRIP_PX = 8;

/** Puts a block's title right under the strip, or its first set in sight when a rest is running. */
export function toBlk(section) {
  const strip = $('.s-strip');
  if (!section || !strip) return;
  const top = window.scrollY + section.getBoundingClientRect().top / cssScale();
  const covered = strip.offsetHeight + ($('header.top')?.offsetHeight ?? 0);
  window.scrollTo(0, Math.max(0, top - covered - GAP_UNDER_STRIP_PX));
  toNext();
}

/** A short flash on a block that was just finished. */
export function blkHit(section) {
  flash(section.querySelector('.blk-tick'));
  flash($$('#view .sbar-seg i')[+section.dataset.bi]);
}

/** Ticks a block off. */
export function tickBlk(id, section) {
  const log = (state.logs[id] = own(state.logs, id) ? state.logs[id] : {});
  log._date = log._date || today();
  log._bd = log._bd || {};
  log._bd[section.dataset.bk] = true;
  delete section.dataset.touched;
  save();
}

/** Opens one block, and folds the current one when that is another. */
export function openOnly(section) {
  const other = blockSections().find(
    candidate => candidate !== section && candidate.classList.contains('cur'),
  );
  if (other) {
    other.dataset.touched = '1';
    other.classList.remove('open');
  }
  section.dataset.touched = '1';
  section.classList.add('open');
}
