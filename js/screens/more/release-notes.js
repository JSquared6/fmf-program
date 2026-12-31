import { OLDER_RELEASES } from './release-notes-older.js';

/**
 * What one version changed, in the user's words.
 * @typedef {object} Release
 * @property {string} version
 * @property {{ icon: string, title: string, text: string }[]} items up to 4, each one short sentence. icon: a name in NEWS_ICONS
 *   (whats-new.js)
 * @property {import('../welcome/tour-steps.js').TourStep[]} [tour] when controls moved or were added: up to 5 tips that point at
 *   real controls. A tip whose control isn't on the screen is skipped
 * @property {string} [screen] where the tour runs, such as '#progress'. '#train' when left out
 */

/** Newest first: a new release goes at the top. @type {Release[]} */
export const WHATS_NEW = [
  {
    version: '1.33.2',
    items: [
      {
        icon: 'plus',
        title: 'Tidier behind the scenes',
        text: 'The code is easier to look after. Every workout and picture is the same.',
      },
    ],
  },
  {
    version: '1.33.1',
    items: [
      {
        icon: 'plus',
        title: 'Nothing new to learn',
        text: 'This update only adds explanations inside the code. The app works the same.',
      },
    ],
  },
  {
    version: '1.33.0',
    items: [
      {
        icon: 'move',
        title: 'Kilograms always match',
        text: 'The weight a set asks for and the weight in its box are now always the same number.',
      },
    ],
  },
  {
    version: '1.32.1',
    items: [
      {
        icon: 'move',
        title: 'The next set stays in sight',
        text: 'Start a new block while you rest and its first set is no longer behind the big button.',
      },
    ],
  },
  {
    version: '1.32.0',
    items: [
      {
        icon: 'save',
        title: 'Typed sets are not lost',
        text: 'Forget a check mark and the app asks if it should count those sets before you move on or finish.',
      },
      {
        icon: 'bolt',
        title: 'No waiting on the rest timer',
        text: 'The big button stays on screen while you rest, and the last set of a workout starts no rest.',
      },
      {
        icon: 'move',
        title: 'The Combine clock stays in view',
        text: 'The time and the event stay at the top while you type your scores.',
      },
    ],
  },
  {
    version: '1.31.0',
    items: [
      {
        icon: 'plus',
        title: 'A calmer Log button',
        text: 'Log now matches the other tabs at the bottom. Its pop-up lists three things to log, with the stopwatch and the Combine below.',
      },
    ],
  },
  {
    version: '1.30.0',
    screen: '#progress',
    items: [
      {
        icon: 'meal',
        title: 'Food has its own app',
        text: 'Fuel is gone from here. Log meals in the FMF Calorie Counter: the button is under More.',
      },
      {
        icon: 'meter',
        title: 'Body moved to Progress',
        text: 'Your weight, waist and height, with every weigh-in you logged. You can still weigh in from ＋.',
      },
      {
        icon: 'save',
        title: 'Your old meals are kept',
        text: 'They no longer show here, but they stay on this phone and in your backups.',
      },
    ],
    tour: [
      {
        target: '.prog-menu a[href="#body"]',
        title: 'Body',
        text: 'Your weight trend, waist and height are here now.',
      },
      {
        target: '#quickBtn',
        title: 'Weigh in from anywhere',
        text: 'Tap <b>＋</b>, then <b>Weigh in</b>.',
      },
      {
        target: '.tabbar [data-tab="more"]',
        title: 'Log food',
        text: 'The <b>FMF Calorie Counter</b> button is under <b>More</b>.',
      },
    ],
  },
  {
    version: '1.29.0',
    items: [
      {
        icon: 'move',
        title: 'Manuals beside the book',
        text: 'Gym manuals moved to the bottom of More, next to the book downloads.',
      },
    ],
  },
  {
    version: '1.28.0',
    items: [
      {
        icon: 'save',
        title: 'New book and gym manuals',
        text: 'Both now match the new Hypertrophy cycle. Download them again under More to replace the old copies.',
      },
    ],
  },
  {
    version: '1.27.0',
    items: [
      {
        icon: 'bolt',
        title: 'The new Hypertrophy cycle',
        text: 'All seven weeks are rebuilt: more volume, heavier arm days, and back work with the deadlift on Friday.',
      },
      {
        icon: 'meter',
        title: 'More weights worked out for you',
        text: 'Leg press, hack squat, RDLs and arm work now show a weight from your maxes or your bodyweight.',
      },
      {
        icon: 'move',
        title: 'An optional easy run',
        text: 'Monday, Tuesday, Thursday and Friday end with one. Skip it and the workout still counts as finished.',
      },
      {
        icon: 'save',
        title: 'Your log is safe',
        text: 'Workouts you already logged keep showing what you did.',
      },
    ],
  },
  {
    version: '1.26.0',
    items: [
      {
        icon: 'plus',
        title: 'Send a friend the link',
        text: 'New people who open it now see what the program is first, with the test, sample weeks, the book and the manuals. Your app opens as before.',
      },
    ],
  },
  {
    version: '1.25.0',
    items: [
      {
        icon: 'bolt',
        title: 'Rounder and lighter',
        text: 'Corners are rounded, and the bars and pop-ups let the screen behind show through. Nothing moved.',
      },
    ],
  },
  {
    version: '1.24.0',
    items: [
      {
        icon: 'meter',
        title: 'How do you feel today?',
        text: 'An optional question before each workout. Worn out keeps your weights and cuts about a third of the work. Skip it and nothing changes.',
      },
      {
        icon: 'bolt',
        title: 'Records stand out',
        text: 'Beat a lift or a test and a banner shows the new number and the old one. Finishing a workout shows your week.',
      },
    ],
  },
  {
    version: '1.23.1',
    items: [
      {
        icon: 'bolt',
        title: 'A new icon',
        text: 'The icon and opening screen now match the app. On Android, look for Review app update in the ⋮ menu.',
      },
    ],
  },
  ...OLDER_RELEASES,
];
