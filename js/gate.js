/* The first visit in a browser opens the welcome page (welcome/) before the app. This runs before everything else, as a plain
   script, so a new visitor doesn't wait for the program data. Everyone else goes straight to the app: the home screen app,
   anyone with saved data, a link to one of its screens (#s/...), and "?app", which is how the welcome page opens the app.
   It never changes saved data. When it can't tell whether there is any, start() in js/app/start.js decides after reading it. */
'use strict';

/** Remembers, for this tab, that the welcome page had its turn. */
const GATE_KEY = 'fmf-gate';

/** True for the app opened from the home screen. */
const isHomeScreenApp = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/** True when another page shows the app inside itself. */
const isInFrame = () => window.top !== window.self;

/** True on the website with a connection. Opened from a file or offline, there is no welcome page to go to. */
const isOnlineSite = () => /^https?:$/.test(location.protocol) && navigator.onLine;

/** True when the address asks for the app itself (?app). */
const wantsApp = () => new URLSearchParams(location.search).has('app');

/** True when the address names no screen but the first. */
const isAtFirstScreen = () => ['', '#', '#train'].includes(location.hash);

const Gate = {
  /** Could this visit get the welcome page? Says nothing about saved data. */
  visitor() {
    try {
      if (isHomeScreenApp() || isInFrame() || !isOnlineSite()) return false;
      if (wantsApp() || !isAtFirstScreen()) return false;
      const isTest = localStorage.getItem('fmf-notip'); // set by the automated tests
      // once per tab, so a missing page or a lost signal can never send someone back and forth
      return !sessionStorage.getItem(GATE_KEY) && !isTest;
    } catch {
      return false; // storage is blocked: open the app
    }
  },

  /** Opens the welcome page. @returns {boolean} false when it can't remember that it did */
  go() {
    try {
      sessionStorage.setItem(GATE_KEY, '1');
    } catch {
      return false;
    }
    location.replace('welcome/');
    return true;
  },

  /** "?app": this person chose the app. A reload stays there too, and the address is tidied. */
  chose() {
    if (!wantsApp()) return;
    try {
      sessionStorage.setItem(GATE_KEY, '1');
      history.replaceState(history.state, '', location.pathname + location.hash);
    } catch {
      // storage is blocked: the app is open all the same
    }
  },

  /** Goes at once when nothing is saved in either store. */
  async early() {
    if (!this.visitor()) return;
    try {
      const databases = await indexedDB.databases?.();
      if (!databases || databases.some(({ name }) => name === 'fmf-program')) return;
      const hasSaved = Object.keys(localStorage).some(key => key.startsWith('fmf-'));
      if (!hasSaved && !window.fmfStarted) this.go();
    } catch {
      // start() decides
    }
  },
};

Gate.early();
