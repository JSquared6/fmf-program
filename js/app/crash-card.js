import { $, esc } from '../lib/dom.js';
import { confirmTap } from '../lib/feedback.js';
import { exportData } from '../screens/settings/backup.js';
import { resetCache } from '../screens/settings/reset-app-files.js';
import { flush } from '../storage/save.js';
import { render, replaceWithTrain } from '../ui/router.js';

/* A screen that fails shows this card instead of a blank page. The data is untouched, and a backup is one tap away. */
export function crashCard(err) {
  try {
    flush();
  } catch (e) {}
  const v = $('#view');
  if (!v) return;
  v.innerHTML = `<section class="card stack crash" role="alert"><h1 class="h-crash">This screen didn't load</h1>
    <p class="m0">Your training data is safe on this phone. Go back to Train, or save a backup first if you're worried.</p>
    <div class="grid2"><button class="btn primary" id="cAgain">Try again</button><button class="btn" id="cExp">Save a backup</button></div>
    <button class="btn" id="cHome">Go to Train</button>
    <button class="btn small" id="cReset">Reset app files (keeps your data)</button>
    <details><summary class="muted">Details for support</summary><pre class="crash-msg">${esc(String((err && (err.stack || err.message)) || err)).slice(0, 1500)}</pre></details></section>`;
  $('#cHome').addEventListener('click', () => {
    replaceWithTrain();
    try {
      render();
    } catch (e) {}
  });
  $('#cExp').addEventListener('click', exportData);
  $('#cAgain').addEventListener('click', () => {
    try {
      render();
    } catch (e) {}
  });
  $('#cReset').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to reset app files', resetCache),
  );
}

// Anything that slips through still gets the data saved.
addEventListener('error', () => {
  try {
    flush();
  } catch (e) {}
});

addEventListener('unhandledrejection', () => {
  try {
    flush();
  } catch (e) {}
});
