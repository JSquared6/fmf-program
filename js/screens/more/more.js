import { APP_VERSION, CALORIE_APP } from '../../config.js';
import { isStandalone } from '../../device/platform.js';
import { $, esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { bookButtons } from './book.js';
import { viewManuals } from './manuals.js';
import { share } from './share.js';
import { deferredInstall, firstTip, forgetInstall } from '../shared/install.js';
import { state } from '../../store/state.js';
import { go, render } from '../../ui/router.js';

// More is a menu of sections, like a phone's Settings: tap a section to see what's in it.
const libCount = d => d.groups.reduce((a, g) => a + g.items.length, 0);

export const MORE_SECTIONS = {
  workouts: {
    title: 'Additional Workouts',
    sub: 'Travel, extra work, and Gut Checks',
    ico: 'dumbbell',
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
        c: 'var(--khaki)',
        when: 'The scheduled ones come up in your Transition Weeks. The others are yours any time.',
      },
    ],
  },
  learn: {
    title: 'Learn the Movements',
    sub: 'Exercise guide, flows, substitutions',
    ico: 'book',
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
    ico: 'info',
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
  manuals: { title: 'Gym Manuals', view: () => viewManuals() }, // opened from the book buttons at the bottom of More, not from the menu
};

const ICO = {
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

const ico = k =>
  `<span class="mico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO[k]}</svg></span>`;

export function viewMore(sec) {
  const S2 = own(MORE_SECTIONS, sec) ? MORE_SECTIONS[sec] : null;
  if (S2 && S2.view) return S2.view();
  if (S2)
    return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>${esc(S2.title)}</h2></div>
    <div class="list mlist">${S2.items()
      .map(
        it =>
          `<a class="li" href="${it.href}"><div class="t"><b>${esc(it.title)}</b><span>${esc(it.sub)}</span>${it.when ? `<small class="when">${esc(it.when)}</small>` : ''}</div><span class="chev">›</span></a>`,
      )
      .join('')}</div>`;
  const P = state.profile,
    who = P.preferred || [P.first, P.last].filter(Boolean).join(' ');
  return `<div class="page-h"><h1>More</h1></div><div class="list mlist">
    <a class="li" href="#settings/profile">${ico('me')}<div class="t"><b>${who ? esc(who) : 'Your profile'}</b><span>${who ? 'Name, birthday, gender, height' : 'Add your name and details (optional)'}</span></div><span class="chev">›</span></a></div>
  <div class="list mlist grouped">
    <a class="li" href="#my">${ico('build')}<div class="t"><b>My Workouts</b><span>${state.routines.length ? `${state.routines.length} saved · build, edit, and run your own` : 'Build your own from the exercise library'}</span></div><span class="chev">›</span></a>
    ${Object.entries(MORE_SECTIONS)
      .filter(([, x]) => !x.view)
      .map(
        ([k, x]) =>
          `<a class="li" href="#more/${k}">${ico(x.ico)}<div class="t"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></div><span class="chev">›</span></a>`,
      )
      .join('')}</div>
  <div class="list mlist grouped">
    <a class="li" href="#settings">${ico('gear')}<div class="t"><b>Settings &amp; Backup</b><span>Units, theme, reminders, backup, start over</span></div><span class="chev">›</span></a>
    <a class="li" id="mCalories" href="${CALORIE_APP}" target="_blank" rel="noopener">${ico('phone')}<div class="t"><b>Get the FMF Calorie Counter</b><span>Our free food app. Opens in a new window.</span></div><span class="chev" aria-hidden="true">↗</span></a>
    <button class="li" id="mShare">${ico('share')}<div class="t"><b>Share with a friend</b><span>A link and a QR code, free for them too</span></div><span class="chev">›</span></button></div>
  <div class="sec-h minor"><h2>Book and Gym Manuals</h2></div>${bookButtons()}
  <div class="minor-links">
    ${isStandalone() ? '' : deferredInstall ? '<button class="linkbtn" id="mInstall">Install on this phone</button>' : '<button class="linkbtn" id="mTip">How to save it as an app</button>'}
  </div>
  <p class="muted fine">${esc(TY.title)} · ${esc(TY.author)} · App ${APP_VERSION}. Everything you log stays on this phone.</p>`;
}

export const wireMore = () => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  const tp = $('#mTip');
  if (tp) tp.addEventListener('click', () => firstTip(true));
  const sh = $('#mShare');
  if (sh) sh.addEventListener('click', share);
  const i = $('#mInstall');
  if (i)
    i.addEventListener('click', async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      try {
        await deferredInstall.userChoice;
      } catch (e) {}
      forgetInstall();
      render();
    });
};
