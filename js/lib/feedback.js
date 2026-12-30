import { $ } from './dom.js';

export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}

export function confirmTap(btn, label, fn) {
  if (btn.dataset.armed) {
    delete btn.dataset.armed;
    fn();
    return;
  }
  const old = btn.textContent;
  btn.dataset.armed = '1';
  btn.textContent = label;
  setTimeout(() => {
    if (btn.isConnected && btn.dataset.armed) {
      delete btn.dataset.armed;
      btn.textContent = old;
    }
  }, 3000);
}
