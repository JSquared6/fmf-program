import { byId } from './elements.js';
/* The rows of cards that scroll sideways (.sw): arrows above them (.arr), and dragging with a mouse. Phones slide them by
   finger without any help. */

const CARD_GAP = 12;
const AT_THE_END = 4; // pixels: closer than this to an end counts as there
const DRAG_STARTS = 6; // pixels: a smaller move is a click
const SETTLE_MS = 450; // the smooth scroll to the nearest card

/** From the start of one card to the start of the next. */
const cardStep = row => row.children[0].offsetWidth + CARD_GAP;

/** Makes the arrows above a row of cards work. */
function wireArrows(arrows) {
  const row = byId(arrows.dataset.for);
  const [previous, next] = arrows.children;
  /** Shows the arrows only when there is more to see, and turns off the one that leads nowhere. */
  const update = () => {
    const furthest = row.scrollWidth - row.clientWidth;
    arrows.hidden = furthest < AT_THE_END;
    previous.disabled = row.scrollLeft < AT_THE_END;
    next.disabled = row.scrollLeft > furthest - AT_THE_END;
  };
  /** Scrolls by as many whole cards as fit. 1 is forward, -1 is back. */
  const scrollPage = direction => {
    const step = cardStep(row);
    // the last card has no gap after it; one more pixel makes up for rounding
    const wholeCards = Math.max(1, Math.floor((row.clientWidth + CARD_GAP + 1) / step));
    row.scrollBy({ left: direction * step * wholeCards, behavior: 'smooth' });
  };
  /** One page back. */
  previous.onclick = () => scrollPage(-1);
  /** One page forward. */
  next.onclick = () => scrollPage(1);
  row.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  new MutationObserver(update).observe(row, { childList: true });
  setTimeout(update);
}

/** Lets a mouse drag the row, as a finger can. */
function wireMouseDrag(row) {
  /** @type {{ x: number, scrollLeft: number }|null} where the drag began */
  let from = null;
  let hasMoved = false;

  row.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button) return;
    from = { x: event.clientX, scrollLeft: row.scrollLeft };
    hasMoved = false;
  });
  addEventListener('pointermove', event => {
    if (!from) return;
    const distance = event.clientX - from.x;
    if (!hasMoved && Math.abs(distance) < DRAG_STARTS) return;
    hasMoved = true;
    row.style.scrollSnapType = 'none';
    row.style.userSelect = 'none';
    row.scrollLeft = from.scrollLeft - distance;
  });
  addEventListener('pointerup', () => {
    if (!from) return;
    from = null;
    row.style.userSelect = '';
    if (!hasMoved) return;
    const step = cardStep(row);
    row.scrollTo({ left: Math.round(row.scrollLeft / step) * step, behavior: 'smooth' });
    setTimeout(() => (row.style.scrollSnapType = ''), SETTLE_MS);
  });
  /** Letting go after a drag is not a click on the card under the mouse. */
  const skipClickAfterDrag = event => {
    if (!hasMoved) return;
    event.preventDefault();
    hasMoved = false;
  };
  row.addEventListener('click', skipClickAfterDrag, true);
  row.addEventListener('dragstart', event => event.preventDefault());
}

/** Makes every row of cards work. */
export function startCardRows() {
  document.querySelectorAll('.arr').forEach(wireArrows);
  document.querySelectorAll('.sw').forEach(wireMouseDrag);
}
