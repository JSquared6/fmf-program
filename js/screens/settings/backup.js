import { APP_VERSION, SCHEMA_VERSION } from '../../config.js';
import { today } from '../../lib/dates.js';
import { toast } from '../../lib/feedback.js';
import { applyTheme } from '../shared/theme.js';
import { DB } from '../../storage/database.js';
import { hydrate } from '../../storage/hydrate.js';
import { Store, dataBytes } from '../../storage/load.js';
import { mergeState } from '../../storage/merge.js';
import { schemaOf } from '../../storage/migrations.js';
import { MONTH_KEY } from '../../storage/months.js';
import { askPersistAgain, entryCount } from '../../storage/persist.js';
import { flush, save } from '../../storage/save.js';
import { state, setState } from '../../store/state.js';
import { go, render, route } from '../../ui/router.js';

// On phones that can share files (iPhone, most Android), the backup opens the share sheet: Save to Files, Drive, email, or a message.
// Elsewhere it downloads.
// gz === true (v1.7.0): the same backup, compressed (.json.gz), where the browser can compress. Plain JSON otherwise.
export async function exportData(gz) {
  flush();
  let name = `fmf-backup-${today()}.json`,
    type = 'application/json';
  const text = JSON.stringify(
    {
      app: 'fmf-program',
      appVersion: APP_VERSION,
      schemaVersion: SCHEMA_VERSION,
      exported: new Date().toISOString(),
      data: state,
    },
    null,
    gz === true ? 0 : 1,
  );
  let body = new Blob([text], { type });
  if (gz === true && typeof CompressionStream === 'function') {
    try {
      body = new Blob(
        [
          await new Response(
            new Blob([text]).stream().pipeThrough(new CompressionStream('gzip')),
          ).arrayBuffer(),
        ],
        { type: 'application/gzip' },
      );
      name += '.gz';
      type = 'application/gzip';
    } catch (e) {
      body = new Blob([text], { type });
    }
  }
  const done = () => {
    state.settings.lastBackup = today();
    state.settings.entriesAtBackup = entryCount();
    save();
    if (
      route.name === 'settings' ||
      route.name === 'tests' ||
      route.name === 'progress' ||
      route.name === 'train'
    )
      render();
  };
  try {
    const file = new File([body], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'FMF Program backup' });
      done();
      toast('Backup saved');
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(body);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
  done();
  toast('Backup saved to your downloads');
}

const readAs = (blob, how) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error || new Error('read'));
    r[how](blob);
  });

// A backup file as text: plain JSON, or a .json.gz (detected by its first two bytes), capped so a tiny file can't unpack into gigabytes.
async function readBackup(f) {
  const h = new Uint8Array(await readAs(f.slice(0, 2), 'readAsArrayBuffer'));
  if (h[0] !== 0x1f || h[1] !== 0x8b) return readAs(f, 'readAsText');
  if (typeof DecompressionStream !== 'function' || typeof TextDecoderStream !== 'function')
    throw new Error('gzip');
  const rd = f
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
    .pipeThrough(new TextDecoderStream())
    .getReader();
  let out = '';
  for (;;) {
    const { done, value } = await rd.read();
    if (done) return out;
    out += value;
    if (out.length > 40e6) {
      try {
        rd.cancel();
      } catch (x) {}
      throw new Error('big');
    }
  }
}

export function importData(e, mode) {
  const f = e.target.files[0];
  e.target.value = ''; // cleared now, so the same file can be picked again
  if (!f) return;
  if (f.size > 20e6) return toast('That file is too big to be a backup');
  (async () => {
    let j, d, next, text;
    try {
      text = await readBackup(f);
    } catch (err) {
      return toast(
        err && err.message === 'big'
          ? 'That file is too big to be a backup'
          : err && err.message === 'gzip'
            ? "This phone can't open the smaller backup file. On the other phone, tap Export backup and use that file."
            : "Couldn't read that file",
      );
    }
    try {
      j = JSON.parse(text);
      d = j && (j.data || j);
      if (!d || typeof d !== 'object' || Array.isArray(d) || !('done' in d) || !('tests' in d))
        throw 0;
    } catch (err) {
      return toast("That file isn't an FMF backup");
    }
    // A newer app may have saved data this version doesn't know about. Importing would quietly drop it.
    if (Math.max(schemaOf(d.schemaVersion), schemaOf(j.schemaVersion)) > SCHEMA_VERSION)
      return toast(
        'This backup came from a newer version of the app. Update the app, then import it again.',
      );
    try {
      next = hydrate(d);
      if (mode === 'merge')
        next = hydrate(
          mergeState(state, next, Date.parse(j.exported) || +d._saved || 0, state._saved),
        );
    } catch (err) {
      return toast("That file isn't an FMF backup");
    }
    // this phone's own screen state stays: the What's new list it has seen, its tours, the opening animation
    for (const k of ['lastSeenVersion', 'toursSeen', 'splashSeen', 'ui'])
      next.settings[k] = state.settings[k]; // ui: this phone's view choices (v1.9.0)
    flush();
    const prev = state,
      kept = await DB.keep('preimport', prev);
    setState(next);
    if (!(await flush())) {
      setState(prev);
      if (kept) DB.drop('preimport');
      return toast("Can't save the backup on this phone. Nothing was changed.");
    }
    try {
      if (kept) localStorage.setItem('fmf-undo-import', today());
      else localStorage.removeItem('fmf-undo-import');
    } catch (x) {}
    askPersistAgain();
    applyTheme();
    toast(mode === 'merge' ? 'Backup merged' : 'Backup restored');
    go('#train');
  })();
}

// Settings → Storage: how much this app's own data takes (the saved months and meta), as last saved.
export function storageLine() {
  const n = dataBytes(),
    months = [...Store.size.keys()].filter(k => MONTH_KEY.test(k)).length;
  if (!n) return 'Nothing saved yet';
  return `${fmtBytes(n)} · ${months} ${months === 1 ? 'month' : 'months'} of entries`;
}

const fmtBytes = n =>
  n < 1024
    ? `${n} bytes`
    : n < 1048576
      ? `${Math.round(n / 1024)} KB`
      : `${(n / 1048576).toFixed(1)} MB`;

export function undoDate() {
  try {
    return localStorage.getItem('fmf-undo-import') || '';
  } catch (e) {
    return '';
  }
}

export function clearUndo() {
  DB.drop('preimport');
  try {
    localStorage.removeItem('fmf-undo-import');
  } catch (e) {}
}

export async function undoImport() {
  const prev = await DB.get('preimport');
  if (!prev) {
    clearUndo();
    render();
    return toast('Nothing to undo');
  }
  const cur = state;
  setState(hydrate(prev));
  if (!(await flush())) {
    setState(cur);
    return toast("Can't save on this phone right now. Nothing was changed.");
  }
  clearUndo();
  applyTheme();
  toast('Import undone');
  render();
}
