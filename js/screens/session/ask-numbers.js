import { esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { state } from '../../store/state.js';
import { fmtW, showW, weightUnit } from '../../store/units.js';
import { liftOf } from '../../training/loads.js';
import { bodyweight, oneRM } from '../../training/results.js';

/* Without a test or a weigh-in, a block asks for one number and then suggests the weights. A lift written as a share of the
   1RM asks what the user can lift for 5 reps; one written as a share of bodyweight asks for that. Each is asked once per
   block, and only where the number is used. A tested 1RM always wins. save-numbers.js saves the answer. */

const ONE_RM_RULE =
  /% of (?:your )?(back squat |bench press |bench |deadlift |hex bar |overhead press )?1RM/i;
const BODYWEIGHT_RULE = /% BW\b|% of your bodyweight/;

/** The lift whose one-rep max a load needs: a key of TESTS, or null. */
function neededLift(load, ctx) {
  const rule = ONE_RM_RULE.exec(load);
  if (!rule) return null;
  const lift = rule[1]?.trim();
  if (!lift) return ctx.lift;
  return liftOf(lift === 'bench' ? 'bench press' : lift);
}

/** What a load needs and the app doesn't know: a lift, 'bw' for the bodyweight, or null. */
function missingNumber(load, ctx) {
  const lift = neededLift(load, ctx);
  if (lift && !oneRM(lift)) return lift;
  return BODYWEIGHT_RULE.test(load) && !bodyweight() ? 'bw' : null;
}

/** The question above an exercise's sets, or what its weights were worked out from. */
export function askHTML(exercise, ctx) {
  if (!ctx.asked) return ''; // own workouts take the weight that is typed
  const needed = missingNumber(exercise.load || '', ctx);
  if (!needed || ctx.asked.has(needed)) return '';
  ctx.asked.add(needed);
  ctx.askedAny.add(needed === 'bw' ? 'bw' : '1rm');
  const estimate = needed !== 'bw' && own(state.settings.est, needed) && state.settings.est[needed];
  if (!estimate) return askForm(needed);
  return `<div class="ask-set muted">Worked out from ${esc(fmtW(estimate))} for 5 reps. <button class="linkbtn" data-reask="${needed}">Change</button></div>${askForm(needed, showW(estimate), true)}`;
}

/** "What weight can you … for 5 good reps?" The block may be another movement than the lift it is worked out from. */
const LIFT_VERBS = {
  squat: 'back squat',
  bench: 'bench press',
  ohp: 'press overhead',
  dead: 'deadlift',
};

/** Male or Female, for the loads that differ. */
function bracketButtons() {
  /** One half of the gender question. */
  const button = (bracket, label) =>
    `<button type="button" data-askg="${bracket}" aria-pressed="${state.settings.bracket === bracket}">${label}</button>`;
  return `<div class="seg" role="group" aria-label="Loads for">${button('M', 'Male')}${button('F', 'Female')}</div>`;
}

/**
 * The form that asks for one number.
 * @param {string} needed a lift, or 'bw'
 * @param {string} [value] in the unit on screen
 * @param {boolean} [isHidden] until "Change" is tapped
 */
export function askForm(needed, value = '', isHidden = false) {
  const question =
    needed === 'bw'
      ? 'What do you weigh? The app then suggests your weights.'
      : `What weight can you ${LIFT_VERBS[needed] || 'lift'} for 5 good reps? A guess is fine. The app then suggests each set.`;
  const asksBracket = needed === 'bw' && !state.profile.gender;
  return `<div class="ask" data-ask="${needed}"${isHidden ? ' hidden' : ''}><label class="f" for="ask-${needed}">${question}</label>
    ${asksBracket ? bracketButtons() : ''}
    <div class="row"><input id="ask-${needed}" type="number" min="0" step="any" inputmode="decimal" enterkeyhint="done" placeholder="${weightUnit()}" value="${esc(value)}"><button class="btn" data-askok="${needed}">Suggest weights</button></div></div>`;
}
