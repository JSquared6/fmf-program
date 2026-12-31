import { $, cssScale } from '../lib/dom.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';

const MARK_SHOWN_MS = 2200; // while the logo draws itself
const FLY_MS = 680; // while it flies to the top bar; both as long as the animations in the style sheet

/** Resolves after this long. */
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

/** Middle of an element on the screen. */
const middle = ({ left, top, width, height }) => ({ x: left + width / 2, y: top + height / 2 });

/** Tells the style sheet how the big logo gets to the small one in the top bar. */
function aimAtTopBar() {
  const big = $('.sp-mark').getBoundingClientRect();
  const small = $('.brand-mark').getBoundingClientRect();
  const scale = cssScale();
  const right = (middle(small).x - middle(big).x) / scale;
  const down = (middle(small).y - middle(big).y) / scale;
  const flight = `translate(${right}px,${down}px) scale(${small.width / big.width})`;
  $('.sp-center').style.setProperty('--fly', flight);
}

/** The opening animation, on the first launch only. Later launches, and phones set to reduce motion, open straight to the app. */
export async function splash() {
  const cover = $('#splash');
  if (!cover) return;
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isCalm || state.settings.splashSeen) {
    cover.remove();
    return;
  }
  state.settings.splashSeen = true;
  save();
  await wait(MARK_SHOWN_MS);
  aimAtTopBar();
  cover.classList.add('out');
  await wait(FLY_MS);
  cover.remove();
}
