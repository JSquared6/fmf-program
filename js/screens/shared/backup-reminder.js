import { fmtDate } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { exportData } from '../settings/backup.js';
import { entryCount, hasData } from '../../storage/persist.js';
import { state } from '../../store/state.js';

export function backupDue() {
  if (!hasData() || state.settings.sample) return false;
  const last = state.settings.lastBackup;
  return (
    !last ||
    Date.now() - new Date(last).getTime() > 30 * 864e5 ||
    entryCount() - state.settings.entriesAtBackup >= 100
  );
}

// A small row at the bottom of the screen: important, but not more important than training.
export function backupBanner() {
  if (!backupDue()) return '';
  const n = entryCount() - state.settings.entriesAtBackup,
    last = state.settings.lastBackup;
  return `<div class="minor-bar" id="bkBanner"><span><b>Back up your training.</b> ${last ? (n >= 100 ? `${n} new entries since ${fmtDate(last)}.` : `Last backup ${fmtDate(last)}.`) : 'No backup yet.'} It lives only on this phone.</span><button class="btn small" data-bk>Back up</button></div>`;
}

export function wireBackupBanner() {
  const b = $('#bkBanner');
  if (b)
    b.addEventListener('click', e => {
      if (e.target.closest('[data-bk]')) exportData();
    });
}
