/* Typing numbers with a thumb: a tap selects the old number, and the set stays in sight above the number pad. */

const PAD_OPENS_MS = 300; // how long a phone takes to slide the number pad in
const FOCUS_SETTLES_MS = 50; // between leaving one box and being in the next

/** Selects what's in a box; some browsers refuse that for a few types of box. */
function selectAll(input) {
  try {
    input.select();
  } catch {
    // the cursor just stays where the tap put it
  }
}

/* The next digits replace the number. The tap itself puts the cursor back in, so the text is selected once more after the
   click. A second tap in the same box places the cursor as usual. */
document.addEventListener('focusin', event => {
  const input = event.target;
  if (!input.matches('input[inputmode="decimal"], input[inputmode="numeric"]')) return;
  input.dataset.was = input.value; // what the box held before, for goBack() in check-set.js
  if (!input.value) return;
  selectAll(input);
  input.addEventListener('click', () => selectAll(input), { once: true });
});

document.addEventListener('focusout', event => {
  if (event.target.dataset) delete event.target.dataset.was;
});

/** Scrolls an element to the middle of the screen, above the keyboard. */
function scrollToMiddle(element) {
  try {
    element.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } catch {
    element.scrollIntoView(); // older browsers take no options
  }
}

/** When the number pad opens, scrolls the set being typed in to the middle of what's left of the screen. */
export function keepInView(event) {
  const box = event.target;
  if (!box.matches('input, textarea')) return;
  document.body.classList.add('typing');
  const row = box.closest('.set, .tres') || box;
  setTimeout(() => {
    // not when the box was left by then: a quick ✓ has already moved on to the next set
    const isStillTyping = row.isConnected && document.activeElement === box;
    if (isStillTyping && typeof row.scrollIntoView === 'function') scrollToMiddle(row);
  }, PAD_OPENS_MS);
}

document.addEventListener('focusout', () =>
  setTimeout(() => {
    const isTyping = document.activeElement?.matches('input, textarea, select');
    if (!isTyping) document.body.classList.remove('typing');
  }, FOCUS_SETTLES_MS),
);
