import { $, esc } from '../lib/dom.js';
import { confirmTap } from '../lib/feedback.js';
import { exportData } from '../screens/settings/backup.js';
import { resetCache } from '../screens/settings/reset-app-files.js';
import { flush } from '../storage/save.js';
import { render, replaceWithTrain } from '../ui/router.js';

const LONGEST_DETAILS = 1500; // characters of the error, enough for its first lines

/** Runs something that may fail again. Whatever goes wrong here, the card stays on screen. */
function attempt(action) {
  try {
    action();
  } catch {
    // the card, or the error that brought it, already says it
  }
}

/** What a screen that fails shows instead of a blank page. The data is untouched, and a backup is one tap away. */
export function crashCard(error) {
  attempt(flush);
  const view = $('#view');
  if (!view) return;
  const details = esc(String(error?.stack || error?.message || error)).slice(0, LONGEST_DETAILS);
  view.innerHTML = `<section class="card stack crash" role="alert"><h1 class="h-crash">This screen didn't load</h1>
    <p class="m0">Your training data is safe on this phone. Go back to Train, or save a backup first if you're worried.</p>
    <div class="grid2"><button class="btn primary" id="cAgain">Try again</button><button class="btn" id="cExp">Save a backup</button></div>
    <button class="btn" id="cHome">Go to Train</button>
    <button class="btn small" id="cReset">Reset app files (keeps your data)</button>
    <details><summary class="muted">Details for support</summary><pre class="crash-msg">${details}</pre></details></section>`;
  $('#cHome').addEventListener('click', () => {
    replaceWithTrain();
    attempt(render);
  });
  $('#cExp').addEventListener('click', exportData);
  $('#cAgain').addEventListener('click', () => attempt(render));
  $('#cReset').addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to reset app files', resetCache),
  );
}

/* Anything that slips through still gets the data saved. */
addEventListener('error', () => attempt(flush));
addEventListener('unhandledrejection', () => attempt(flush));
