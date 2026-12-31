import { daysSince, fmtDate, today } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { HOUR_MS } from '../../lib/time.js';
import { pickup, SESS } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { render } from '../../ui/router.js';
import { testForm } from '../progress/test-sheets.js';
import { weighSheet } from '../progress/weigh-in-sheet.js';
import { exportData } from '../settings/backup.js';
import { backupDue, backupReason } from '../shared/backup-reminder.js';
import { installBanner } from '../shared/install.js';
/* The reminder on Train, under today's session: no test results yet, a backup, or a weigh-in. One at a time, and hiding one keeps
   the next one quiet for a few hours, so they never queue up. */

const QUIET_MS = 3 * HOUR_MS;
const QUIET_KEY = 'fmf-quiet'; // kept on this phone, so closing the app doesn't bring the next one up early

/** Until when no reminder shows. */
let quietUntil = savedQuiet();

/** Until when the reminders are quiet. A time too far ahead is not one we wrote, so it counts as none. */
function savedQuiet() {
  try {
    const until = +localStorage.getItem(QUIET_KEY);
    return until <= Date.now() + QUIET_MS ? until || 0 : 0;
  } catch {
    return 0;
  }
}

/** Shows no reminder for a while. */
function beQuiet() {
  quietUntil = Date.now() + QUIET_MS;
  try {
    localStorage.setItem(QUIET_KEY, String(quietUntil));
  } catch {
    // storage is blocked: quiet until the app closes
  }
}

/** The weights come from the user's tests. The On-Ramp needs none, and in the Entry Week the tests are today's session. */
function needsTests() {
  const { assessDismissed, start } = state.settings;
  if (assessDismissed || start === 'onramp') return false;
  if (state.tests.length || state.combine.length) return false;
  const next = pickup();
  return !next || !['entry', 'onramp'].includes(SESS[next].track);
}

/** The day of the last weigh-in, or ''. */
const lastWeighDay = () =>
  state.body.reduce((latest, { date }) => (date > latest ? date : latest), '');

/** True when the last weigh-in is too long ago. */
function needsWeighIn() {
  const { remindWeigh, remindWeighDays } = state.settings;
  return remindWeigh && daysSince(lastWeighDay()) >= remindWeighDays;
}

/**
 * @typedef {object} Reminder
 * @property {string} key what settings.nudged remembers it by
 * @property {() => boolean} isDue
 * @property {string} title
 * @property {() => string} detail
 * @property {string} button
 * @property {() => void} act what the button does
 * @property {string} hide what the ✕ does, for screen readers
 * @property {() => void} [dismiss] the ✕ hides it for good; without this, until tomorrow
 */

/** @type {Reminder[]} the most important first */
const REMINDERS = [
  {
    key: 'assess',
    isDue: needsTests,
    title: 'No test results yet',
    /** Why the tests matter. */
    detail: () => 'Your weights are worked out from them.',
    button: 'Log a test',
    /** Opens the test form. */
    act: () => testForm(),
    hide: "Dismiss: I won't be reminded again",
    /** Closed for good, not only for today. */
    dismiss: () => {
      state.settings.assessDismissed = true;
      toast('Got it. Log tests any time with the ＋ button.');
    },
  },
  {
    key: 'backup',
    isDue: backupDue,
    title: 'Back up your training',
    /** Why it is time for a backup. */
    detail: () => (state.settings.lastBackup ? backupReason() : 'It lives only on this phone.'),
    button: 'Back up',
    /** Makes the backup. */
    act: () => exportData(),
    hide: 'Hide until tomorrow',
  },
  {
    key: 'weigh',
    isDue: needsWeighIn,
    title: 'Weigh-in due',
    /** When the last weigh-in was, or why it matters. */
    detail: () =>
      lastWeighDay()
        ? `Last one ${fmtDate(lastWeighDay())}.`
        : 'Some of your weights are worked out from it.',
    button: 'Weigh in',
    /** Opens the weigh-in form. */
    act: () => weighSheet(),
    hide: 'Hide until tomorrow',
  },
];

/** The reminders to show now. A new user, the sample and anything closed today get none. */
function dueReminders() {
  const { welcomed, sample: isSample, nudged } = state.settings;
  if (!welcomed || isSample) return [];
  return REMINDERS.filter(({ key, isDue }) => nudged[key] !== today() && isDue());
}

/** The one reminder that shows on Train, as HTML: the first that is due, else the install tip, else nothing. */
export function reminder() {
  if (Date.now() < quietUntil) return '';
  const [due] = dueReminders();
  if (!due) return installBanner();
  return `<div class="nudge" data-k="${due.key}"><div class="t"><b>${due.title}</b><span>${due.detail()}</span></div><button class="btn small" data-act>${due.button}</button><button class="x" data-hide aria-label="${due.hide}">✕</button></div>`;
}

/** @param {Reminder} reminder */
function hideReminder({ key, dismiss }) {
  beQuiet();
  if (dismiss) dismiss();
  else state.settings.nudged[key] = today();
  save();
  render();
}

/** Makes the buttons of the reminder work. */
export function wireReminder() {
  const box = $('.nudge');
  if (!box) return;
  const shown = REMINDERS.find(({ key }) => key === box.dataset.k);
  $('[data-hide]', box).addEventListener('click', () => hideReminder(shown));
  $('[data-act]', box).addEventListener('click', shown.act);
}
