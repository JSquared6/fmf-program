import { setUpScreens } from './screens.js';
import { splash } from './splash.js';
import { registerSW } from './updates.js';
import { hasStarted } from './visitor.js';
import { Awake } from '../device/wake-lock.js';
import { prepareProgram } from '../program/prepare.js';
import { maybeWhatsNew } from '../screens/more/whats-new.js';
import { firstTip } from '../screens/shared/install.js';
import { applyTheme } from '../screens/shared/theme.js';
import { DB } from '../storage/database.js';
import { hydrate } from '../storage/hydrate.js';
import { loadAll, rememberStored } from '../storage/load.js';
import { mergeState } from '../storage/merge.js';
import { allowSaving, moveToChunks } from '../storage/save.js';
import { stampBase } from '../storage/stamps.js';
import { state, setState } from '../store/state.js';
import { Clock } from '../timers/clock.js';
import { Rest } from '../timers/rest-timer.js';
import { startTrail } from '../ui/nav-trail.js';
import { render } from '../ui/router.js';

// Never run inside someone else's page (clickjacking): break out of any frame.
if (window.top !== window.self) {
  try {
    window.top.location.replace(location.href);
  } catch (e) {
    document.documentElement.classList.add('framed');
  }
}

async function start() {
  window.fmfStarted = true; // from here on start() decides about the welcome page, not js/gate.js
  prepareProgram();
  await DB.open();
  // v1.7.0 layout first. Nothing there yet (the first launch after the update): the old single copy, moved into the new layout.
  // A month that can't be read while the old copy still exists: both are merged, newest record wins.
  const found = await loadAll(),
    legacy = !found || found.missing.length ? await DB.get('state') : null;
  if (found && !legacy) {
    setState(hydrate(found.data));
    allowSaving();
    rememberStored(found);
  } else {
    setState(
      found
        ? hydrate(
            mergeState(
              hydrate(found.data),
              hydrate(legacy),
              +legacy._saved || 0,
              +found.meta._saved || 0,
            ),
          )
        : hydrate(legacy),
    );
    allowSaving();
    if (legacy) moveToChunks().catch(() => {});
  }
  // a browser visitor who hasn't started yet: the welcome page first. Nothing has been saved at this point
  if (!hasStarted(state) && Gate.visitor() && Gate.go()) return;
  Gate.chose();
  stampBase(state);
  applyTheme();
  startTrail();
  setUpScreens();
  render();
  if (state.timer) Rest.ensure();
  if (state.bt) {
    Clock.ensure();
    Clock.draw();
    if (Clock.running()) Awake.on('stopwatch');
  }
  splash().then(() => {
    if (!maybeWhatsNew() && state.settings.welcomed) firstTip();
  });
  registerSW();
}

start();
