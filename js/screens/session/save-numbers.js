import { today } from '../../lib/dates.js';
import { toast } from '../../lib/feedback.js';
import { uid } from '../../lib/objects.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { fromW, inRange, showW, weightUnit } from '../../store/units.js';
import { redrawBlocks } from './redraw.js';

const LIGHTEST_GUESS = 5; // pounds
const HEAVIEST_GUESS = 1000;

/** What's wrong with an answer to ask-numbers.js, or null when it can be saved. */
function problemWith(needed, pounds) {
  if (needed === 'bw') return inRange(pounds, 'bw') ? null : 'Check your bodyweight';
  if (pounds >= LIGHTEST_GUESS && pounds <= HEAVIEST_GUESS) return null;
  return pounds > 0
    ? `Type a weight from ${showW(LIGHTEST_GUESS)} to ${showW(HEAVIEST_GUESS)} ${weightUnit()}`
    : 'Type a weight first';
}

/** Saves a bodyweight typed during a workout. */
function saveBodyweight(pounds) {
  if (!state.profile.gender) state.profile.gender = state.settings.bracket;
  state.body.push({ id: uid(), date: today(), bw: pounds, waist: null });
  askPersist();
}

/** "Suggest weights": saves the number typed in a block's question and fills in the weights. */
export function askSave(form, id) {
  const needed = form.dataset.ask;
  const input = form.querySelector('input');
  const pounds = +fromW(input.value);
  const problem = problemWith(needed, pounds);
  if (problem) {
    toast(problem);
    input.focus();
    return;
  }
  if (needed === 'bw') saveBodyweight(pounds);
  else state.settings.est[needed] = pounds;
  save();
  input.blur();
  document.body.classList.remove('typing');
  redrawBlocks(id);
  toast(needed === 'bw' ? 'Weigh-in saved. Weights filled in.' : 'Weights filled in');
}
