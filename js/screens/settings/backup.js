import { APP_VERSION, SCHEMA_VERSION } from '../../config.js';
import { today } from '../../lib/dates.js';
import { toast } from '../../lib/feedback.js';
import { plural } from '../../lib/words.js';
import { dataBytes, Store } from '../../storage/load.js';
import { MONTH_KEY } from '../../storage/months.js';
import { entryCount } from '../../storage/persist.js';
import { flush, save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { render, route } from '../../ui/router.js';
import { saveBlob, shareFile } from '../shared/give-file.js';
/* Saving a backup: one JSON file with everything the user logged. import.js reads it back. */

const JSON_TYPE = 'application/json';
const GZIP_TYPE = 'application/gzip';

/** The screens that say when the last backup was. */
const SHOWS_BACKUP = ['settings', 'tests', 'progress', 'train'];

/** True where the browser can make the smaller file. */
export const canCompress = () => typeof CompressionStream === 'function';

/** @param {boolean} isCompact without line breaks */
const backupText = isCompact =>
  JSON.stringify(
    {
      app: 'fmf-program',
      appVersion: APP_VERSION,
      schemaVersion: SCHEMA_VERSION,
      exported: new Date().toISOString(),
      data: state,
    },
    null,
    isCompact ? 0 : 1,
  );

/** Makes the backup smaller (gzip). */
async function compress(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(stream).arrayBuffer();
  return new Blob([bytes], { type: GZIP_TYPE });
}

/** @param {boolean} isSmall compressed, where the browser can @returns {Promise<File>} */
async function backupFile(isSmall) {
  const name = `fmf-backup-${today()}.json`;
  const text = backupText(isSmall);
  if (isSmall && canCompress()) {
    try {
      return new File([await compress(text)], `${name}.gz`, { type: GZIP_TYPE });
    } catch {
      // the plain file is as good
    }
  }
  return new File([text], name, { type: JSON_TYPE });
}

/** Notes when the last backup was made, so the reminder waits. */
function markBackedUp() {
  state.settings.lastBackup = today();
  state.settings.entriesAtBackup = entryCount();
  save();
  if (SHOWS_BACKUP.includes(route.name)) render();
}

/**
 * Saves a backup. A phone that can share files opens its share sheet (Save to Files, Drive, email or a message); elsewhere it
 * downloads.
 * @param {boolean} [isSmall] the same backup, compressed
 */
export async function exportData(isSmall = false) {
  flush();
  const file = await backupFile(isSmall);
  const outcome = await shareFile(file, 'FMF Program backup');
  if (outcome === 'closed') return;
  if (!outcome) saveBlob(file, file.name);
  markBackedUp();
  toast(outcome ? 'Backup saved' : 'Backup saved to your downloads');
}

const KILOBYTE = 1024;
const SIZE_UNITS = [
  { name: 'MB', bytes: KILOBYTE * KILOBYTE, decimals: 1 },
  { name: 'KB', bytes: KILOBYTE, decimals: 0 },
  { name: 'bytes', bytes: 0, decimals: 0 },
];

/** A size in bytes, KB or MB. */
function sizeText(size) {
  const { name, bytes, decimals } = SIZE_UNITS.find(unit => size >= unit.bytes);
  return `${(size / (bytes || 1)).toFixed(decimals)} ${name}`;
}

/** Settings → Storage: how much this app's own data takes, as last saved: "84 KB · 6 months of entries". */
export function storageLine() {
  const size = dataBytes();
  if (!size) return 'Nothing saved yet';
  const months = [...Store.size.keys()].filter(key => MONTH_KEY.test(key)).length;
  return `${sizeText(size)} · ${plural(months, 'month')} of entries`;
}
