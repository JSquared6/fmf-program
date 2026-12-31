import { today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { trimN } from '../../lib/numbers.js';
import { own, uid } from '../../lib/objects.js';
import { parseTime } from '../../lib/time.js';
import { TESTS, testValue } from '../../program/standards.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { fromW, inRange, roundLoad, weightUnit } from '../../store/units.js';
import { maxFor, ONRAMP_TEST_KEYS, ONRAMP_TESTS } from '../../training/results.js';
import { go } from '../../ui/router.js';
import { closeSheet, sheet, sheetHead } from '../../ui/sheet.js';
import { redrawBlocks } from './redraw.js';

/* "Add your 2-mile time", beside a rule that needs it (see NEED_BUTTONS in training/loads.js): one box, and the number shows
   where the button was. */

const GOAL_OVER_MAX = 1.05; // a good goal is about 5% above today's max

const LIFT_NAMES = {
  squat: 'back squat',
  bench: 'bench press',
  dead: 'deadlift',
  hex: 'hex bar deadlift',
};

/** Each number the sheet can ask for. type: the test it is saved as; unit: what the box takes. */
const QUESTIONS = {
  pull: {
    title: 'Pull-up max',
    question: 'How many strict pull-ups can you do in one set?',
    type: 'pullups',
  },
  pushups: { title: 'Push-up score', question: 'How many push-ups can you do in 2 minutes?' },
  situps: { title: 'Sit-up score', question: 'How many sit-ups can you do in 2 minutes?' },
  two: {
    title: '2-mile time',
    question: 'How long does a 2-mile run take you?',
    unit: 'time',
  },
  ruck: {
    title: 'Ruck test time',
    question: 'How long did your 4-mile ruck test take?',
    unit: 'time',
  },
  ort: { question: 'How many can you do in the test?' },
  goal: { title: 'Goal max', unit: 'weight' },
};

/** The question for a lift's goal. */
const goalQuestion = lift =>
  `What one-rep max do you want for the ${LIFT_NAMES[lift] || 'lift'} by the end of this cycle? About 5% above today's max is a good goal.`;

/** The example in the box. For a goal it is a little above the current max. */
function placeholderFor(unit, lift) {
  if (unit === 'time') return 'm:ss';
  if (unit !== 'weight') return 'reps';
  const max = maxFor(lift);
  return max ? trimN(roundLoad(max * GOAL_OVER_MAX)) : weightUnit();
}

/* Each of these saves what was typed, and returns what's wrong with it instead when it can't be saved. */

/** Saves a goal. It gives back what is wrong, or null. */
function saveGoal(typed, lift) {
  const pounds = +fromW(typed);
  if (!typed || !(pounds > 0) || !inRange(pounds, 'weight')) return 'Check the weight';
  state.goals[lift] = fromW(typed);
  return null;
}

/** An On-Ramp test goes into the log of the first test day, where it would have been typed. */
function saveOnrampTest(typed, number) {
  if (!/^\d{1,3}$/.test(typed)) return 'Type a whole number';
  const [sid] = ONRAMP_TESTS;
  const log = (state.logs[sid] = own(state.logs, sid) ? state.logs[sid] : {});
  const key = `C:${+number}`;
  log._date = log._date || today();
  log._names = log._names || {};
  log._names[key] = ONRAMP_TEST_KEYS[number];
  log[key] = [{ ...log[key]?.[0], r: String(+typed) }];
  return null;
}

/** Saves a test result. It gives back what is wrong, or null. */
function saveTest(typed, type) {
  const { unit } = TESTS[type];
  const value = testValue(unit, unit === 'time' ? parseTime(typed) : +typed);
  if (!typed || value == null) return 'Check the number';
  state.tests.push({
    id: uid(),
    ts: Date.now(),
    type,
    date: today(),
    value,
    note: 'Typed in during a workout',
  });
  return null;
}

/**
 * Asks for one number, or goes to the Combine when that is what's missing.
 * @param {string} what a key of QUESTIONS, with a detail after a colon: "goal:squat", "ort:2"
 * @param {string} id the session to redraw
 */
export function numSheet(what, id) {
  const [kind, detail] = what.split(':');
  if (kind === 'combine') {
    go('#combine');
    return;
  }
  const { title = ONRAMP_TEST_KEYS[detail], unit, type = kind, ...asked } = QUESTIONS[kind];
  const question = asked.question || goalQuestion(detail);
  const isWeight = unit === 'weight';
  sheet(`${sheetHead(title)}
    <form class="stack" id="numForm" autocomplete="off"><label class="f">${esc(question)}<input class="lg" id="numVal" inputmode="${isWeight ? 'decimal' : 'numeric'}" placeholder="${placeholderFor(unit, detail)}"></label>
    <p class="muted fs13 m0">A guess is fine. ${isWeight ? 'You can change it on Progress.' : 'Your next test replaces it.'}</p><button class="btn primary wide">Save</button></form>`);
  $('#numForm').addEventListener('submit', event => {
    event.preventDefault();
    const typed = $('#numVal').value.trim();
    let problem;
    if (kind === 'goal') problem = saveGoal(typed, detail);
    else if (kind === 'ort') problem = saveOnrampTest(typed, detail);
    else problem = saveTest(typed, type);
    if (problem) {
      toast(problem);
      return;
    }
    save();
    closeSheet();
    redrawBlocks(id);
    toast('Saved. Your numbers are filled in.');
  });
  $('#numVal').focus();
}
