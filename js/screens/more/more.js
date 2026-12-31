import { APP_VERSION, CALORIE_APP } from '../../config.js';
import { isStandalone } from '../../device/platform.js';
import { $, esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { state } from '../../store/state.js';
import { render } from '../../ui/router.js';
import { askInstall, canInstall, firstTip } from '../shared/install.js';
import { bookButtons } from './book.js';
import { viewManuals } from './manuals.js';
import { share } from './share.js';
/* #more: a menu of sections, like a phone's Settings. #more/<section> shows what's in one. */

/** How many workouts a library holds. */
const libCount = library => library.groups.reduce((count, group) => count + group.items.length, 0);

/**
 * The sections, by the name in their address. `items` are links with a title, a line under it and maybe when to use them. A
 * section with a `view` draws itself, and is not in the menu.
 */
export const MORE_SECTIONS = {
  workouts: {
    title: 'Additional Workouts',
    sub: 'Travel, extra work, and Gut Checks',
    icon: 'dumbbell',
    /** The workouts outside the program. */
    items: () => [
      {
        href: '#lib/hotel',
        title: 'Hotel WODs',
        sub: `Traveling? ${libCount(TY.hotel)} workouts for a hotel gym`,
        when: 'Away a few days: stay in the program. A week or more: pause and run these.',
      },
      {
        href: '#lib/wod',
        title: 'WOD Library',
        sub: `${libCount(TY.wods)} standalone workouts when you want more`,
        when: 'A rest week, an extra Saturday, or between programs. Never in place of a session.',
      },
      {
        href: '#lib/gut',
        title: 'Gut Checks',
        sub: `${libCount(TY.gut)} benchmarks: 7 in the program, 10 extra`,
        when: 'The scheduled ones come up in your Transition Weeks. The others are yours any time.',
      },
    ],
  },
  learn: {
    title: 'Learn the Movements',
    sub: 'Exercise guide, flows, substitutions',
    icon: 'book',
    /** The pages about movements. */
    items: () => [
      { href: '#ex', title: 'Exercise Guide', sub: 'How to do every movement in the program' },
      {
        href: '#flows',
        title: 'Mobility Flows',
        sub: '13 five-minute flows, 3 deep stretch flows',
      },
      { href: '#info/subs', title: 'Equipment Substitutions', sub: 'Same job, different tool' },
    ],
  },
  info: {
    title: 'Program Info',
    sub: 'How it works, tests, nutrition, glossary',
    icon: 'info',
    /** The pages about the program, and the book. */
    items: () => [
      {
        href: '#guide',
        title: 'How the program works',
        sub: 'On-Ramp or Entry Week, cycles, Transition Weeks',
      },
      {
        href: '#info/tests',
        title: 'Tests & Testing Calendar',
        sub: 'Protocols and when you test',
      },
      {
        href: '#info/nutrition',
        title: 'Nutrition Guide',
        sub: 'Calories, protein, rate of change',
      },
      { href: '#glossary', title: 'Glossary', sub: `${TY.glossary.length} terms` },
      {
        href: '#info/new',
        title: "What's new",
        sub: `What changed in each update. This is version ${APP_VERSION}.`,
      },
    ],
  },
  manuals: {
    title: 'Gym Manuals',

    /** A page of its own instead of a list. */
    view: () => viewManuals(),
  }, // opened from the book buttons at the bottom of More
};

const MENU_ICONS = {
  dumbbell:
    '<path d="M3 10h3v4H3zM18 10h3v4h-3zM6 7h3v10H6zM15 7h3v10h-3zM9 11h6v2H9z" fill="currentColor"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  me: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2"/>',
  gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  build:
    '<path d="M4 20h16M6 16l9-9 3 3-9 9H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  phone:
    '<path d="M7 2.5h10v19H7zM12 6v7M9 10.5l3 3 3-3M10.5 18h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  share:
    '<circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

/** What a menu row holds. @param {string} title safe HTML, like `detail` */
const rowContent = (icon, title, detail) =>
  `<span class="mico" aria-hidden="true"><svg viewBox="0 0 24 24">${MENU_ICONS[icon]}</svg></span><div class="t"><b>${title}</b><span>${detail}</span></div>`;

const chevron = '<span class="chev">›</span>';

/** One row of the More menu. */
const menuLink = (href, icon, title, detail) =>
  `<a class="li" href="${href}">${rowContent(icon, title, detail)}${chevron}</a>`;

/** A section's page: its title and its links. */
function sectionHTML({ title, items }) {
  const rows = items().map(
    item =>
      `<a class="li" href="${item.href}"><div class="t"><b>${esc(item.title)}</b><span>${esc(item.sub)}</span>${item.when ? `<small class="when">${esc(item.when)}</small>` : ''}</div>${chevron}</a>`,
  );
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>${esc(title)}</h2></div>
    <div class="list mlist">${rows.join('')}</div>`;
}

/** The profile's row, with the name if there is one. */
function profileLink() {
  const { preferred, first, last } = state.profile;
  const name = preferred || [first, last].filter(Boolean).join(' ');
  return name
    ? menuLink('#settings/profile', 'me', esc(name), 'Name, birthday, gender, height')
    : menuLink('#settings/profile', 'me', 'Your profile', 'Add your name and details (optional)');
}

/** The install button. Without the browser's own prompt it shows the steps, and in the installed app there is none. */
function installLink() {
  if (isStandalone()) return '';
  return canInstall()
    ? '<button class="linkbtn" id="mInstall">Install on this phone</button>'
    : '<button class="linkbtn" id="mTip">How to save it as an app</button>';
}

/** The whole More menu. */
function menuHTML() {
  const count = state.routines.length;
  const myWorkouts = count
    ? `${count} saved · build, edit, and run your own`
    : 'Build your own from the exercise library';
  const sections = Object.entries(MORE_SECTIONS)
    .filter(([, section]) => !section.view)
    .map(([key, { icon, title, sub }]) => menuLink(`#more/${key}`, icon, esc(title), esc(sub)));
  return `<div class="page-h"><h1>More</h1></div><div class="list mlist">
    ${profileLink()}</div>
  <div class="list mlist grouped">
    ${menuLink('#my', 'build', 'My Workouts', myWorkouts)}
    ${sections.join('')}</div>
  <div class="list mlist grouped">
    ${menuLink('#settings', 'gear', 'Settings &amp; Backup', 'Units, theme, reminders, backup, start over')}
    <a class="li" id="mCalories" href="${CALORIE_APP}" target="_blank" rel="noopener">${rowContent('phone', 'Get the FMF Calorie Counter', 'Our free food app. Opens in a new window.')}<span class="chev" aria-hidden="true">↗</span></a>
    <button class="li" id="mShare">${rowContent('share', 'Share with a friend', 'A link and a QR code, free for them too')}${chevron}</button></div>
  <div class="sec-h minor"><h2>Book and Gym Manuals</h2></div>${bookButtons()}
  <div class="minor-links">
    ${installLink()}
  </div>
  <p class="muted fine">${esc(TY.title)} · ${esc(TY.author)} · App ${APP_VERSION}. Everything you log stays on this phone.</p>`;
}

/** @param {string} [name] a key of MORE_SECTIONS; without it, the menu */
export function viewMore(name) {
  const section = own(MORE_SECTIONS, name) ? MORE_SECTIONS[name] : null;
  if (!section) return menuHTML();
  return section.view ? section.view() : sectionHTML(section);
}

/** Makes the buttons of More work. */
export function wireMore() {
  $('#mTip')?.addEventListener('click', () => firstTip(true));
  $('#mShare')?.addEventListener('click', share);
  $('#mInstall')?.addEventListener('click', async () => {
    await askInstall();
    render();
  });
}
