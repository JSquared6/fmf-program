import { $$ } from '../../lib/dom.js';
import { state } from '../../store/state.js';

export function applyTheme() {
  const t = state.settings.theme;
  if (t === 'system') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme = t;
  // the status bar follows the theme chosen here, not only the phone's
  const m = $$('meta[name="theme-color"]');
  m.forEach(x => {
    x.dataset.own = x.dataset.own || x.content;
  });
  m.forEach((x, i) => {
    x.content = m[t === 'dark' ? 0 : t === 'light' ? 1 : i].dataset.own;
  });
}
