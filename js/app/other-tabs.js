import { applyTheme } from '../screens/shared/theme.js';
import { DB } from '../storage/database.js';
import { hydrate } from '../storage/hydrate.js';
import { loadAll, rememberStored } from '../storage/load.js';
import { stampBase } from '../storage/stamps.js';
import { state, setState } from '../store/state.js';
import { render } from '../ui/router.js';

// Another tab or window of the app saved: pick up its data instead of overwriting it later.
function onOtherTab() {
  loadAll()
    .then(r => {
      if (!r || !(r.data._saved > (state._saved || 0))) return;
      setState(hydrate(r.data));
      rememberStored(r);
      stampBase(state);
      applyTheme();
      if (!document.activeElement || !document.activeElement.matches('input, textarea, select'))
        render();
    })
    .catch(() => {});
}

try {
  const bc = new BroadcastChannel('fmf-program');
  bc.onmessage = e => {
    if (e.data === 'saved') onOtherTab();
  };
  DB.bc = bc;
} catch (e) {}

addEventListener('storage', e => {
  if (e.key === 'fmf-meta' && !DB.bc) onOtherTab();
});
