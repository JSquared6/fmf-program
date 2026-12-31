import { Haptic } from '../../device/sound.js';
import { $, cssScale } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { own } from '../../lib/objects.js';
import { isDone } from '../../program/sessions.js';
import { FEELS } from '../../store/defaults.js';
import { feelOf, lighterDay, setFeel } from '../../training/readiness.js';
import { sessStarted } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';

/* "How do you feel today?" One optional question before a workout; Start works without an answer. What an answer changes in
   the workout is in training/readiness.js and training/lighter-block.js. */

/** What an answer means, under the question. */
const ANSWER_TEXT = {
  worn: 'Lighter today: same weights, about a third less work.',
  sick: "Fever, or sick in your chest or stomach? Rest until you've had a full day with no fever. Only a head cold? Train easy. The workout is about a third shorter, and you skip hard runs.",
};

/** What stays on screen once the workout is under way. */
const UNDER_WAY_TEXT = {
  worn: ANSWER_TEXT.worn,
  sick: 'Sick today: a shorter workout, done easy. Skip hard runs. If you have a fever, stop and rest.',
};

const DONE_TEXT = 'Lighter day: about a third less work.';

/** True when it is too late to ask: the session is done or under way. */
const isPastTheQuestion = id => isDone(id) || sessStarted(id);

/** The one line that is left of the question, with a way back to the full workout until it's finished. */
function answerLine(id, answer) {
  if (!own(ANSWER_TEXT, answer)) return '';
  const undo = isDone(id)
    ? ''
    : '<button class="linkbtn" data-feel="">Do the full workout</button>';
  const text = isDone(id) ? DONE_TEXT : UNDER_WAY_TEXT[answer];
  return `<p class="feel-on" id="feel"><span>${text}</span>${undo}</p>`;
}

/** The question, or the line about its answer. Nothing for a workout that has no lighter version. */
export function feelHTML(id) {
  if (!lighterDay(id)) return '';
  const answer = feelOf(id);
  if (isPastTheQuestion(id)) return answerLine(id, answer);
  const buttons = Object.entries(FEELS).map(
    ([feel, label]) =>
      `<button type="button" data-feel="${feel}" aria-pressed="${feel === answer}">${label}</button>`,
  );
  return `<section class="feel" id="feel"><h2 id="feelQ">How do you feel today?</h2><div class="seg seg3" role="group" aria-labelledby="feelQ">${buttons.join('')}</div><p role="status">${own(ANSWER_TEXT, answer) ? ANSWER_TEXT[answer] : ''}</p></section>`;
}

/** Once the workout starts, folds the question into its one line without moving what is under the thumb. */
export function foldFeel(id) {
  const question = $('#view section.feel');
  const blocks = $('#view .blocks');
  if (!question || !blocks || !isPastTheQuestion(id)) return;
  const topBefore = blocks.getBoundingClientRect().top;
  const template = document.createElement('template');
  template.innerHTML = feelHTML(id);
  question.replaceWith(template.content);
  const moved = (blocks.getBoundingClientRect().top - topBefore) / cssScale();
  if (moved) window.scrollBy(0, moved);
}

/** Saves an answer; a second tap on the same one takes it back. An empty answer means the full workout. */
export function tapFeel(id, answer) {
  const scrolled = window.scrollY;
  setFeel(id, answer && answer === feelOf(id) ? '' : answer);
  Haptic.tap();
  render();
  window.scrollTo(0, scrolled);
  if (!answer) toast('Back to the full workout');
  else $(`#feel [data-feel="${answer}"]`)?.focus({ preventScroll: true });
}
