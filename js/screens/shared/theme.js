import { $$ } from '../../lib/dom.js';
import { state } from '../../store/state.js';

/** Which of the two status bar colors in index.html belongs to a theme. */
const COLOR_PLACE = { dark: 0, light: 1 };

/** Shows the theme from Settings: 'dark', 'light', or 'system' for the phone's own. The status bar follows it. */
export function applyTheme() {
  const { theme } = state.settings;
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.dataset.theme = theme;
  const tags = $$('meta[name="theme-color"]');
  for (const tag of tags) tag.dataset.own = tag.dataset.own || tag.content; // the color it had in index.html
  tags.forEach((tag, place) => {
    tag.content = tags[COLOR_PLACE[theme] ?? place].dataset.own;
  });
}
