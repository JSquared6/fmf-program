import { APP_VERSION } from '../../config.js';
import { $, esc } from '../../lib/dom.js';
import { wholeNumberIn } from '../../lib/numbers.js';
import { own } from '../../lib/objects.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { go } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';
import { workoutActive } from '../shared/workout-active.js';
import { startTour } from '../welcome/tour.js';
import { WHATS_NEW } from './release-notes.js';
/* "What's new" after an update: a sheet at the first launch, a short tour when controls moved, and the full list under
   More → Program Info. The texts are in release-notes.js. */

const NEWS_ICONS = {
  save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  meter:
    '<path d="M4 20V14M10 20V9M16 20V12M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  meal: '<path d="M7 3v8a3 3 0 0 0 3 3v7M10 3v6M4 3v6a3 3 0 0 0 3 3M17 21V3c-2 1-3 4-3 8h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  move: '<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};

const ITEMS_SHOWN = 6; // in the sheet
const TOUR_STEPS = 5;
const SCREEN_OPENS_MS = 500;
const VERSION_PARTS = 3;

/** The picture next to one piece of news. */
const newsIcon = name =>
  `<span class="wn-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${own(NEWS_ICONS, name) ? NEWS_ICONS[name] : NEWS_ICONS.plus}</svg></span>`;

/** The list of what a version brought. */
const newsItems = items =>
  items
    .map(
      ({ icon, title, text }) =>
        `<li>${newsIcon(icon)}<div><b>${esc(title)}</b><span>${esc(text)}</span></div></li>`,
    )
    .join('');

/** Compares version numbers part by part, so 1.10.0 is newer than 1.9.2. @returns {number} above 0 when `one` is newer */
function compareVersions(one, other) {
  /** A version's numbers, so that 1.10 counts as newer than 1.9. */
  const partsOf = version =>
    String(version)
      .split('.')
      .map(part => wholeNumberIn(part) || 0);
  const [mine, others] = [partsOf(one), partsOf(other)];
  for (let i = 0; i < VERSION_PARTS; i++) {
    const difference = (mine[i] || 0) - (others[i] || 0);
    if (difference) return difference;
  }
  return 0;
}

/** Every version up to the one that runs, newest first. */
const releases = () =>
  WHATS_NEW.filter(({ version }) => compareVersions(version, APP_VERSION) <= 0).sort((a, b) =>
    compareVersions(b.version, a.version),
  );

/** True when the version has a tour. */
const hasTour = ({ tour }) => !!tour?.length;

/** Called once at each launch, after the opening animation. @returns {boolean} true when the sheet is showing */
export function maybeWhatsNew() {
  const { settings } = state;
  const { lastSeenVersion: lastSeen, welcomed, guideSeen } = settings;
  /** Notes that this version's news was seen, so it opens once. */
  const rememberVersion = () => {
    if (settings.lastSeenVersion === APP_VERSION) return;
    settings.lastSeenVersion = APP_VERSION;
    save();
  };
  const isNewUser = !lastSeen || !(welcomed || guideSeen);
  if (isNewUser) {
    rememberVersion(); // nothing changed for them
    return false;
  }
  if (compareVersions(APP_VERSION, lastSeen) <= 0) return false;
  if (workoutActive()) return false; // it waits for the next quiet launch
  rememberVersion();
  const unseen = releases().filter(({ version }) => compareVersions(version, lastSeen) > 0);
  if (!unseen.some(release => release.items.length)) return false;
  whatsNewSheet(unseen);
  return true;
}

/** The sheet with the news of every version the user hasn't seen. */
function whatsNewSheet(unseen) {
  const items = unseen.flatMap(release => release.items).slice(0, ITEMS_SHOWN);
  const withTour = unseen.filter(
    release => hasTour(release) && !state.settings.toursSeen[release.version],
  );
  const buttons = withTour.length
    ? '<button class="btn primary wide" id="wnTour">Show me around (30 seconds)</button><button class="btn wide" data-close>Got it</button>'
    : '<button class="btn primary wide" data-close>Got it</button>';
  sheet(`<div class="wn"><p class="eyebrow m0">Updated to version ${esc(APP_VERSION)}</p><h2 class="wn-h">What's new</h2>
    <p class="muted m0">Your logs, tests and settings are all still here.</p>
    <ul class="wn-list">${newsItems(items)}</ul>
    <div class="wn-btns">${buttons}</div></div>`);
  $('#wnTour')?.addEventListener('click', () => {
    closeSheet();
    runNewsTour(withTour);
  });
}

/**
 * The tours of one or more versions as a single short one, on the screen of the first. It runs once: however it ends (finished,
 * skipped or left), those versions count as seen.
 */
function runNewsTour(versions) {
  const steps = versions.flatMap(release => release.tour).slice(0, TOUR_STEPS);
  const address = versions[0].screen || '#train';
  /** Notes that these versions' tours were seen, so they are not offered again. */
  const markSeen = () => {
    for (const { version } of versions) state.settings.toursSeen[version] = true;
    save();
  };
  /** Starts the tour. When nothing on the screen can be pointed at, it counts as seen. */
  const begin = () => {
    if (!startTour('whatsnew', steps, markSeen)) markSeen();
  };
  if (location.hash === address) begin();
  else {
    go(address);
    setTimeout(begin, SCREEN_OPENS_MS);
  }
}

/** One version on the page with all releases. */
const releaseCard = release =>
  `<div class="card stack mt10"><b>Version ${esc(release.version)}</b><ul class="wn-list">${newsItems(release.items)}</ul>
      ${hasTour(release) ? `<button class="linkbtn" data-replay="${esc(release.version)}">Replay tour</button>` : ''}</div>`;

/** #info/new: every update. */
export const viewWhatsNew = () =>
  `<button class="back" data-back="#more/info">← Program Info</button><div class="cyc-head"><h2>What's New</h2><p>Every update, newest first.</p></div>
    ${releases().map(releaseCard).join('')}`;

/** Makes the "Replay tour" buttons of #info/new work. */
export function wireWhatsNew() {
  $('#view').addEventListener('click', event => {
    const version = event.target.closest('[data-replay]')?.dataset.replay;
    if (version) runNewsTour([WHATS_NEW.find(release => release.version === version)]);
  });
}
