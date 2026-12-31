import { Haptic, Sfx } from '../../device/sound.js';
import { $ } from '../../lib/dom.js';

const SHOWN_MS = 4000;

/** An element with text in it. */
function textElement(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

/** A new record: a banner over the top bar for four seconds. It never waits for an answer, and a tap puts it away. */
export const Record = {
  hideTimer: null,

  /** @param {string} name the lift or test @param {string} result @param {string} detail such as the last best */
  show(name, result, detail) {
    const banner = $('#record');
    if (!banner) return;
    banner.replaceChildren(
      textElement('span', 'New record', 'pr-tag'),
      textElement('b', result),
      textElement('span', name),
      textElement('small', detail),
    );
    $('#toast').classList.remove('on');
    banner.classList.add('on');
    Sfx.triad();
    Haptic.win();
    clearTimeout(Record.hideTimer);
    Record.hideTimer = setTimeout(Record.hide, SHOWN_MS);
  },

  /** Takes the banner away. */
  hide() {
    clearTimeout(Record.hideTimer);
    $('#record')?.classList.remove('on');
  },
};

$('#record').addEventListener('click', Record.hide);
