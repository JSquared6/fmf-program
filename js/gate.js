/* FMF Program · First visit in a browser (v1.26.0): opens the welcome page (welcome/) before the app.
   Loads first, so a new visitor doesn't wait for the program data. Everyone else goes straight to the app: the home screen
   app, anyone with saved data, a link into a screen (#s/…), and "?app", which is how the welcome page opens the app.
   It never touches saved data. When it can't tell whether there is saved data, start() in js/main.js decides after reading it. */
'use strict';
const Gate = {
  // Could this visit get the welcome page? Says nothing about saved data.
  visitor() {
    try {
      if (
        matchMedia('(display-mode: standalone)').matches ||
        navigator.standalone === true ||
        window.top !== window.self
      )
        return false;
      if (!/^https?:$/.test(location.protocol) || !navigator.onLine) return false;
      if (
        !['', '#', '#train'].includes(location.hash) ||
        new URLSearchParams(location.search).has('app')
      )
        return false;
      // once per tab, so a missing page or a lost signal can never send someone back and forth. fmf-notip: automated tests only
      return !sessionStorage.getItem('fmf-gate') && !localStorage.getItem('fmf-notip');
    } catch (e) {
      return false;
    } // storage is blocked: open the app
  },
  go() {
    try {
      sessionStorage.setItem('fmf-gate', '1');
    } catch (e) {
      return false;
    }
    location.replace('welcome/');
    return true;
  },
  // After start() has read the data: has this person saved anything of their own? Opening the app once doesn't count.
  // Without the database (blocked, or too slow to open) there may be records we can't see, so that counts as yes.
  hasStarted(s) {
    if (
      !DB.db ||
      s.settings.welcomed ||
      hasData() ||
      entryCount() ||
      s.routines.length ||
      s.runs.length
    )
      return true;
    if ([s.libDone, s.notes].some(o => Object.keys(o).length)) return true;
    const own = x =>
      JSON.stringify({ ...x.settings, splashSeen: true, lastSeenVersion: '' }) +
      JSON.stringify([x.goals, x.profile]);
    return own(s) !== own(hydrate(null));
  },
  // "?app": this person has seen the welcome page and chose the app. Stay there on a reload too, then tidy the address.
  chose() {
    if (!new URLSearchParams(location.search).has('app')) return;
    try {
      sessionStorage.setItem('fmf-gate', '1');
      history.replaceState(history.state, '', location.pathname + location.hash);
    } catch (e) {}
  },
  // Nothing saved in either store: go now.
  async early() {
    if (!this.visitor()) return;
    try {
      if (!indexedDB.databases || (await indexedDB.databases()).some(d => d.name === 'fmf-program'))
        return;
      if (!Object.keys(localStorage).some(k => k.startsWith('fmf-')) && !window.fmfStarted)
        this.go();
    } catch (e) {}
  },
};
Gate.early();
