import { isIOS, isStandalone } from '../../device/platform.js';
import { today } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { render, route } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

export let deferredInstall = null;

export function forgetInstall() {
  deferredInstall = null;
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  if (route.name === 'train' || route.name === 'more') render();
});

window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  toast('Installed. Open it from your home screen.');
  render();
});

/* ---------- first-open tip: how to save the app to the home screen ----------
   v1.19.0: shown after the first question is answered, never over it, and before the first set: an iPhone gives the
   installed app its own empty storage, so anything logged in Safari first would stay behind. */
export let tipDue = false;

export function setTipDue(due) {
  tipDue = due;
}

export function firstTip(force) {
  if (!force && (isStandalone() || state.settings.tipShown)) return;
  try {
    if (!force && localStorage.getItem('fmf-notip')) return;
  } catch (e) {} // automated tests only
  const ios = isIOS(),
    android = /android/i.test(navigator.userAgent),
    safari =
      ios &&
      /safari/i.test(navigator.userAgent) &&
      !/crios|fxios|edgios/i.test(navigator.userAgent);
  const shareIcon =
    '<svg viewBox="0 0 24 24" class="ico" aria-label="Share icon" role="img"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const plusIcon =
    '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  let steps;
  if (ios)
    steps = `${safari ? '' : '<li><b>Open this page in Safari</b> first (copy the link, paste it in Safari).</li>'}
      <li>Tap ${shareIcon} <b>Share</b> at the bottom of Safari (top right on iPad).</li>
      <li>Scroll down and tap ${plusIcon} <b>Add to Home Screen</b>.</li>
      <li>Tap <b>Add</b>. Then open FMF Program from your home screen.</li>`;
  else if (android)
    steps = deferredInstall
      ? `<li>Tap <b>Install app</b> below.</li><li>Open FMF Program from your home screen or app drawer.</li>`
      : `<li>Tap <b>⋮</b> at the top right of Chrome.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Tap <b>Install</b>. Then open FMF Program from your home screen.</li>`;
  else
    steps = `<li>Open this link on your phone for the full app.</li><li>On a computer, click the install icon at the right end of the address bar (Chrome or Edge).</li>`;
  sheet(`<div class="tip">
    <div class="tip-mark"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--muted)" stroke-width="4" stroke-dasharray="7 6"/><path d="M32 32 L68 68 M68 32 L32 68" stroke="var(--accent)" stroke-width="12"/></svg></div>
    <h2>Save it as an app</h2>
    <p>${ios && !force ? 'Do this before your first workout. The home screen app keeps its own log, so start there.' : 'Put FMF Program on your home screen. It opens full screen, like a regular app, and works with no signal.'}</p>
    <ol class="tip-steps">${steps}</ol>
    <div class="bt-btns">${android && deferredInstall ? '<button class="btn primary" id="tipInstall">Install app</button>' : ''}<button class="btn ${android && deferredInstall ? '' : 'primary'}" data-close id="tipOk">Got it</button></div>
    <p class="muted fs12 m0">Find these steps again any time under More.</p></div>`);
  state.settings.tipShown = true;
  save();
  const i = $('#tipInstall');
  if (i)
    i.addEventListener('click', async () => {
      closeSheet();
      if (deferredInstall) {
        deferredInstall.prompt();
        try {
          await deferredInstall.userChoice;
        } catch (e) {}
        deferredInstall = null;
      }
    });
}

/* ---------- install banner (shown on Train until installed or dismissed for 14 days) ---------- */
export function installBanner() {
  if (isStandalone()) return '';
  const d = state.settings.installDismissed;
  if (d && Date.now() - new Date(d).getTime() < 14 * 864e5) return '';
  if (deferredInstall)
    return `<div class="banner" id="instBanner"><div class="t"><b>Install the app</b><span>Full screen, works with no signal, opens from your home screen.</span></div>
    <button class="btn small primary" data-inst>Install</button><button class="x" data-dismiss aria-label="Dismiss">✕</button></div>`;
  if (isIOS())
    return `<div class="banner" id="instBanner"><div class="t"><b>Add it to your home screen</b>
    <span class="steps"><span>1. Tap <svg viewBox="0 0 24 24" aria-label="the Share icon" role="img"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> Share in Safari</span><span>2. Tap <b>Add to Home Screen</b></span></span>
    <span>Full screen, and it works with no signal.</span></div><button class="x" data-dismiss aria-label="Dismiss">✕</button></div>`;
  return '';
}

export function wireInstallBanner() {
  const b = $('#instBanner');
  if (!b) return;
  b.addEventListener('click', async e => {
    if (e.target.closest('[data-dismiss]')) {
      state.settings.installDismissed = today();
      save();
      b.remove();
    }
    if (e.target.closest('[data-inst]') && deferredInstall) {
      deferredInstall.prompt();
      try {
        await deferredInstall.userChoice;
      } catch (x) {}
      deferredInstall = null;
      render();
    }
  });
}
