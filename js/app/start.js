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
import { setState, state } from '../store/state.js';
import { Clock } from '../timers/clock.js';
import { Rest } from '../timers/rest-timer.js';
import { startTrail } from '../ui/nav-trail.js';
import { render } from '../ui/router.js';
import { setUpScreens } from './screens.js';
import { splash } from './splash.js';
import { registerSW } from './updates.js';
import { hasStarted } from './visitor.js';

/** Never runs inside someone else's page, where it could trick people into tapping: breaks out of any frame. */
function leaveFrame() {
  if (window.top === window.self) return;
  try {
    window.top.location.replace(location.href);
  } catch {
    document.documentElement.classList.add('framed'); // hides the app
  }
}

/**
 * Reads the saved data into `state`, and allows saving from then on.
 *
 * Versions before 1.7.0 kept everything in one record, 'state'. The first launch after that update finds only that one and moves
 * it into the new layout. When a month can't be read while the old record still exists, both are merged and the newest entry wins.
 */
async function readSavedData() {
  const stored = await loadAll();
  const isComplete = stored && !stored.missing.length;
  const old = isComplete ? null : await DB.get('state');
  if (!old) setState(hydrate(stored ? stored.data : null));
  else if (!stored) setState(hydrate(old));
  else {
    const savedAt = +stored.meta._saved || 0;
    const oldSavedAt = +old._saved || 0;
    setState(hydrate(mergeState(hydrate(stored.data), hydrate(old), oldSavedAt, savedAt)));
  }
  allowSaving();
  if (stored && !old) rememberStored(stored);
  if (old) moveToChunks().catch(() => {}); // tried again at the next launch
}

/** Goes on with a rest or a timer that was running when the app was closed. */
function resumeTimers() {
  if (state.timer) Rest.ensure();
  if (!state.bt) return;
  Clock.ensure();
  Clock.draw();
  if (Clock.running()) Awake.on('stopwatch');
}

/** Starts the app: the program, the saved data, the first screen, and then everything that can wait. */
async function start() {
  window.fmfStarted = true; // from here on start() decides about the welcome page, not js/gate.js
  prepareProgram();
  await DB.open();
  await readSavedData();
  // a visitor in a browser who hasn't started yet sees the welcome page first. Nothing has been saved at this point
  if (!hasStarted(state) && Gate.visitor() && Gate.go()) return;
  Gate.chose();
  stampBase(state);
  applyTheme();
  startTrail();
  setUpScreens();
  render();
  resumeTimers();
  registerSW();
  await splash();
  if (!maybeWhatsNew() && state.settings.welcomed) firstTip();
}

leaveFrame();
start();
