import { today } from '../../lib/dates.js';
import { $, $$, cssScale, flash } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { mmss } from '../../lib/time.js';
import { SESS, isDone } from '../../program/sessions.js';
import { atBlk, blockStates } from './block-states.js';
import { blockKey, blockName } from './block.js';
import { foldFeel } from './feeling.js';
import { drawNow } from './next-set.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { isCombineBlk } from '../../training/block-tests.js';
import { isOptional, sessStart, sessStarted } from '../../training/workout-state.js';
import { route } from '../../ui/router.js';

// Folds and ticks the blocks and redraws the strip, without a full render (so a half-typed set keeps its focus).
export function refreshBlocks(id) {
  const v = $('#view');
  if (!v || route.name !== 's') return;
  const secs = [...v.querySelectorAll('.blocks > .blk')];
  if (!secs.length) return;
  foldFeel(id);
  const st = blockStates(id),
    cur = st.indexOf(false),
    done = isDone(id);
  secs.forEach((sec, i) => {
    const d = st[i],
      c = !done && i === cur;
    sec.classList.toggle('done', d);
    sec.classList.toggle('cur', c);
    sec.classList.toggle('later', !d && !c);
    if (c && !sec.dataset.touched) sec.classList.add('open');
    else if (!sec.dataset.touched) sec.classList.remove('open');
    const t = sec.querySelector('.blk-tick');
    if (t) t.setAttribute('aria-pressed', d);
  });
  const n = st.filter(Boolean).length,
    lbl = $('#sBlk');
  if (lbl)
    lbl.textContent = done
      ? `All ${secs.length} blocks`
      : `Block ${Math.min(secs.length, cur < 0 ? secs.length : cur + 1)} of ${secs.length}`;
  v.querySelectorAll('.sbar-seg i').forEach((x, i) => {
    x.classList.toggle('ok', st[i]);
    x.classList.toggle('cur', !st[i] && i === cur && !done);
  });
  drawBar(id, st);
  return n;
}

export function drawElapsed(id) {
  const el = $('#sElapsed');
  if (!el) return;
  const t0 = sessStart(id);
  if (!t0) {
    el.textContent = 'not started';
    return;
  }
  const sec = Math.max(0, Math.round((Date.now() - t0) / 1000));
  el.textContent = sec > 6 * 3600 ? 'started earlier' : `${mmss(sec)} elapsed`;
}

export function nextAct(id, st) {
  if (!sessStarted(id)) return { act: 'start', label: 'Start workout' };
  const at = SESS[id].day.blocks[atBlk(id, st)];
  if (at && isCombineBlk(at)) return { act: 'combine', label: 'Open the Combine clock' }; // saving the score there finishes the workout
  // on from there, then back to any block left open; the last block's tap finishes the workout
  // An optional block never holds the finish back: open it to do it, and it counts then (v1.27.0)
  const cur = atBlk(id, st),
    todo = st.map((x, i) => x || isOptional(SESS[id].day.blocks[i]));
  let nx = todo.indexOf(false, cur + 1);
  if (nx < 0) {
    nx = todo.indexOf(false);
    if (nx === cur) nx = -1;
  }
  return nx < 0
    ? { act: 'finish', label: 'Finish workout' }
    : {
        act: 'next',
        nx,
        label: `Next block: ${blockKey(SESS[id].day.blocks[nx], nx)} · ${blockName(SESS[id].day.blocks[nx])}`,
      };
}

export function drawBar(id, st) {
  const b = $('#mainAct');
  if (!b) return;
  const a = nextAct(id, st);
  b.textContent = a.label;
  b.dataset.act = a.act;
  b.className = `btn wide ${a.act === 'finish' ? 'ok' : 'primary'}`;
  const e = $('#early');
  if (e) {
    e.hidden = a.act === 'finish';
    e.textContent = a.act === 'start' ? 'Already did it? Mark it done' : 'Finish early';
  }
  drawNow(id, st);
}

// Puts a block's title right under the strip.
export function toBlk(sec) {
  const st = $('.s-strip');
  if (!sec || !st) return;
  const k = cssScale();
  window.scrollTo(
    0,
    Math.max(
      0,
      (window.scrollY || 0) +
        sec.getBoundingClientRect().top / k -
        (st.offsetHeight + ($('header.top') ? $('header.top').offsetHeight : 0)) -
        8,
    ),
  );
}

export function blkHit(sec) {
  flash(sec.querySelector('.blk-tick'));
  flash($$('#view .sbar-seg i')[+sec.dataset.bi]);
}

export function tickBlk(id, sec) {
  const o = (state.logs[id] = own(state.logs, id) ? state.logs[id] : {});
  o._date = o._date || today();
  o._bd = o._bd || {};
  o._bd[sec.dataset.bk] = true;
  delete sec.dataset.touched;
  save();
}

// Opens one block and folds the first unfinished one, when that is another.
export function openOnly(sec) {
  const c = $$('#view .blocks > .blk').find(x => x !== sec && x.classList.contains('cur'));
  if (c) {
    c.dataset.touched = '1';
    c.classList.remove('open');
  }
  sec.dataset.touched = '1';
  sec.classList.add('open');
}
