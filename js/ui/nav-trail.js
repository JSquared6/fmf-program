/* The trail of screens: Back always goes to the screen you were just on. navTrail.screens is this visit's list of addresses and navTrail.at is where we are in it. It mirrors the browser's
   history (each history entry's state holds its place, n), so the ← button on a screen and the phone's own back button or
   swipe do the same thing. Train is always at the bottom of the trail. */

/** The address of Train. */
export const HOME = '#train';

/** The address with an empty one read as Train. */
export const normHash = hash => (hash && hash !== '#' ? hash : HOME);

const NAV_KEY = 'fmf-nav';

/** This visit's addresses, and our place in them. */
export const navTrail = { screens: [normHash(location.hash)], at: 0 };

/** Keeps the trail for a reload of this tab. */
function saveTrail() {
  try {
    sessionStorage.setItem(NAV_KEY, JSON.stringify(navTrail.screens));
  } catch {
    // storage is blocked: the trail lasts until a reload
  }
}

/** Writes our place in the trail on the browser's current history entry. */
export function stampTrail() {
  try {
    history.replaceState({ n: navTrail.at }, '');
  } catch {
    // too many calls in a row (Safari): the next one catches up
  }
  saveTrail();
}

/** Shows another address for the current screen, without adding a step to Back. */
export function replaceHere(hash) {
  history.replaceState({ n: navTrail.at }, '', hash);
  navTrail.screens[navTrail.at] = hash;
  saveTrail();
}

/** The trail saved before a reload, when it still matches where the browser is. */
function savedTrail(here) {
  const place = history.state?.n;
  if (!Number.isInteger(place)) return null;
  try {
    const screens = JSON.parse(sessionStorage.getItem(NAV_KEY));
    const isTrail =
      Array.isArray(screens) && screens.every(hash => typeof hash === 'string' && hash[0] === '#');
    return isTrail && screens[place] === here ? { screens, at: place } : null;
  } catch {
    return null;
  }
}

/** Called once at start-up: picks up the trail after a reload, or starts one with Train at the bottom. */
export function startTrail() {
  const here = normHash(location.hash);
  const saved = savedTrail(here);
  if (saved) {
    Object.assign(navTrail, saved);
    return;
  }
  Object.assign(navTrail, { screens: [HOME], at: 0 });
  if (here === HOME) {
    stampTrail();
    return;
  }
  // opened straight on another screen: put Train underneath it, so Back has somewhere to go
  try {
    history.replaceState({ n: 0 }, '', HOME);
    history.pushState({ n: 1 }, '', here);
    Object.assign(navTrail, { screens: [HOME, here], at: 1 });
  } catch {
    navTrail.screens = [here];
  }
  saveTrail();
}

/**
 * On the first screen there is nothing behind us, so the phone's back would leave the app with a sheet still open.
 * One spare history entry for that screen takes the back press instead, and the router closes the sheet.
 */
export function sheetGuard() {
  if (navTrail.at === 0 && !history.state?.guard) {
    try {
      history.pushState({ n: 0, guard: 1 }, '');
    } catch {
      // no guard: back leaves the app, as it would without one
    }
  }
}
