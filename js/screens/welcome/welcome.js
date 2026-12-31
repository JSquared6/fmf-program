import { $, esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { SESS } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { state } from '../../store/state.js';
import { go } from '../../ui/router.js';
import { setGender, setUnits, showChoice, wireChoice } from '../shared/choice-buttons.js';
import { setTipDue } from '../shared/install.js';
import { cycles } from './guide-pages.js';
/* #welcome: the first launch. One question (can you do all three?), and #welcome/1 for someone who is partway through the year. */

/** Where each answer opens the program. */
const FIRST_SESSION = { entry: '#s/entry-0-0', onramp: '#s/onramp-0-0' };

/** The first step: the question that decides where to start, the units and the gender. */
function helloStep() {
  const { units, bracket } = state.settings;
  /** Marks the picked button. */
  const pressed = isOn => `aria-pressed="${isOn}"`;
  return `
      <div class="ob-hero">
        <h1>Every day is interview day.</h1></div>
      <h2>Can you do all three today?</h2>
      <div class="card ob-check"><ul class="ob-list"><li>Run <b>2 miles</b> without stopping</li><li>Do a few <b>strict pull-ups</b></li><li>Squat, deadlift and press a <b>loaded bar</b></li></ul></div>
      <div class="row ob-units"><div class="seg" id="obU" role="group" aria-label="Weights in"><button type="button" data-v="lb" ${pressed(units === 'lb')}>lb</button><button type="button" data-v="kg" ${pressed(units === 'kg')}>kg</button></div><span class="spacer"></span><div class="seg" id="obG" role="group" aria-label="Loads for men or women"><button type="button" data-v="M" ${pressed(bracket === 'M')}>Male</button><button type="button" data-v="F" ${pressed(bracket === 'F')}>Female</button></div></div>
      <div class="stack" id="obPick">
        <button class="btn primary wide ob-ans" data-start="entry"><b>Yes, start the program</b><span>Week 1 tests what you can do and sets your weights.</span></button>
        <button class="btn wide ob-ans" data-start="onramp"><b>Not yet, build me up first</b><span>8 weeks that get you ready for all three.</span></button>
      </div>
      <div class="ob-more"><button class="linkbtn" id="obWhere">I'm partway through</button><button class="linkbtn" id="obSkip">Just look around</button></div>`;
}

/** A cycle to pick from: its weeks open under it, or it is one tap when it has a single week. */
function cyclePicker({ name, short, weeks }) {
  if (weeks.length === 1)
    return `<button class="li ob-pick" data-from="${weeks[0].ids[0]}"><div class="t"><b>${esc(name)}</b><span>${esc(short)}</span></div><span class="chev">›</span></button>`;
  const buttons = weeks.map(
    ({ ids, label }) =>
      `<button class="btn" data-from="${ids[0]}">${esc(label.replace(/ of \d+$/, ''))}</button>`,
  );
  return `<details class="card fold-card ob-pick"><summary>${esc(name)}</summary><div class="ob-wks">${buttons.join('')}</div></details>`;
}

/** The step for someone already in the program: pick the week. */
const whereStep = () => `
      <h2>Which week are you in?</h2>
      <p class="muted">Tap your cycle, then your week. Train opens on that week.</p>
      <div class="list" id="obWeeks">${cycles().map(cyclePicker).join('')}</div>
      <p class="muted ob-small">Still in the Entry Week or On-Ramp? Go back and pick that one.</p>`;

/** @param {string} [page] '1' for "Which week are you in?" */
export function viewWelcome(page) {
  return page === '1'
    ? `<section class="ob" data-step="where"><div class="ob-top"><button class="back m0" id="obBack">← Back</button></div>
    <div class="ob-body" id="obBody">${whereStep()}</div></section>`
    : `<section class="ob" data-step="hello">
    <div class="ob-body" id="obBody">${helloStep()}</div></section>`;
}

/**
 * Remembers the answer and opens the program.
 * @param {'entry'|'onramp'|'pick'|'free'} start pick: partway through; free: just looking around
 * @param {string} [from] with 'pick', the first session of the week they are in
 */
function finishWelcome(start, from = '') {
  Object.assign(state.settings, { welcomed: true, guideSeen: true, start, from });
  save();
  const openTrack = own(FIRST_SESSION, start) ? start : null;
  setTrainTrack(from ? SESS[from].track : openTrack);
  setTipDue(true); // how to save the app, after the choice and before the first set
  go(own(FIRST_SESSION, start) ? FIRST_SESSION[start] : '#train');
}

/** Makes the first screen work. */
export function wireWelcome() {
  /** Runs something on a tap, if the button is on this step. */
  const onClick = (id, action) => $(id)?.addEventListener('click', action);
  onClick('#obPick', event => {
    const answer = event.target.closest('[data-start]');
    if (answer) finishWelcome(answer.dataset.start);
  });
  onClick('#obWeeks', event => {
    const week = event.target.closest('[data-from]');
    if (week) finishWelcome('pick', week.dataset.from);
  });
  onClick('#obSkip', () => finishWelcome('free'));
  onClick('#obWhere', () => go('#welcome/1'));
  onClick('#obBack', () => go('#welcome'));
  wireChoice('#obG', gender => {
    setGender(gender);
    showChoice('#obG', gender);
  });
  wireChoice('#obU', units => {
    setUnits(units);
    showChoice('#obU', units);
  });
}
