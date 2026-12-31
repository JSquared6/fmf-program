import { fmtDate } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { DAY_MS } from '../../lib/time.js';
import { entryCount, hasData } from '../../storage/persist.js';
import { state } from '../../store/state.js';
import { exportData } from '../settings/backup.js';

// A backup is due after this long, or after this many new entries.
const DUE_AFTER_DAYS = 30;
const DUE_AFTER_ENTRIES = 100;

/** How much was logged since the last backup. */
const newEntries = () => entryCount() - state.settings.entriesAtBackup;

/** True when the user has data of their own and no recent backup of it. */
export function backupDue() {
  const { sample: isSample, lastBackup } = state.settings;
  if (!hasData() || isSample) return false;
  if (!lastBackup) return true;
  const age = Date.now() - new Date(lastBackup).getTime();
  return age > DUE_AFTER_DAYS * DAY_MS || newEntries() >= DUE_AFTER_ENTRIES;
}

/** Why it's due: "Last backup Dec 1, 2026." */
export function backupReason() {
  const { lastBackup } = state.settings;
  return newEntries() >= DUE_AFTER_ENTRIES
    ? `${newEntries()} new entries since ${fmtDate(lastBackup)}.`
    : `Last backup ${fmtDate(lastBackup)}.`;
}

/** A small row at the bottom of the screen: important, but not more important than training. */
export function backupBanner() {
  if (!backupDue()) return '';
  const reason = state.settings.lastBackup ? backupReason() : 'No backup yet.';
  return `<div class="minor-bar" id="bkBanner"><span><b>Back up your training.</b> ${reason} It lives only on this phone.</span><button class="btn small" data-bk>Back up</button></div>`;
}

/** Makes the buttons of the backup reminder work. */
export function wireBackupBanner() {
  $('#bkBanner [data-bk]')?.addEventListener('click', () => exportData());
}
