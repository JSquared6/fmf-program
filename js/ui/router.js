import { $, $$, paint } from '../lib/dom.js';
import { own } from '../lib/objects.js';
import { hasData } from '../storage/persist.js';
import { state } from '../store/state.js';
import { HOME, navTrail, normHash, replaceHere, stampTrail } from './nav-trail.js';
import { closeSheet } from './sheet.js';

/* The router: turns the address (#name/arg/arg) into a screen. It knows nothing about particular screens: js/app/screens.js
   hands it the list. Go to a screen only with go() or a plain #link, so Back stays right:
   - Going to a screen already behind us steps back to it, so Back never bounces between two screens.
   - Stepping from session to session swaps the screen: Back leaves for where you came from. */

/** The screen on show. */
export let route = { name: 'train', args: [] };

/**
 * A screen of the app.
 * @typedef {object} Screen
 * @property {string} name what the ← button and the page title call it
 * @property {string} tab which tab lights up
 * @property {(...args: string[]) => string} view its HTML, from the parts of the address after its name: #lib/gut/0/2 calls
 *   view('gut', '0', '2')
 * @property {(...args: string[]) => void} [wire] adds the event listeners once that HTML is on the page
 * @property {(args: string[]) => boolean} [isValid] says no to an address that leads nowhere: Train opens instead. Left out,
 *   any address is fine
 * @property {(args: string[]) => string|false} [nameFor] a more exact name for the ← button, or nothing for `name`
 */

/** @type {Record<string, Screen>} */
let screens = {};

/** What happens when a screen can't be drawn. app/ puts the error page here. */
let onScreenError = error => {
  throw error;
};

const beforeScreenHooks = [],
  afterScreenHooks = [];

/** Gives the router its screens, and what to show when one of them fails. */
export function registerScreens(list, showError) {
  screens = list;
  onScreenError = showError;
}

/** Runs `hook(route)` each time a screen is about to be drawn: the place to stop what the last screen left running. */
export function beforeScreen(hook) {
  beforeScreenHooks.push(hook);
}

/** Runs `hook(route)` after each screen is drawn and wired. */
export function afterScreen(hook) {
  afterScreenHooks.push(hook);
}

/** What the ← button calls the screen at an address. */
function screenName(hash) {
  const [name, ...args] = normHash(hash).slice(1).split('/');
  if (!own(screens, name)) return 'Back';
  const screen = screens[name];
  return screen.nameFor?.(args) || screen.name;
}

/** Points each ← button at the screen we came from, and names it. */
function wireBack(root) {
  if (navTrail.at < 1) return;
  const previous = navTrail.screens[navTrail.at - 1],
    name = screenName(previous);
  $$('[data-back]', root).forEach(button => {
    button.dataset.back = previous;
    if (button.classList.contains('m0')) button.setAttribute('aria-label', `Back to ${name}`);
    else button.textContent = `← ${name}`;
  });
}

// Long lists keep their scroll position when reopened; any screen keeps it when you come Back to it.
const KEEPS_SCROLL = /^#(progress|tests|ex|map|lib\/[a-z]+|progress\/(tests|prs|runs|insights))$/;

const scrollPositions = new Map();

// Screens of one kind: moving between two of them swaps the screen instead of adding a step to Back.
const SWAPS = [/^#s\//];

const STEP_BUSY_MS = 500; // a step back takes a moment: a second tap inside this time is a double tap

/** The step under way between a tap and the browser's hashchange event. */
const step = { startedAt: 0, thenGoTo: null, isBounce: false, isSwap: false };

let lastHash = normHash(location.hash);

/** Moves through the browser's history, and notes that we did it. */
function stepHistory(count) {
  step.startedAt = Date.now();
  history.go(count);
}

/** Goes to a screen by its address, for example go('#s/c1-0-0'). */
export function go(hash) {
  hash = normHash(hash);
  const here = normHash(location.hash);
  if (step.startedAt && Date.now() - step.startedAt < STEP_BUSY_MS) return;
  if (here === hash) return render();
  // leaving the welcome screens: they don't stay behind Back
  if (route.name === 'welcome' && !/^#welcome/.test(hash) && navTrail.at > 0) {
    if (hash !== HOME) step.thenGoTo = hash;
    return stepHistory(-navTrail.at);
  }
  const behind = navTrail.screens.lastIndexOf(hash, navTrail.at - 1);
  if (navTrail.at > 0 && behind >= 0) return stepHistory(behind - navTrail.at);
  if (navTrail.at > 0 && SWAPS.some(kind => kind.test(here) && kind.test(hash))) {
    step.isSwap = true;
    location.replace(hash);
    return;
  }
  location.hash = hash;
}

/** Shows Train at the current place in the trail, for an address that leads nowhere. */
export function replaceWithTrain() {
  replaceHere(HOME);
  lastHash = HOME;
}

/** Reads the address into { name, args }. Addresses that lead nowhere (old bookmarks, typos, hostile links) give Train. */
function readRoute() {
  let parts;
  try {
    parts = (location.hash.slice(1) || 'train').split('/').map(decodeURIComponent);
  } catch {
    parts = ['train']; // a broken % code in the address
  }
  // Body lived under Fuel until v1.30.0: its old address still opens it
  if (parts[0] === 'food' && parts[1] === 'body') {
    parts = ['body'];
    replaceHere('#body');
    lastHash = '#body';
  }
  const [name, ...args] = parts;
  // first run: the welcome screen, unless they followed a link into a specific screen
  if (!state.settings.welcomed && !hasData() && ['train', ''].includes(name))
    return { name: 'welcome', args: [] };
  const screen = own(screens, name) ? screens[name] : null;
  if (screen && (!screen.isValid || screen.isValid(args))) return { name, args };
  replaceWithTrain();
  return { name: 'train', args: [] };
}

/** Marks the open tab. */
function markTab(tab) {
  $$('.tabbar a').forEach(link =>
    link.dataset.tab === tab
      ? link.setAttribute('aria-current', 'page')
      : link.removeAttribute('aria-current'),
  );
}

/** Draws the screen the address names. Call it after a change that affects the whole screen. */
export function render() {
  route = readRoute();
  const screen = screens[route.name];
  markTab(screen.tab);
  beforeScreenHooks.forEach(hook => hook(route));
  // a fresh #view each time, so handlers from the last screen never stack up
  const old = $('#view'),
    view = old.cloneNode(false);
  old.replaceWith(view);
  try {
    const html = screen.view(...route.args) || '';
    const heading = /<h1[\s>]/.test(html) ? '' : `<h1 class="sr-only">${screen.name}</h1>`;
    view.innerHTML = heading + html;
    paint(view);
    wireBack(view);
    document.title = route.name === 'train' ? 'FMF Program' : `${screen.name} · FMF Program`;
    if (screen.wire) screen.wire(...route.args);
  } catch (error) {
    return onScreenError(error);
  }
  afterScreenHooks.forEach(hook => hook(route));
}

/** Moves our place in the trail to match the browser's, after any kind of step. */
function followHistory(here, place) {
  if (place != null) navTrail.at = place;
  else if (step.isSwap) {
    navTrail.screens[navTrail.at] = here;
    stampTrail();
  } else {
    navTrail.screens = [...navTrail.screens.slice(0, ++navTrail.at), here];
    stampTrail();
  }
  step.isSwap = false;
}

/** The place in the trail the browser's history entry says it is, or null for a new address. */
function placeInTrail(here) {
  const state = history.state;
  return Number.isInteger(state?.n) && navTrail.screens[state.n] === here ? state.n : null;
}

window.addEventListener('hashchange', () => {
  const here = normHash(location.hash),
    place = placeInTrail(here),
    isBack = place != null && place < navTrail.at;
  step.startedAt = 0;
  if (step.isBounce) {
    step.isBounce = false;
    if (here === lastHash) return;
  }
  // the phone's back with a sheet open closes the sheet and stays on the screen
  if (isBack && !step.thenGoTo && $('#sheet').open && place === navTrail.at - 1) {
    closeSheet();
    step.isBounce = true;
    history.go(1);
    return;
  }
  followHistory(here, place);
  if (step.thenGoTo) {
    const next = step.thenGoTo;
    step.thenGoTo = null;
    route = { name: 'train', args: [] };
    lastHash = here;
    location.hash = next;
    return;
  }
  scrollPositions.set(lastHash, window.scrollY || 0);
  lastHash = here;
  closeSheet();
  render();
  // keyboard and screen reader users start at the top of the new screen, not on the button that is gone
  if (!$('#sheet').open) $('#view').focus({ preventScroll: true });
  window.scrollTo(0, isBack || KEEPS_SCROLL.test(here) ? scrollPositions.get(here) || 0 : 0);
});

addEventListener('popstate', () => {
  const here = normHash(location.hash),
    state = history.state,
    isGuard = !!state?.guard;
  // back on the first screen, with the spare entry from sheetGuard() used up: close the sheet
  if (navTrail.at === 0 && $('#sheet').open && !isGuard && here === navTrail.screens[0])
    closeSheet();
  // Back between two entries with the same address fires no hashchange, so our place moves here. Without this, a later
  // step back to the start went one page too far and left the app (v1.19.0).
  const place = placeInTrail(here);
  if (here === lastHash && !isGuard && place != null) navTrail.at = place;
});

/* The ← button of any screen. */
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-back]');
  if (button) go(button.dataset.back || HOME);
});

/* Every link to a screen goes through go(), so links follow the same rules as buttons. */
document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href^="#"]');
  if (
    !link ||
    event.defaultPrevented ||
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    link.target
  )
    return;
  event.preventDefault();
  go(link.getAttribute('href'));
});

/* Exercise and flow names inside a sentence are spans, so they wrap: Enter and Space open them, like a button. */
document.addEventListener('keydown', event => {
  const isPress = event.key === 'Enter' || event.key === ' ';
  if (isPress && event.target.matches?.('span.ex-link')) {
    event.preventDefault();
    event.target.click();
  }
});
