import { SCHEMA_VERSION } from '../../config.js';
import { today } from '../../lib/dates.js';
import { toast } from '../../lib/feedback.js';
import { isObj } from '../../lib/objects.js';
import { DB } from '../../storage/database.js';
import { hydrate } from '../../storage/hydrate.js';
import { mergeState } from '../../storage/merge.js';
import { schemaOf } from '../../storage/migrations.js';
import { askPersistAgain } from '../../storage/persist.js';
import { flush } from '../../storage/save.js';
import { setState, state } from '../../store/state.js';
import { go, render } from '../../ui/router.js';
import { applyTheme } from '../shared/theme.js';
/* Restoring a backup. Nothing changes unless the whole file checks out and the new data is safely saved. The data from before is
   kept, so Settings can undo it. */

const MEGABYTE = 1e6;
const LARGEST_FILE = 20 * MEGABYTE;
const LARGEST_TEXT = 40 * MEGABYTE; // so a tiny file can't unpack into gigabytes
const GZIP_MARK = [0x1f, 0x8b]; // the first two bytes of every .gz file

const KEPT = 'preimport'; // the record in the database with the data from before
const UNDO_KEY = 'fmf-undo-import'; // in localStorage: the day of the import

const NOT_A_BACKUP = "That file isn't an FMF backup";
const TOO_BIG = 'That file is too big to be a backup';

/** What this phone keeps of its own settings: what it has shown already, and how its screens were left. */
const PHONE_SETTINGS = ['lastSeenVersion', 'toursSeen', 'splashSeen', 'ui'];

/** A problem to tell the user about, in their words. */
class ImportProblem extends Error {}

/** Reads a file the old way: older iPhones have no blob.text(). @param {'readAsText'|'readAsArrayBuffer'} method */
const readAs = (blob, method) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    /** The file is read. */
    reader.onload = () => resolve(reader.result);
    /** The file can't be read. */
    reader.onerror = () => reject(reader.error);
    reader[method](blob);
  });

/** Opens the smaller kind of backup, and stops when it gets larger than any real one. */
async function unzip(file) {
  if (typeof DecompressionStream !== 'function' || typeof TextDecoderStream !== 'function')
    throw new ImportProblem(
      "This phone can't open the smaller backup file. On the other phone, tap Export backup and use that file.",
    );
  const reader = file
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
    .pipeThrough(new TextDecoderStream())
    .getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += value;
    if (text.length > LARGEST_TEXT) {
      reader.cancel().catch(() => {});
      throw new ImportProblem(TOO_BIG);
    }
  }
}

/** A backup file as text: plain JSON, or compressed. */
async function readBackup(file) {
  try {
    const start = new Uint8Array(
      await readAs(file.slice(0, GZIP_MARK.length), 'readAsArrayBuffer'),
    );
    const isZipped = GZIP_MARK.every((byte, i) => start[i] === byte);
    return await (isZipped ? unzip(file) : readAs(file, 'readAsText'));
  } catch (error) {
    throw error instanceof ImportProblem ? error : new ImportProblem("Couldn't read that file");
  }
}

/** The data in a backup's text. @returns {{ data: object, exportedAt: number }} */
function parseBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new ImportProblem(NOT_A_BACKUP);
  }
  const data = backup?.data || backup; // the first versions saved the data without anything around it
  if (!isObj(data) || !('done' in data) || !('tests' in data))
    throw new ImportProblem(NOT_A_BACKUP);
  // a newer app may have saved data this version doesn't know about, and importing would quietly drop it
  if (Math.max(schemaOf(data.schemaVersion), schemaOf(backup.schemaVersion)) > SCHEMA_VERSION)
    throw new ImportProblem(
      'This backup came from a newer version of the app. Update the app, then import it again.',
    );
  return { data, exportedAt: Date.parse(backup.exported) || +data._saved || 0 };
}

/** The state this phone would have after the import. */
function importedState({ data, exportedAt }, mode) {
  let imported;
  try {
    imported = hydrate(data);
    if (mode === 'merge') imported = hydrate(mergeState(state, imported, exportedAt, state._saved));
  } catch {
    throw new ImportProblem(NOT_A_BACKUP);
  }
  for (const name of PHONE_SETTINGS) imported.settings[name] = state.settings[name];
  return imported;
}

/** Notes that the data from before an import is kept, or that it is gone. */
function rememberUndo(isKept) {
  try {
    if (isKept) localStorage.setItem(UNDO_KEY, today());
    else localStorage.removeItem(UNDO_KEY);
  } catch {
    // storage is blocked: the import can't be undone, and Settings doesn't offer it
  }
}

/** Replaces the data on this phone, or changes nothing when the new data can't be saved. */
async function replaceData(imported) {
  flush();
  const before = state;
  const isKept = await DB.keep(KEPT, before);
  setState(imported);
  if (!(await flush())) {
    setState(before);
    if (isKept) DB.drop(KEPT);
    throw new ImportProblem("Can't save the backup on this phone. Nothing was changed.");
  }
  rememberUndo(isKept);
}

/**
 * Imports a backup file.
 * @param {File} file
 * @param {'replace'|'merge'} mode replace: the backup takes the place of what's here. merge: keeps both, and where an entry is
 *   in both, the newer one wins
 */
export async function importData(file, mode) {
  try {
    if (file.size > LARGEST_FILE) throw new ImportProblem(TOO_BIG);
    const backup = parseBackup(await readBackup(file));
    await replaceData(importedState(backup, mode));
  } catch (error) {
    if (!(error instanceof ImportProblem)) throw error;
    toast(error.message);
    return;
  }
  askPersistAgain();
  applyTheme();
  toast(mode === 'merge' ? 'Backup merged' : 'Backup restored');
  go('#train');
}

/** The day of the last import, while it can be undone, or ''. */
export function undoDate() {
  try {
    return localStorage.getItem(UNDO_KEY) || '';
  } catch {
    return '';
  }
}

/** Forgets the data from before the last import. */
export function clearUndo() {
  DB.drop(KEPT);
  rememberUndo(false);
}

/** Puts back the data from before the last import. */
export async function undoImport() {
  const before = await DB.get(KEPT);
  if (!before) {
    clearUndo();
    render();
    toast('Nothing to undo');
    return;
  }
  const imported = state;
  setState(hydrate(before));
  if (!(await flush())) {
    setState(imported);
    toast("Can't save on this phone right now. Nothing was changed.");
    return;
  }
  clearUndo();
  applyTheme();
  toast('Import undone');
  render();
}
