import { updSync } from './updates.js';
import { $ } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { exportData } from '../screens/settings/backup.js';
import { onSaveStatus } from '../storage/save-status.js';

/* ---------- saving trouble: a plain-words warning with a backup button (storage/save-status.js decides the level) ---------- */
const SaveWarn = {
  level: '',
  later: '',
  MSG: {
    failed:
      "Your latest changes couldn't be saved on this phone. Save a backup now so nothing is lost.",
    full: "This phone is out of space, so your latest changes couldn't be saved. Save a backup now, then free up some space.",
    low: 'This phone is almost out of space for app data. Save a backup to be safe.',
  },
  show(level) {
    const urgent = level !== 'low';
    if (SaveWarn.later === level || (SaveWarn.level && SaveWarn.level !== 'low' && !urgent)) return; // dismissed, or already showing something worse
    SaveWarn.level = level;
    const el = $('#saveWarn');
    if (!el) return;
    $('#saveWarnT').textContent = SaveWarn.MSG[level];
    el.classList.toggle('urgent', urgent);
    el.hidden = false;
    updSync();
  },
  ok() {
    if (!SaveWarn.level) return;
    const was = SaveWarn.level;
    SaveWarn.level = '';
    SaveWarn.later = '';
    const el = $('#saveWarn');
    if (el) el.hidden = true;
    updSync();
    if (was !== 'low') toast('Saving works again');
  },
};

onSaveStatus(status => (status === 'ok' ? SaveWarn.ok() : SaveWarn.show(status)));
$('#saveWarn').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'saveWarnX') {
    SaveWarn.later = SaveWarn.level;
    $('#saveWarn').hidden = true;
    updSync();
  } else exportData(); // the backup is built from what's in memory, so it works even when nothing can be saved
});
