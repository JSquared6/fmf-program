import { $ } from '../../lib/dom.js';
import { go } from '../../ui/router.js';
import { GUIDE_PAGES } from './guide-pages.js';
/* #guide/<page>: "How the program works", five pages to swipe through. The texts are in guide-pages.js. */

const SHORTEST_SWIPE_PX = 60;

const LAST_PAGE = GUIDE_PAGES.length - 1;

/** A page number within the guide. Anything else is the first page. */
const pageIndex = page => Math.max(0, Math.min(LAST_PAGE, +page || 0));

/** #guide/1 to the last page: the short introduction a new user can go through. @param {string} page */
export function viewGuide(page) {
  const index = pageIndex(page);
  const { key, title, html } = GUIDE_PAGES[index];
  const count = GUIDE_PAGES.length;
  const dots = GUIDE_PAGES.map(
    (_, i) => `<span class="ob-dot" aria-hidden="true" data-on="${i <= index}"></span>`,
  );
  return `<section class="ob ob-guide" data-step="${key}">
    <div class="ob-top"><div class="ob-dots" role="progressbar" aria-valuemin="1" aria-valuemax="${count}" aria-valuenow="${index + 1}" aria-label="Page ${index + 1} of ${count}: ${title}">${dots.join('')}</div>
      <button class="ob-skip" id="obSkip">Close</button></div>
    <div class="ob-body" id="obBody">${html()}</div>
    <div class="ob-nav">${index ? `<button class="btn" id="obBack">Back</button>` : '<span></span>'}<button class="btn primary" id="obNext">${index === LAST_PAGE ? 'Done' : 'Next'}</button></div>
  </section>`;
}

/** Calls `onSwipe` with -1 for a swipe to the right (back) and 1 for one to the left (on). */
function wireSwipe(element, onSwipe) {
  let startX = null;
  element.addEventListener(
    'touchstart',
    event => {
      startX = event.touches[0].clientX;
    },
    { passive: true },
  );
  element.addEventListener('touchend', event => {
    if (startX == null) return;
    const distance = event.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(distance) >= SHORTEST_SWIPE_PX) onSwipe(-Math.sign(distance));
  });
}

/** Makes a page of the introduction work. @param {string} page */
export function wireGuide(page) {
  const index = pageIndex(page);
  const isLast = index === LAST_PAGE;
  /** Leaves the guide. */
  const close = () => go('#more');
  /** Goes to a page of the guide. */
  const openPage = number => go(`#guide/${number}`);
  $('#obSkip').addEventListener('click', close);
  $('#obNext').addEventListener('click', () => (isLast ? close() : openPage(index + 1)));
  $('#obBack')?.addEventListener('click', () => openPage(index - 1));
  wireSwipe($('#obBody'), step => {
    const next = index + step;
    if (next >= 0 && next <= LAST_PAGE) openPage(next);
  });
}
