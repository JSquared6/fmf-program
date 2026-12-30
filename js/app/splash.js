import { $, cssScale } from '../lib/dom.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';

// The full animation plays on the first launch only. Later launches, and phones set to reduce motion, open straight to the app.
export function splash() {
  const sp = $('#splash');
  if (!sp) return Promise.resolve();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || state.settings.splashSeen) {
    sp.remove();
    return Promise.resolve();
  }
  state.settings.splashSeen = true;
  save();
  return new Promise(res => {
    setTimeout(() => {
      const mark = $('.brand-mark').getBoundingClientRect(),
        c = $('.sp-mark').getBoundingClientRect();
      const k = cssScale(),
        dx = (mark.left + mark.width / 2 - (c.left + c.width / 2)) / k,
        dy = (mark.top + mark.height / 2 - (c.top + c.height / 2)) / k;
      $('.sp-center').style.setProperty(
        '--fly',
        `translate(${dx}px,${dy}px) scale(${mark.width / c.width})`,
      );
      sp.classList.add('out');
      setTimeout(() => {
        sp.remove();
        res();
      }, 680);
    }, 2200);
  });
}
