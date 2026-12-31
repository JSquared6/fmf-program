import { byId, html } from './elements.js';
/* The "Get the app" buttons. Chrome and Edge on Android hand over an install prompt, so the button installs in one tap. When there
   is none (iPhone, other browsers, or Chrome before it's ready) it shows the steps. "../?app" opens the app and skips this page. */

const { userAgent } = navigator;
const isIpadAsMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const isApple = /iphone|ipad|ipod/i.test(userAgent) || isIpadAsMac;
const isAndroid = /android/i.test(userAgent);
const isSafari = isApple && /safari/i.test(userAgent) && !/crios|fxios|edgios/i.test(userAgent);
const isChrome =
  /chrome\/\d/i.test(userAgent) && !/samsungbrowser|opr\/|edga\/|; wv\)/i.test(userAgent);

const OPEN_IT = 'Open FMF Program from your home screen.';

/** The browser's install prompt, kept until the button is tapped. It works once. */
let installPrompt = null;

/** Opens the window with install steps. */
function showSteps(title, text, steps) {
  byId('howT').textContent = title;
  byId('howP').textContent = text;
  byId('howL').replaceChildren(...steps.map(step => html('li', null, step)));
  if (!byId('how').open) byId('how').showModal();
}

/** Shows the steps for this device. */
function showInstallSteps() {
  if (isApple)
    showSteps(
      'Put it on your iPhone or iPad',
      'The home screen app keeps its own log, so add it before your first workout.',
      [
        ...(isSafari ? [] : ['Open this page in Safari first.']),
        'Tap Share.',
        'Scroll down and tap Add to Home Screen, then Add.',
        OPEN_IT,
      ],
    );
  else if (isAndroid)
    showSteps('Put it on your phone', 'It opens full screen, like any other app.', [
      ...(isChrome ? [] : ['Open this page in Chrome first.']),
      'Tap the ⋮ menu in Chrome.',
      'Tap Install app or Add to Home screen.',
      OPEN_IT,
    ]);
  else
    showSteps(
      'Best on your phone',
      'Open this page on your phone and tap Get the app. You can also use it right here on your computer.',
      [],
    );
}

/** Opens the browser's own install window. It can be used once. */
async function installWithPrompt() {
  const prompt = installPrompt;
  installPrompt = null;
  prompt.prompt();
  try {
    const { outcome } = await prompt.userChoice;
    // start saving the app's files now, so its first open works even with a weak signal
    if (outcome === 'accepted') await navigator.serviceWorker?.register('../sw.js');
  } catch {
    // the app saves its files when it opens
  }
}

/** Makes the "Get the app" buttons work. */
export function startGetApp() {
  const isHomeScreenApp =
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (isHomeScreenApp) location.replace('../?app'); // an icon that points to this page opens the app

  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  addEventListener('appinstalled', () => showSteps('Installed', OPEN_IT, []));
  document
    .querySelectorAll('[data-get]')
    .forEach(button =>
      button.addEventListener('click', () =>
        installPrompt ? installWithPrompt() : showInstallSteps(),
      ),
    );
  byId('howX').addEventListener('click', () => byId('how').close());
}
