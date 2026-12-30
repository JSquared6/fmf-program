import { $ } from './dom.js';

const TOAST_MS = 2200;
const CONFIRM_MS = 3000;

let hideToastTimer = null;

/** Shows a short message at the bottom of the screen for about two seconds. */
export function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.classList.add('on');
  clearTimeout(hideToastTimer);
  hideToastTimer = setTimeout(() => box.classList.remove('on'), TOAST_MS);
}

/**
 * Asks for a second tap before something that can't be undone. The first tap changes the button to `question`; a second
 * tap within three seconds runs `action`; otherwise the button goes back to how it was.
 */
export function confirmTap(button, question, action) {
  if (button.dataset.armed) {
    delete button.dataset.armed;
    action();
    return;
  }
  const label = button.textContent;
  button.dataset.armed = '1';
  button.textContent = question;
  setTimeout(() => {
    if (!button.isConnected || !button.dataset.armed) return;
    delete button.dataset.armed;
    button.textContent = label;
  }, CONFIRM_MS);
}
