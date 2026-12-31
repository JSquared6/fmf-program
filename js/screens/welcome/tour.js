import { $, cssScale } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { own } from '../../lib/objects.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { route } from '../../ui/router.js';
import { TOUR_OF, TOURS } from './tour-steps.js';
/* The tips that point at things on the screen. Each main screen has a tour (tour-steps.js), shown the first time it opens; "What's
   new" passes its own steps. */

/** The tour that shows now, or null. @type {{ key: string, steps: import('./tour-steps.js').TourStep[], index: number, address: string, scrollY: number, focus: Element, onDone: Function|null }|null} */
let tour = null;

/* Waiting for a quiet moment to start */
const FIRST_CHECK_MS = 450;
const CHECK_EVERY_MS = 600;
const MOST_CHECKS = 100;

/* Placing the tip, in CSS pixels */
const RING_GAP = 6; // between the target and the ring around it
const SCREEN_EDGE = 4; // the ring stays this far from the edge
const TIP_GAP = 12; // between the ring and the tip, and at the sides
const TIP_EDGE = 8; // above and below the tip
const TIP_WIDTH = 360;
const TALL_TARGET = 0.45; // of the screen: only the top part of anything taller gets the ring
const TOP_BAR = 80; // room for the bar when a target scrolls to the top

/** True when the element can be seen. */
const isShown = element =>
  element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';

/** The first visible element this tip can point at. */
const findTarget = step => [...document.querySelectorAll(step.target)].find(isShown);

/** True for an element that stays in place when the page scrolls. */
const isFixed = element => getComputedStyle(element).position === 'fixed';

/** Automated tests set this, to keep the tips away. */
function areTipsOff() {
  try {
    return !!localStorage.getItem('fmf-notip');
  } catch {
    return false;
  }
}

/** Screens with pages of their own under them: the tour belongs to the first page. */
const ONLY_FIRST_PAGE = ['more', 'progress', 'tests', 'train'];

/** The tour this screen should show, or null. */
function dueTour() {
  if (ONLY_FIRST_PAGE.includes(route.name) && route.args[0]) return null;
  const { tips: isOn, welcomed, tipsSeen } = state.settings;
  const key = own(TOUR_OF, route.name) ? TOUR_OF[route.name] : null;
  return key && isOn && welcomed && !tipsSeen[key] && !areTipsOff() ? key : null;
}

/** The opening animation shows, a sheet is open, or the user is typing. */
const isBusy = () =>
  !!$('#splash') ||
  $('#sheet').open ||
  !!document.activeElement?.matches('input, textarea, select');

/** Called after every screen. The tour waits for a quiet moment, and gives up after a minute. */
export function maybeTour() {
  if (tour && location.hash !== tour.address) endTour(false);
  const key = dueTour();
  if (!key || tour) return;
  const address = location.hash;
  let checks = 0;
  /** Starts the tour as soon as nothing else is open. It gives up after some tries, or when the user moves on. */
  const startWhenQuiet = () => {
    if (tour || location.hash !== address || dueTour() !== key) return;
    if (!isBusy()) startTour(key);
    else if (++checks < MOST_CHECKS) setTimeout(startWhenQuiet, CHECK_EVERY_MS);
  };
  setTimeout(startWhenQuiet, FIRST_CHECK_MS);
}

/** Makes the box with the tip and its buttons. */
function createBox() {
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
  box.addEventListener('keydown', event => onKey(event, box));
  $('#coachNext').addEventListener('click', nextStep);
  $('#coachSkip').addEventListener('click', () => endTour(true));
  $('#coachOff').addEventListener('click', () => {
    state.settings.tips = false;
    endTour(true);
    toast('Tips off. Turn them back on in Settings.');
  });
}

/** Escape closes the tour. Tab stays inside the tip. */
function onKey(event, box) {
  if (event.key === 'Escape') {
    event.preventDefault();
    endTour(true);
  }
  if (event.key !== 'Tab') return;
  event.preventDefault();
  const buttons = [...box.querySelectorAll('button')];
  const step = event.shiftKey ? buttons.length - 1 : 1;
  buttons[(buttons.indexOf(document.activeElement) + step) % buttons.length].focus();
}

/**
 * Starts a tour. Steps whose target is not on the screen are left out.
 * @param {string} key in TOURS, and in settings.tipsSeen
 * @param {import('./tour-steps.js').TourStep[]} [steps] in place of the tour in TOURS
 * @param {() => void} [onDone] called when it ends, however it ends, in place of remembering `key`
 * @returns {boolean} false when nothing it points at is on the screen: it can try again another time
 */
export function startTour(key, steps = TOURS[key], onDone = null) {
  const shown = steps.filter(findTarget);
  if (!shown.length) return false;
  tour = {
    key,
    steps: shown,
    index: 0,
    address: location.hash,
    scrollY: window.scrollY || 0,
    focus: document.activeElement,
    onDone,
  };
  createBox();
  showStep();
  return true;
}

/** True at the last tip. */
const isLastStep = () => tour.index + 1 >= tour.steps.length;

/** Goes to the next tip, or ends the tour. */
function nextStep() {
  if (isLastStep()) {
    endTour(true);
    return;
  }
  tour.index++;
  showStep();
}

/** A title or a text. Some are worked out when they are shown. */
const textOf = value => (typeof value === 'function' ? value() : value);

/** Shows the current tip. One with nothing to point at is skipped. */
function showStep() {
  const step = tour.steps[tour.index];
  const target = findTarget(step);
  if (!target) {
    nextStep();
    return;
  }
  $('#coachN').textContent = `Tip ${tour.index + 1} of ${tour.steps.length}`;
  $('#coachT').textContent = textOf(step.title);
  $('#coachD').innerHTML = textOf(step.text);
  $('#coachNext').textContent = isLastStep() ? 'Got it' : 'Next';
  $('#coachSkip').hidden = isLastStep();
  scrollToTarget(target);
  $('#coachNext').focus({ preventScroll: true });
}

/** Scrolls to just under the top bar. */
function scrollToTop(target) {
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
  scrollBy(0, -TOP_BAR);
}

/** Scrolls so the target and the tip both fit: a tall target goes to the top, and so does one the tip would cover. */
function scrollToTarget(target) {
  if (isFixed(target)) {
    placeTip();
    return;
  }
  const isTall = target.offsetHeight > (innerHeight / cssScale()) * TALL_TARGET;
  if (isTall) scrollToTop(target);
  else target.scrollIntoView({ block: 'center', behavior: 'instant' });
  const isCovered = placeTip();
  if (isCovered && !isTall) {
    scrollToTop(target);
    placeTip();
  }
}

/** Where an element is, in CSS pixels, whatever the phone's text size makes of them. */
function boxOf(element, scale) {
  const { left, top, width, bottom } = element.getBoundingClientRect();
  return {
    left: left / scale,
    top: top / scale,
    width: width / scale,
    bottom: bottom / scale,
  };
}

/** A size for the style. */
const px = number => `${number}px`;

/** Puts the ring around the target. @returns {{ top: number, bottom: number }} of the ring */
function placeRing(ring, target, screen) {
  const top = Math.max(SCREEN_EDGE, target.top - RING_GAP);
  const bottom = Math.min(
    screen.height - SCREEN_EDGE,
    target.bottom + RING_GAP,
    top + screen.height * TALL_TARGET,
  );
  Object.assign(ring.style, {
    left: px(Math.max(SCREEN_EDGE, target.left - RING_GAP)),
    top: px(top),
    width: px(Math.min(screen.width - SCREEN_EDGE * 2, target.width + RING_GAP * 2)),
    height: px(Math.max(0, bottom - top)),
  });
  return { top, bottom };
}

/** The top of the tip: under the ring, above it when there is no room, or else at the bottom of the screen. */
function tipTop(ring, height, screenHeight) {
  const under = ring.bottom + TIP_GAP;
  if (under + height <= screenHeight - TIP_EDGE) return under;
  const above = ring.top - TIP_GAP - height;
  return above >= TIP_EDGE ? above : Math.max(TIP_EDGE, screenHeight - height - TIP_EDGE);
}

/** Puts the ring around the target and the tip next to it. @returns {boolean} true when the tip covers the target */
function placeTip() {
  const element = tour && findTarget(tour.steps[tour.index]);
  if (!element) return false;
  const scale = cssScale();
  const screen = { width: innerWidth / scale, height: innerHeight / scale };
  const target = boxOf(element, scale);
  const ring = placeRing($('.coach-ring'), target, screen);

  const tip = $('.coach-pop');
  const width = Math.min(TIP_WIDTH, screen.width - TIP_GAP * 2);
  const height = tip.offsetHeight;
  const top = tipTop(ring, height, screen.height);
  const centered = target.left + target.width / 2 - width / 2;
  const left = Math.min(Math.max(TIP_GAP, centered), screen.width - width - TIP_GAP);
  Object.assign(tip.style, { left: px(left), top: px(top), width: px(width) });
  return top < ring.bottom && top + height > ring.top;
}

addEventListener('resize', placeTip);

addEventListener('scroll', placeTip, { passive: true });

/**
 * Ends the tour.
 * @param {boolean} isSeen false when the user left the screen halfway: the tips show again next time
 */
function endTour(isSeen) {
  if (!tour) return;
  const { key, address, scrollY, focus, onDone } = tour;
  tour = null;
  if (onDone) onDone();
  else if (isSeen) {
    state.settings.tipsSeen[key] = true;
    save();
  }
  $('#coach')?.remove();
  if (focus?.isConnected) focus.focus?.({ preventScroll: true });
  if (location.hash === address) window.scrollTo(0, scrollY); // the tips scrolled the page
}

addEventListener('hashchange', () => {
  if (tour && location.hash !== tour.address) endTour(false);
});
