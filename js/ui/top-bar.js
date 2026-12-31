import { $ } from '../lib/dom.js';

/** Makes a sticky bar stop right under the top bar, whatever that one's height is (notch, text size). */
export function underTopBar(bar) {
  const height = $('header.top')?.offsetHeight;
  if (height) bar?.style.setProperty('top', `${Math.max(0, height - 1)}px`);
}
