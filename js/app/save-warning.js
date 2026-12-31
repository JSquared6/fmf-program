import { $ } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { exportData } from '../screens/settings/backup.js';
import { onSaveStatus } from '../storage/save-status.js';
import { updSync } from './updates.js';

/* When saving fails or the phone is nearly full: a warning in plain words, with a backup button. storage/save-status.js decides
   the level: 'low' (almost full), 'full' or 'failed'. */

const MESSAGES = {
  failed:
    "Your latest changes couldn't be saved on this phone. Save a backup now so nothing is lost.",
  full: "This phone is out of space, so your latest changes couldn't be saved. Save a backup now, then free up some space.",
  low: 'This phone is almost out of space for app data. Save a backup to be safe.',
};

let shownLevel = '';
let dismissedLevel = '';

/** Shows or hides the banner that says saving fails. */
function setHidden(isHidden) {
  const banner = $('#saveWarn');
  if (banner) banner.hidden = isHidden;
  updSync(); // the update banner waits while this one shows
}

/** Shows the banner for one kind of trouble, unless the user closed it or a worse one is up. */
function warn(level) {
  const isUrgent = level !== 'low';
  const showsWorse = shownLevel && shownLevel !== 'low' && !isUrgent;
  if (dismissedLevel === level || showsWorse) return;
  shownLevel = level;
  $('#saveWarnT').textContent = MESSAGES[level];
  $('#saveWarn').classList.toggle('urgent', isUrgent);
  setHidden(false);
}

/** Takes the banner away once a save works again, and says so after an urgent one. */
function clearWarning() {
  if (!shownLevel) return;
  const wasUrgent = shownLevel !== 'low';
  shownLevel = '';
  dismissedLevel = '';
  setHidden(true);
  if (wasUrgent) toast('Saving works again');
}

onSaveStatus(status => (status === 'ok' ? clearWarning() : warn(status)));

$('#saveWarn').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'saveWarnX') {
    dismissedLevel = shownLevel;
    setHidden(true);
  } else exportData(); // made from what's in memory, so it works even when nothing can be saved
});
