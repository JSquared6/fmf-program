const FULL_PERCENT = 100;
const MOST_COLUMNS = 9;
const PROBE_LEFT_PX = 100; // .scale-probe in the style sheet sits exactly this far from the left edge
const FLASH_MS = 600; // as long as the "hit" animation in the style sheet

/** The first element inside `root` that matches `selector`. */
export const $ = (selector, root = document) => root.querySelector(selector);

/** Every element inside `root` that matches `selector`, as a list. */
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Makes text safe to put into HTML. Everything a person typed or a backup held goes through this. */
export const esc = text => String(text ?? '').replace(/[&<>"']/g, char => HTML_ESCAPES[char]);

/** A percent from a data attribute as a CSS length: 0% to 100% only. */
function cssPercent(value) {
  const number = +value;
  return (isFinite(number) ? Math.max(0, Math.min(FULL_PERCENT, number)) : 0) + '%';
}

/**
 * Applies the sizes written as data attributes (data-pct: width, data-left: position, data-cols: number of columns).
 * They are set through the CSSOM because the page's Content Security Policy allows no inline styles.
 * @param {Document|Element} [root]
 */
export function paint(root = document) {
  root.querySelectorAll('[data-pct]').forEach(el => {
    el.style.width = cssPercent(el.dataset.pct);
  });
  root.querySelectorAll('[data-left]').forEach(el => {
    el.style.left = cssPercent(el.dataset.left);
  });
  root.querySelectorAll('[data-cols]').forEach(el => {
    const columns = +el.dataset.cols;
    if (Number.isInteger(columns) && columns > 0 && columns <= MOST_COLUMNS)
      el.style.setProperty('--cols', String(columns));
  });
}

/**
 * How many screen pixels one CSS pixel of a fixed element really takes: 1 almost everywhere. Big screens scale the page up
 * (CSS zoom) and browsers differ on whether measured positions include that scale, so it is measured.
 */
export function cssScale() {
  const probe = document.createElement('div');
  probe.className = 'scale-probe';
  document.body.appendChild(probe);
  const scale = probe.getBoundingClientRect().left / PROBE_LEFT_PX;
  probe.remove();
  return scale > 0 && isFinite(scale) ? scale : 1;
}

/** A short flash on one thing: the check just tapped, the block just finished. Never on a redraw. */
export function flash(el) {
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth; // makes the browser notice the removal, so the animation starts again
  el.classList.add('hit');
  setTimeout(() => el.classList.remove('hit'), FLASH_MS);
}
