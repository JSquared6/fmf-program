import { $ } from '../lib/dom.js';

// Where a sticky bar stops: right under the top bar.
export function underTopBar(el) {
  const hd = $('header.top');
  if (hd && el && hd.offsetHeight)
    el.style.setProperty('top', Math.max(0, hd.offsetHeight - 1) + 'px');
}
