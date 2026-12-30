import { Haptic, Sfx } from '../../device/sound.js';
import { Awake } from '../../device/wake-lock.js';
import { fmtDate, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { inline } from '../../lib/inline-text.js';
import { own } from '../../lib/objects.js';
import { SESS, dayVersions, isDone, seqOf, trackOf } from '../../program/sessions.js';
import { atBlk, blockStates, curBlk } from './block-states.js';
import { blockHTML } from './block.js';
import { askWeight, checkSet, holdTimer, storeSet } from './check-set.js';
import { feelHTML, tapFeel } from './feeling.js';
import { celebrate } from './finish-summary.js';
import { nextSet, restNext, setName, toNext } from './next-set.js';
import {
  blkHit,
  drawBar,
  drawElapsed,
  nextAct,
  openOnly,
  refreshBlocks,
  tickBlk,
  toBlk,
} from './progress-strip.js';
import { redrawBlocks } from './redraw.js';
import { askSave, numSheet } from './save-numbers.js';
import { sessCtx, sessHint } from './session-context.js';
import { sessionMenu } from './session-menu.js';
import { testRead, testSave } from './test-boxes.js';
import { askTyped } from './typed-sets.js';
import { showExercise, showFlow, showQuickFlow } from '../shared/how-to.js';
import { linkNames } from '../shared/links.js';
import { Record } from '../shared/record-banner.js';
import { flush, save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { isCombineBlk } from '../../training/block-tests.js';
import { burnLine, workoutBurn } from '../../training/calories.js';
import { plainMax, plainRpe } from '../../training/effort.js';
import { dayFor } from '../../training/readiness.js';
import {
  clearProgress,
  isOptional,
  sessMark,
  sessStart,
  sessStarted,
  sessUi,
} from '../../training/workout-state.js';
import { keepInView } from '../../ui/number-entry.js';
import { go, render } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';
import { underTopBar } from '../../ui/top-bar.js';

export function viewSession(id) {
  const s = SESS[id];
  const t = trackOf(s.track),
    d = s.day;
  const ctx = sessCtx(s);
  const seq = seqOf(id),
    pos = seq.indexOf(id);
  let body = dayFor(id)
    .blocks.map((b, i) => blockHTML(id, b, ctx, i))
    .join('');
  const done = isDone(id);
  const sw = esc(JSON.stringify({ cfg: { mode: 'up', label: 'Stopwatch' }, label: 'Stopwatch' }));
  let h = `<div class="s-strip"><div class="row"><button class="back m0" data-back aria-label="Back to Train">‹</button><b class="s-name">${esc(d.day)} · ${esc(d.session)}</b><span class="spacer"></span>
      <button class="icon-btn" data-timer='${sw}' aria-label="Stopwatch">⏱</button><button class="icon-btn" id="sMenu" aria-label="Session options">⋯</button></div>
    <div class="s-sub"><span id="sBlk">Block 1 of ${d.blocks.length}</span> · <span id="sElapsed"></span></div><div class="s-now" id="sNow" role="status" hidden></div>
    <div class="sbar-seg" aria-hidden="true">${d.blocks.map(() => '<i></i>').join('')}</div></div>
    <header class="s-head"><div class="eyebrow">${esc(t.name)}${s.week.label === t.name ? '' : ' · ' + esc(s.week.label)} · Session ${s.n} of ${t.ids.length}</div>
    ${d.objective ? `<p class="obj"><b>Objective:</b> ${linkNames(inline(plainMax(plainRpe(d.objective))))}</p>` : ''}
    ${/^Phantoms Combine/.test(d.session) ? '<a class="btn wide cb-open" href="#combine">Open the Combine clock and scorer</a>' : ''}
    ${done && burnLine(workoutBurn(id, state.done[id])) ? `<p class="burn-line">${esc(burnLine(workoutBurn(id, state.done[id])))}</p>` : ''}
    ${done ? `<div class="row wrap6"><span class="pill">✓ Completed ${fmtDate(state.done[id])}</span><span class="saved-msg">Saved on this phone</span></div>` : ''}</header>`;
  if (s.was && dayVersions(s.was).includes(d))
    h +=
      '<p class="hint">You logged this before the program changed, so it shows the workout you did.</p>';
  h += `<div id="sHint">${sessHint(ctx)}</div>`;
  h += feelHTML(id) + `<div class="blocks">${body}</div>`;
  h += `<section class="blk mt10"><h3>Cool-Down (2 min)</h3><p class="m0">Easy breathing and a short stretch, until your heart rate comes down.</p><label class="f">Notes<textarea class="notes" id="sNotes" placeholder="How did it go?">${esc(state.notes[id] || '')}</textarea></label></section>${done ? '' : '<div class="early"><button class="linkbtn" id="early">Finish early</button></div>'}`;
  h += `<div class="complete-bar">${
    done
      ? `<div class="row"><button class="btn wide" id="undo">Reset this session</button>${seq[pos + 1] ? `<a class="btn primary" href="#s/${seq[pos + 1]}">Next →</a>` : ''}</div>`
      : `<button class="btn primary wide" id="mainAct" data-act="start">Start workout</button>`
  }</div>`;
  return h;
}

export const wireSession = id => {
  const v = $('#view');
  // After a check mark: a finished block folds and the next one comes to the top, otherwise the next set is pointed out.
  const setDone = (sec, b, left = true) => {
    const was = curBlk(),
      i = +sec.dataset.bi,
      st = blockStates(id);
    if (left && st[i]) delete sec.dataset.touched; // its last set: it folds, also when the big button opened it
    refreshBlocks(id);
    if (!isDone(id)) {
      sessMark(id, st[i] ? '' : sec.dataset.bk);
      drawBar(id, st);
    }
    if (left && st[i]) blkHit(sec);
    if (was === sec && curBlk() && curBlk() !== sec) toBlk(curBlk());
    else if (!isDone(id) && !st[i] && b.classList.contains('on')) {
      toNext(b);
      restNext(sec);
    }
  };
  if (state.settings.keepAwake) Awake.on('page');
  refreshBlocks(id);
  drawElapsed(id);
  // the strip sits right under the top bar, whatever its height (notch, text size)
  underTopBar($('.s-strip'));
  sTick = setInterval(() => drawElapsed(id), 1000);
  v.addEventListener('click', e => {
    const b = e.target.closest('button, .ex-link');
    if (e.target.closest('.cb-open') && !isDone(id)) {
      const c = v.querySelectorAll('.blocks > .blk')[SESS[id].day.blocks.findIndex(isCombineBlk)];
      if (c) sessMark(id, c.dataset.bk);
      return;
    }
    if (!b) {
      const h = e.target.closest('[data-open]');
      if (h) {
        const sec = h.closest('.blk');
        sec.dataset.touched = '1';
        const o = sec.classList.toggle('open');
        if (sessStarted(id) && !isDone(id)) {
          sessMark(id, o ? sec.dataset.bk : '');
          drawBar(id, blockStates(id));
        }
      }
      return;
    }
    if (b.dataset.back !== undefined) {
      setTrainTrack(SESS[id].track);
      go(b.dataset.back || '#train');
    } else if (b.dataset.bd !== undefined) {
      const o = (state.logs[id] = state.logs[id] || {});
      o._date = o._date || today();
      o._bd = o._bd || {};
      if (o._bd[b.dataset.bd]) delete o._bd[b.dataset.bd];
      else o._bd[b.dataset.bd] = true;
      if (!Object.keys(o._bd).length) delete o._bd;
      save();
      const sec = b.closest('.blk');
      delete sec.dataset.touched;
      const u = sessUi(id);
      if (u && u.bk === sec.dataset.bk) sessMark(id);
      refreshBlocks(id);
      if (own(o, '_bd') && o._bd[b.dataset.bd]) blkHit(sec);
      Haptic.tap();
    } else if (b.dataset.feel !== undefined) tapFeel(id, b.dataset.feel);
    else if (b.dataset.ex !== undefined) showExercise(+b.dataset.ex);
    else if (b.dataset.flow !== undefined) showFlow(+b.dataset.flow);
    else if (b.dataset.qflow !== undefined) showQuickFlow(b.dataset.qflow);
    else if (b.dataset.hold !== undefined) holdTimer(b);
    else if (b.dataset.tok) {
      const sec = b.closest('.blk'),
        box = b.closest('.tres');
      Sfx.click();
      Haptic.tap();
      if (testRead(box) === null) {
        toast('Type your result first');
        return box.querySelector('input').focus();
      }
      if (!testSave(id, box)) return;
      setDone(sec, b);
      redrawBlocks(id, sec);
    } else if (b.dataset.f === 'ok') {
      const sec = b.closest('.blk'),
        box = b.closest('.sets'),
        r = box.dataset.test && box.querySelector('[data-f=r]');
      if (r && !r.value && !b.classList.contains('on')) {
        toast('Type how many you did first');
        return r.focus();
      }
      if (askWeight(b)) return;
      const left = !blockStates(id)[+sec.dataset.bi];
      checkSet(b);
      setDone(sec, b, left);
      if (box.dataset.test) redrawBlocks(id, sec);
    } else if (b.dataset.num) numSheet(b.dataset.num, id);
    else if (b.dataset.askok) askSave(b.closest('.ask'), id);
    else if (b.dataset.askg) {
      state.settings.bracket = state.profile.gender = b.dataset.askg;
      save();
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    } else if (b.dataset.reask) {
      const w = b.closest('.ask-set'),
        f = w.nextElementSibling;
      w.hidden = true;
      f.hidden = false;
      f.querySelector('input').focus();
    } else if (b.id === 'mainAct') mainAct(id);
    else if (b.id === 'early') askTyped(id, v, () => finishEarly(id));
    else if (b.id === 'sMenu') sessionMenu(id);
    else if (b.id === 'undo')
      confirmTap(b, 'Tap again to reset', () => {
        delete state.done[id];
        clearProgress(id);
        save();
        render();
        toast('Session reset');
      });
  });
  // back in a workout under way: the block they were in is open, under the strip
  if (sessStarted(id) && !isDone(id)) {
    const u = sessUi(id),
      sec = (u && u.bk && v.querySelector(`.blk[data-bk="${u.bk}"]:not(.done)`)) || curBlk();
    if (sec) {
      if (sec !== curBlk()) openOnly(sec);
      if (sec.previousElementSibling)
        setTimeout(() => {
          if (sec.isConnected && !document.body.classList.contains('typing')) toBlk(sec);
        }, 0);
    }
  }
  v.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.closest('.ask')) {
      e.preventDefault();
      askSave(e.target.closest('.ask'), id);
    }
  });
  v.addEventListener('change', e => {
    if (e.target.closest('.set')) storeSet(e.target.closest('.set'));
    const b = e.target.closest('.sets[data-test]');
    if (b) redrawBlocks(id, b.closest('.blk'));
  });
  v.addEventListener('focusin', keepInView);
  v.addEventListener('focusout', e => {
    const b = e.target.closest('.tres');
    if (!b || b.contains(e.relatedTarget)) return;
    testSave(id, b);
    if (!isDone(id)) drawBar(id, blockStates(id));
  });
  v.addEventListener('input', e => {
    if (e.target.closest('.set')) storeSet(e.target.closest('.set'), true);
    if (e.target.id === 'sNotes') {
      state.notes[id] = e.target.value;
      save();
    }
  });
};

// The session strip's elapsed clock (cleared by render()), and the PRs set in this visit, for the finish summary.
let sTick = null;

export function stopElapsedClock() {
  clearInterval(sTick);
  sTick = null;
}

export function finishSession(id) {
  if (isDone(id)) return;
  state.done[id] = today();
  Rest.stop(true);
  Record.hide();
  Sfx.triad();
  Haptic.win();
  const saved = flush();
  render();
  window.scrollTo(0, 0);
  celebrate(id);
  saved.then(ok => {
    if (ok === false)
      $$('.saved-msg').forEach(x => {
        x.textContent =
          "This phone couldn't save it. Keep the app open and export a backup in Settings.";
      });
  });
}

function finishEarly(id) {
  const n = blockStates(id).filter((x, i) => !x && !isOptional(SESS[id].day.blocks[i])).length;
  const none = nothingLogged(id);
  if (!n && !none) return finishSession(id);
  const v = $('#view'),
    did = !v.querySelector('.blocks .chk'),
    what = v.querySelector('.blocks .set') ? 'checked off a set' : 'saved a result'; // did: nothing in it to check off
  const left = n === 1 ? "1 block isn't done yet" : `${n} blocks aren't done yet`;
  sheet(`<div class="sheet-h"><h2>Finish now?</h2></div><p class="m0">${did ? 'Did you do this workout?' : none ? `You haven't ${what}${n ? `, and ${left}` : ''}. Finish only if you did this workout.` : `${left}. What you logged is kept either way.`}</p>
    <div class="stack mt10"><button class="btn primary wide" data-close>Keep going</button><button class="btn wide" id="finishNow">${did ? 'Yes, finish workout' : 'Finish workout'}</button></div>`);
  $('#finishNow').addEventListener('click', () => {
    closeSheet();
    finishSession(id);
  });
}

// Nothing checked off, in a workout that has sets to check, or that was only started a moment ago (v1.19.0).
function nothingLogged(id) {
  const o = own(state.logs, id) ? state.logs[id] : {},
    t0 = sessStart(id);
  if (
    Object.keys(o).some(
      k => !k.startsWith('_') && Array.isArray(o[k]) && o[k].some(x => x && x.ok),
    ) ||
    state.tests.some(t => t.sid === id)
  )
    return false;
  return $$('#view .blocks .chk').length > 0 || (t0 > 0 && Date.now() - t0 < 60e3);
}

let mainAt = 0;

function mainAct(id) {
  if (Date.now() - mainAt < 700) return; // a double tap is one tap: the button already names the next step
  mainAt = Date.now();
  const st = blockStates(id),
    a = nextAct(id, st),
    sec = $$('#view .blocks > .blk')[atBlk(id, st)];
  Haptic.tap();
  if (a.act === 'combine') return go('#combine');
  // leaving a block asks about the sets in it, finishing asks about the whole workout
  const step = () => mainStep(id, st, a, sec),
    root = a.act === 'finish' ? $('#view') : a.act === 'next' ? sec : null;
  return root ? askTyped(id, root, step) : step();
}

function mainStep(id, st, a, sec) {
  const secs = $$('#view .blocks > .blk');
  if (a.act === 'finish') {
    if (nothingLogged(id)) return finishEarly(id);
    if (sec) tickBlk(id, sec);
    return finishSession(id);
  }
  if (a.act === 'next' && sec) {
    tickBlk(id, sec);
    if (sec.querySelector('.tres')) redrawBlocks(id, sec);
  } // a result fills in numbers further down
  if (a.act === 'next' && sec) blkHit(sec);
  const to = a.act === 'next' ? secs[a.nx] : secs[st.indexOf(false)];
  if (state.timer && to) {
    const n = nextSet(to);
    state.timer.label = n ? setName(n) : 'Rest';
    save();
    Rest.draw();
  } // a rest still running names the set in the new block
  sessMark(id, to ? to.dataset.bk : '');
  Sfx.click();
  secs.forEach(x => delete x.dataset.touched);
  if (to) openOnly(to);
  refreshBlocks(id);
  drawElapsed(id);
  toBlk(to || curBlk());
}
