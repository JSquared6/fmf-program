import { applyTheme } from '../screens/shared/theme.js';
import { DB } from '../storage/database.js';
import { hydrate } from '../storage/hydrate.js';
import { loadAll, rememberStored } from '../storage/load.js';
import { stampBase } from '../storage/stamps.js';
import { setState, state } from '../store/state.js';
import { render } from '../ui/router.js';

/* The app open in two tabs or windows: when one saves, the others pick up its data, so they don't overwrite it later. */

/** Shows what another tab saved, when that is newer than what this tab has. */
async function takeOverSavedData() {
  const stored = await loadAll();
  const isNewer = stored && stored.data._saved > (state._saved || 0);
  if (!isNewer) return;
  setState(hydrate(stored.data));
  rememberStored(stored);
  stampBase(state);
  applyTheme();
  const isTyping = document.activeElement?.matches('input, textarea, select');
  if (!isTyping) render();
}

/** Runs when another tab says it saved. A failed read is skipped: the data is read again after the next save. */
const onOtherTabSaved = () => takeOverSavedData().catch(() => {}); // it's read again after the next save

try {
  DB.bc = new BroadcastChannel('fmf-program');
  /** Listens for the message another tab sends after each save. */
  DB.bc.onmessage = ({ data }) => {
    if (data === 'saved') onOtherTabSaved();
  };
} catch {
  // an older browser: the storage event below does it
}

addEventListener('storage', ({ key }) => {
  if (key === 'fmf-meta' && !DB.bc) onOtherTabSaved();
});
