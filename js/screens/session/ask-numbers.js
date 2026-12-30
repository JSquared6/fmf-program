import { esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, showW } from '../../store/units.js';
import { liftOf } from '../../training/loads.js';
import { bodyweight, oneRM } from '../../training/results.js';

/* ---------- no test yet: ask for one number, then suggest the weights (v1.17.0) ----------
   A lift written as a share of the 1RM asks what they can lift for 5 reps. One written as a share of bodyweight asks for that.
   Asked once per block, and only where the number is used. A tested 1RM always wins. */
const askLift = (ex, ctx) => {
  const m =
    /% of (?:your )?(back squat |bench press |bench |deadlift |hex bar |overhead press )?1RM/i.exec(
      ex.load || '',
    );
  return !m
    ? null
    : m[1]
      ? liftOf(m[1].trim() === 'bench' ? 'bench press' : m[1].trim())
      : ctx.lift;
};

const askKey = (ex, ctx) =>
  askLift(ex, ctx) && !oneRM(askLift(ex, ctx))
    ? askLift(ex, ctx)
    : /% BW\b|% of your bodyweight/.test(ex.load || '') && !bodyweight()
      ? 'bw'
      : null;

export function askHTML(ex, ctx) {
  if (!ctx.asked) return ''; // your own workouts and the WODs take the weight you type
  const k = askKey(ex, ctx);
  if (!k || ctx.asked.has(k)) return '';
  ctx.asked.add(k);
  ctx.askedAny.add(k === 'bw' ? 'bw' : '1rm');
  const est = k !== 'bw' && own(state.settings.est, k) ? state.settings.est[k] : null;
  if (est)
    return `<div class="ask-set muted">Worked out from ${esc(fmtW(est))} for 5 reps. <button class="linkbtn" data-reask="${k}">Change</button></div>${askForm(k, showW(est), true)}`;
  return askForm(k, '');
}

const LIFT_DO = {
  squat: 'back squat',
  bench: 'bench press',
  ohp: 'press overhead',
  dead: 'deadlift',
}; // the block may be another movement

export function askForm(k, val, hide) {
  const g = k === 'bw' && !state.profile.gender;
  return `<div class="ask" data-ask="${k}"${hide ? ' hidden' : ''}><label class="f" for="ask-${k}">${k === 'bw' ? 'What do you weigh? The app then suggests your weights.' : `What weight can you ${LIFT_DO[k] || 'lift'} for 5 good reps? A guess is fine. The app then suggests each set.`}</label>
    ${
      g
        ? `<div class="seg" role="group" aria-label="Loads for">${[
            ['M', 'Male'],
            ['F', 'Female'],
          ]
            .map(
              ([v, t]) =>
                `<button type="button" data-askg="${v}" aria-pressed="${state.settings.bracket === v}">${t}</button>`,
            )
            .join('')}</div>`
        : ''
    }
    <div class="row"><input id="ask-${k}" type="number" min="0" step="any" inputmode="decimal" enterkeyhint="done" placeholder="${weightUnit()}" value="${esc(val)}"><button class="btn" data-askok="${k}">Suggest weights</button></div></div>`;
}
