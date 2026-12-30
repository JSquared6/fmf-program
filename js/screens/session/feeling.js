import { Haptic } from '../../device/sound.js';
import { $, cssScale } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { own } from '../../lib/objects.js';
import { isDone } from '../../program/sessions.js';
import { FEELS } from '../../store/defaults.js';
import { feelOf, lighterDay, setFeel } from '../../training/readiness.js';
import { sessStarted } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';

const FEEL_SAY = {
  worn: 'Lighter today: same weights, about a third less work.',
  sick: "Fever, or sick in your chest or stomach? Rest until you've had a full day with no fever. Only a head cold? Train easy. The workout is about a third shorter, and you skip hard runs.",
};

// What stays on screen once the workout is under way.
const FEEL_ON = {
  worn: FEEL_SAY.worn,
  sick: 'Sick today: a shorter workout, done easy. Skip hard runs. If you have a fever, stop and rest.',
};

// Before the first tap: one optional question. Start workout works without an answer. After that: one line, and Undo.
export function feelHTML(id) {
  if (!lighterDay(id)) return '';
  const v = feelOf(id);
  if (isDone(id) || sessStarted(id))
    return own(FEEL_SAY, v)
      ? `<p class="feel-on" id="feel"><span>${isDone(id) ? 'Lighter day: about a third less work.' : FEEL_ON[v]}</span>${isDone(id) ? '' : '<button class="linkbtn" data-feel="">Do the full workout</button>'}</p>`
      : '';
  return `<section class="feel" id="feel"><h2 id="feelQ">How do you feel today?</h2><div class="seg seg3" role="group" aria-labelledby="feelQ">${Object.keys(
    FEELS,
  )
    .map(
      k => `<button type="button" data-feel="${k}" aria-pressed="${k === v}">${FEELS[k]}</button>`,
    )
    .join('')}</div><p role="status">${own(FEEL_SAY, v) ? FEEL_SAY[v] : ''}</p></section>`;
}

// Once the workout starts, the question folds into its one line without moving what is under the thumb.
export function foldFeel(id) {
  const q = $('#view section.feel'),
    box = $('#view .blocks');
  if (!q || !box || !(isDone(id) || sessStarted(id))) return;
  const was = box.getBoundingClientRect().top,
    t = document.createElement('template');
  t.innerHTML = feelHTML(id);
  q.replaceWith(t.content);
  const d = (box.getBoundingClientRect().top - was) / cssScale();
  if (d) window.scrollBy(0, d);
}

export function tapFeel(id, v) {
  const y = window.scrollY;
  setFeel(id, v && v === feelOf(id) ? '' : v);
  Haptic.tap();
  render();
  window.scrollTo(0, y);
  const b = v && $(`#feel [data-feel="${v}"]`);
  if (b) b.focus({ preventScroll: true });
  else if (!v) toast('Back to the full workout');
}
