import { Haptic, Sfx } from '../../device/sound.js';
import { today } from '../../lib/dates.js';
import { $, $$ } from '../../lib/dom.js';
import { MINUTE_MS } from '../../lib/time.js';
import { SESS, isDone } from '../../program/sessions.js';
import { flush } from '../../storage/save.js';
import { setsOf } from '../../store/sets.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { isOptional, sessStart } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';
import { Record } from '../shared/record-banner.js';
import { blockStates } from './block-states.js';
import { celebrate } from './finish-summary.js';

/** Finishes a workout: saves it right away and shows the summary. */
export function finishSession(id) {
  if (isDone(id)) return;
  state.done[id] = today();
  Rest.stop(true);
  Record.hide();
  Sfx.triad();
  Haptic.win();
  const saved = flush();
  render();
  window.scrollTo(0, 0);
  celebrate(id);
  saved.then(isSaved => {
    if (isSaved !== false) return;
    for (const line of $$('.saved-msg'))
      line.textContent =
        "This phone couldn't save it. Keep the app open and export a backup in Settings.";
  });
}

/** True when nothing was checked off in a workout that has sets to check, or that was only started a moment ago. */
export function nothingLogged(id) {
  const hasResult = setsOf(id).some(set => set.ok) || state.tests.some(test => test.sid === id);
  if (hasResult) return false;
  const start = sessStart(id);
  const isJustStarted = start > 0 && Date.now() - start < MINUTE_MS;
  return $$('#view .blocks .chk').length > 0 || isJustStarted;
}

/** Why the app asks before finishing. @param {number} openBlocks how many aren't done @param {boolean} isEmpty nothing logged */
function earlyText(openBlocks, isEmpty) {
  const open = openBlocks === 1 ? "1 block isn't done yet" : `${openBlocks} blocks aren't done yet`;
  if (!isEmpty) return `${open}. What you logged is kept either way.`;
  const missing = $('#view .blocks .set') ? 'checked off a set' : 'saved a result';
  return `You haven't ${missing}${openBlocks ? `, and ${open}` : ''}. Finish only if you did this workout.`;
}

/** "Finish early", or finishing with nothing logged: asks first, unless everything is done. */
export function finishEarly(id) {
  const { blocks } = SESS[id].day;
  const openBlocks = blockStates(id).filter(
    (isFinished, i) => !isFinished && !isOptional(blocks[i]),
  ).length;
  const isEmpty = nothingLogged(id);
  if (!openBlocks && !isEmpty) {
    finishSession(id);
    return;
  }
  const hasChecks = !!$('#view .blocks .chk');
  const text = hasChecks ? earlyText(openBlocks, isEmpty) : 'Did you do this workout?';
  sheet(`<div class="sheet-h"><h2>Finish now?</h2></div><p class="m0">${text}</p>
    <div class="stack mt10"><button class="btn primary wide" data-close>Keep going</button><button class="btn wide" id="finishNow">${hasChecks ? 'Finish workout' : 'Yes, finish workout'}</button></div>`);
  $('#finishNow').addEventListener('click', () => {
    closeSheet();
    finishSession(id);
  });
}
