export const $ = (s, el = document) => el.querySelector(s);

export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

export const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

// Bar widths come from data attributes and are applied through the CSSOM, so the CSP needs no inline styles.
// Only 0–100 is accepted as a width.
export function paint(root = document) {
  root.querySelectorAll('[data-pct]').forEach(el => {
    const n = +el.dataset.pct;
    el.style.width = (isFinite(n) ? Math.max(0, Math.min(100, n)) : 0) + '%';
  });
  root.querySelectorAll('[data-left]').forEach(el => {
    const n = +el.dataset.left;
    el.style.left = (isFinite(n) ? Math.max(0, Math.min(100, n)) : 0) + '%';
  });
  root.querySelectorAll('[data-cols]').forEach(el => {
    const n = +el.dataset.cols;
    if (Number.isInteger(n) && n > 0 && n < 10) el.style.setProperty('--cols', n);
  });
}

// Big screens scale the page up (CSS zoom). Browsers differ on whether measured positions include that scale,
// so measure it: how many screen pixels one CSS pixel of a fixed element really takes. 1 almost everywhere.
export function cssScale() {
  const p = document.createElement('div');
  p.className = 'scale-probe';
  document.body.appendChild(p);
  const k = p.getBoundingClientRect().left / 100;
  p.remove();
  return k > 0 && isFinite(k) ? k : 1;
}

// A short flash on one thing: the check just tapped, the block just finished. Never on a redraw.
export function flash(el) {
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
  setTimeout(() => el.classList.remove('hit'), 600);
}
