import { $, cssScale } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { own } from '../../lib/objects.js';
import { TOURS, TOUR_OF } from './tour-steps.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { route } from '../../ui/router.js';

let tour = null; // { key, steps, i, at, back }

const tourShown = el =>
  !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

const tourFind = sel => [...document.querySelectorAll(sel)].find(tourShown);

// Called after every render. Waits for the screen to settle, the launch animation to finish and any sheet to close.
export function maybeTour() {
  if (tour && location.hash !== tour.at) endTour(false); // left the screen mid-tour
  // only on the screen each tour was written for (More's tips belong to the More list, not its sub-pages)
  if (['more', 'progress', 'tests', 'train'].includes(route.name) && route.args[0]) return;
  const key = own(TOUR_OF, route.name) && TOUR_OF[route.name];
  if (
    !key ||
    tour ||
    !state.settings.tips ||
    !state.settings.welcomed ||
    state.settings.tipsSeen[key]
  )
    return;
  try {
    if (localStorage.getItem('fmf-notip')) return;
  } catch (e) {} // automated tests only
  const at = location.hash;
  let tries = 0;
  const wait = () => {
    if (tour || location.hash !== at || !state.settings.tips || state.settings.tipsSeen[key])
      return;
    if (
      $('#splash') ||
      $('#sheet').open ||
      (document.activeElement && document.activeElement.matches('input, textarea, select'))
    ) {
      if (++tries < 100) setTimeout(wait, 600);
      return;
    }
    startTour(key);
  };
  setTimeout(wait, 450);
}

// key names a tips tour (TOURS). What's new tours (js/whatsnew.js) pass their own steps and what to do when they end.
// Returns false when nothing in the list is on screen.
export function startTour(key, list, onDone) {
  const steps = (list || TOURS[key] || []).filter(
    s => s && typeof s.sel === 'string' && tourFind(s.sel),
  );
  if (!steps.length) return false; // nothing to point at right now: try again next time, don't count it as seen
  const box = document.createElement('div');
  box.id = 'coach';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'coachT');
  box.innerHTML = `<div class="coach-ring" aria-hidden="true"></div>
    <div class="coach-pop"><div class="coach-n" id="coachN"></div><h2 id="coachT"></h2><p id="coachD"></p>
      <div class="coach-btns"><button class="linkbtn coach-off" id="coachOff">Turn off tips</button><span class="spacer"></span>
        <button class="btn small" id="coachSkip">Skip</button><button class="btn primary" id="coachNext">Next</button></div></div>`;
  document.body.appendChild(box);
  tour = {
    key,
    steps,
    i: 0,
    y: window.scrollY || 0,
    at: location.hash,
    back: document.activeElement,
    onDone: typeof onDone === 'function' ? onDone : null,
  };
  $('#coachNext').addEventListener('click', () =>
    tour.i + 1 < tour.steps.length ? tourStep(tour.i + 1) : endTour(true),
  );
  $('#coachSkip').addEventListener('click', () => endTour(true));
  $('#coachOff').addEventListener('click', () => {
    state.settings.tips = false;
    endTour(true);
    toast('Tips off. Turn them back on in Settings.');
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      endTour(true);
    }
    if (e.key === 'Tab') {
      // keep keyboard focus inside the tip
      const f = [...box.querySelectorAll('button')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });
  tourStep(0);
  return true;
}

function tourStep(i) {
  tour.i = i;
  const s = tour.steps[i],
    el = tourFind(s.sel);
  if (!el) return i + 1 < tour.steps.length ? tourStep(i + 1) : endTour(true);
  $('#coachN').textContent = `Tip ${i + 1} of ${tour.steps.length}`;
  $('#coachT').textContent = typeof s.t === 'function' ? s.t() : s.t;
  $('#coachD').innerHTML = typeof s.d === 'function' ? s.d() : s.d; // fixed text from TOURS above, never user data (numbers come from CB and the M/F bracket)
  $('#coachNext').textContent = i + 1 < tour.steps.length ? 'Next' : 'Got it';
  $('#coachSkip').hidden = i + 1 >= tour.steps.length;
  // a tall target scrolls to its top, so the tip still fits underneath
  const tall = el.offsetHeight > (innerHeight / cssScale()) * 0.45;
  if (getComputedStyle(el).position !== 'fixed')
    el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'instant' });
  if (tall) scrollBy(0, -80);
  // a long tip that would cover its target: scroll the target up to the top so the tip fits underneath
  if (tourPlace() && !tall && getComputedStyle(el).position !== 'fixed') {
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
    scrollBy(0, -80);
    tourPlace();
  }
  $('#coachNext').focus({ preventScroll: true });
}

// Ring around the target, tip card above or below it, kept on screen. Returns true if the card covers the target.
function tourPlace() {
  if (!tour) return;
  const el = tourFind(tour.steps[tour.i].sel),
    ring = $('.coach-ring'),
    pop = $('.coach-pop');
  if (!el || !ring || !pop) return;
  const k = cssScale(),
    b = el.getBoundingClientRect();
  const r = {
      left: b.left / k,
      top: b.top / k,
      width: b.width / k,
      height: b.height / k,
      bottom: b.bottom / k,
    },
    vw = innerWidth / k,
    vh = innerHeight / k,
    pad = 6,
    gap = 12;
  const top = Math.max(4, r.top - pad),
    bottom = Math.min(vh - 4, r.bottom + pad, top + vh * 0.45); // tall targets: ring the top part
  Object.assign(ring.style, {
    left: `${Math.max(4, r.left - pad)}px`,
    top: `${top}px`,
    width: `${Math.min(vw - 8, r.width + pad * 2)}px`,
    height: `${Math.max(0, bottom - top)}px`,
  });
  const w = Math.min(360, vw - 24),
    h = pop.offsetHeight;
  let y = bottom + gap;
  if (y + h > vh - 8) y = top - gap - h; // no room below: go above
  if (y < 8) y = Math.max(8, vh - h - 8); // no room either side: bottom of the screen
  const x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), vw - w - 12);
  Object.assign(pop.style, { left: `${x}px`, top: `${y}px`, width: `${w}px` });
  return y < bottom && y + h > top;
}

addEventListener('resize', tourPlace);

addEventListener('scroll', tourPlace, { passive: true });

// done: this screen's tips count as seen. Leaving the screen mid-tour doesn't, so they show next time.
// A What's new tour (onDone) counts as seen however it ends.
function endTour(done) {
  if (!tour) return;
  if (tour.onDone)
    tour.onDone(); // What's new tours run once, however they end
  else if (done) {
    state.settings.tipsSeen[tour.key] = true;
    save();
  }
  const back = tour.back,
    y = tour.y,
    here = location.hash === tour.at;
  tour = null;
  const box = $('#coach');
  if (box) box.remove();
  if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
  if (here) window.scrollTo(0, y); // the tips scrolled the page: put it back where it was
}

addEventListener('hashchange', () => {
  if (tour && location.hash !== tour.at) endTour(false);
});
