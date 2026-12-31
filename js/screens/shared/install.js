import { isIOS, isStandalone } from '../../device/platform.js';
import { today } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { DAY_MS } from '../../lib/time.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { render, route } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';
/* Saving the app to the home screen: the tip that explains it, and the banner on Train. */

const HIDE_BANNER_DAYS = 14;

/** Chrome's own install question, kept for our button. Null where the browser has none, such as on an iPhone. */
let installQuestion = null;

/** True when a button can install the app. */
export const canInstall = () => !!installQuestion;

/** Asks to install the app, in the browser's own dialog. It can be used once. */
export async function askInstall() {
  if (!installQuestion) return;
  installQuestion.prompt();
  try {
    await installQuestion.userChoice;
  } catch {
    // closed without an answer
  }
  installQuestion = null;
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installQuestion = event;
  if (route.name === 'train' || route.name === 'more') render();
});

window.addEventListener('appinstalled', () => {
  installQuestion = null;
  toast('Installed. Open it from your home screen.');
  render();
});

/** True when the tip should show on the next screen: after the first question is answered, never over it. */
export let tipDue = false;

/** Sets tipDue. */
export function setTipDue(isDue) {
  tipDue = isDue;
}

/** Apple's share button, so the user knows what to look for. */
const shareIcon = (className, label) =>
  `<svg viewBox="0 0 24 24"${className} aria-label="${label}" role="img"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const plusIcon =
  '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

/** True in Safari. The other browsers on an iPhone name themselves. */
const isSafari = () =>
  /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);

/** The steps on an iPhone or iPad. */
const iosSteps =
  () => `${isSafari() ? '' : '<li><b>Open this page in Safari</b> first (copy the link, paste it in Safari).</li>'}
      <li>Tap ${shareIcon(' class="ico"', 'Share icon')} <b>Share</b> at the bottom of Safari (top right on iPad).</li>
      <li>Scroll down and tap ${plusIcon} <b>Add to Home Screen</b>.</li>
      <li>Tap <b>Add</b>. Then open FMF Program from your home screen.</li>`;

/** The steps on Android: the browser's own prompt, or its menu. */
const androidSteps = () =>
  canInstall()
    ? `<li>Tap <b>Install app</b> below.</li><li>Open FMF Program from your home screen or app drawer.</li>`
    : `<li>Tap <b>⋮</b> at the top right of Chrome.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Tap <b>Install</b>. Then open FMF Program from your home screen.</li>`;

/** The steps on a computer. */
const computerSteps = () =>
  `<li>Open this link on your phone for the full app.</li><li>On a computer, click the install icon at the right end of the address bar (Chrome or Edge).</li>`;

/** The steps for this device. */
function installSteps(isAndroid) {
  if (isIOS()) return iosSteps();
  return isAndroid ? androidSteps() : computerSteps();
}

/** Automated tests set this, to keep the tip away. */
function isTipOff() {
  try {
    return !!localStorage.getItem('fmf-notip');
  } catch {
    return false;
  }
}

/**
 * How to save the app to the home screen. It shows once, before the first set: an iPhone gives the installed app its own empty
 * storage, so anything logged in Safari first would stay behind.
 * @param {boolean} [isAsked] the user asked for it: show it again
 */
export function firstTip(isAsked) {
  if (!isAsked && (isStandalone() || state.settings.tipShown || isTipOff())) return;
  const isAndroid = /android/i.test(navigator.userAgent);
  const hasButton = isAndroid && canInstall();
  const why =
    isIOS() && !isAsked
      ? 'Do this before your first workout. The home screen app keeps its own log, so start there.'
      : 'Put FMF Program on your home screen. It opens full screen, like a regular app, and works with no signal.';
  sheet(`<div class="tip">
    <div class="tip-mark"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--muted)" stroke-width="4" stroke-dasharray="7 6"/><path d="M32 32 L68 68 M68 32 L32 68" stroke="var(--accent)" stroke-width="12"/></svg></div>
    <h2>Save it as an app</h2>
    <p>${why}</p>
    <ol class="tip-steps">${installSteps(isAndroid)}</ol>
    <div class="bt-btns">${hasButton ? '<button class="btn primary" id="tipInstall">Install app</button>' : ''}<button class="btn ${hasButton ? '' : 'primary'}" data-close id="tipOk">Got it</button></div>
    <p class="muted fs12 m0">Find these steps again any time under More.</p></div>`);
  state.settings.tipShown = true;
  save();
  $('#tipInstall')?.addEventListener('click', () => {
    closeSheet();
    askInstall();
  });
}

const dismissButton = '<button class="x" data-dismiss aria-label="Dismiss">✕</button>';

/** True for a while after the user closed the banner. */
function isDismissed() {
  const day = state.settings.installDismissed;
  return !!day && Date.now() - new Date(day).getTime() < HIDE_BANNER_DAYS * DAY_MS;
}

/** The banner on Train, until the app is installed or the banner is dismissed for two weeks. */
export function installBanner() {
  if (isStandalone() || isDismissed()) return '';
  if (canInstall())
    return `<div class="banner" id="instBanner"><div class="t"><b>Install the app</b><span>Full screen, works with no signal, opens from your home screen.</span></div>
    <button class="btn small primary" data-inst>Install</button>${dismissButton}</div>`;
  if (!isIOS()) return '';
  return `<div class="banner" id="instBanner"><div class="t"><b>Add it to your home screen</b>
    <span class="steps"><span>1. Tap ${shareIcon('', 'the Share icon')} Share in Safari</span><span>2. Tap <b>Add to Home Screen</b></span></span>
    <span>Full screen, and it works with no signal.</span></div>${dismissButton}</div>`;
}

/** Makes the buttons of the install tip work. */
export function wireInstallBanner() {
  const banner = $('#instBanner');
  banner?.addEventListener('click', async event => {
    if (event.target.closest('[data-dismiss]')) {
      state.settings.installDismissed = today();
      save();
      banner.remove();
    } else if (event.target.closest('[data-inst]') && canInstall()) {
      await askInstall();
      render();
    }
  });
}
