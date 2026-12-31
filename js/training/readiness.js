import { today } from '../lib/dates.js';
import { own } from '../lib/objects.js';
import { SESS, isDone } from '../program/sessions.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';
import { blockTests, isCombineBlk } from './block-tests.js';
import { lighterBlock } from './lighter-block.js';
import { sessStarted } from './workout-state.js';

/* "How do you feel today?": a tired or sick user gets the same workout, about a third shorter (see lighter-block.js). */

/** The book's Lighter Weeks (Chapter 3), already cut by a third: track and week index. */
const LIGHT_WEEKS = ['c4-5', 'c5-2', 'c5-3', 'c7-4'];

/** Titles of the hard runs. */
export const HARD_RUN = /\dm sprints|interval|repeat|tempo|threshold|race-pace|shuttle/i;

/** True for a block that tests something, under any of its names. */
const isTestBlock = block =>
  block.type === 'test' ||
  blockTests(block).length > 0 ||
  isCombineBlk(block) ||
  /gut check|strength check/i.test(block.title || '') ||
  (block.exercises || []).some(exercise => exercise.test);

/** True for a day with a test. Those are never made lighter. */
const isTestDay = day =>
  /phantoms combine|gut check|retest|\btest\b/i.test(day.session || '') ||
  day.blocks.some(isTestBlock);

const lighterDays = new WeakMap();

/** The lighter version of a day, or null when it has none: tests, weeks that are light already, and days with nothing to cut. */
function makeLighterDay({ day, track, wi: weekIndex, week }) {
  const isAlreadyLight =
    ['transition_week', 'final_week'].includes(week.type) ||
    track === 'entry' ||
    LIGHT_WEEKS.includes(`${track}-${weekIndex}`);
  if (isAlreadyLight || isTestDay(day)) return null;
  const blocks = day.blocks.map(lighterBlock);
  return blocks.some(block => block.cut) ? { ...day, blocks } : null;
}

/**
 * A session's day about a third shorter, or null where the question doesn't belong: test days, Transition Weeks, Lighter
 * Weeks, and recovery days with nothing to take out.
 */
export function lighterDay(id) {
  const session = SESS[id];
  if (!lighterDays.has(session.day)) lighterDays.set(session.day, makeLighterDay(session));
  return lighterDays.get(session.day);
}

/** The answer for a session: 'good', 'worn', 'sick', or ''. One from another day counts only once that workout was started. */
export function feelOf(id) {
  const answer = own(state.settings.feel, id) ? state.settings.feel[id] : null;
  const stillCounts = answer && (answer.d === today() || isDone(id) || sessStarted(id));
  return stillCounts && lighterDay(id) ? answer.v : '';
}

/** The day as it is shown: what the workout screen, the timers and the calorie estimate read. */
export const dayFor = id => (['worn', 'sick'].includes(feelOf(id)) ? lighterDay(id) : SESS[id].day);

/** Saves the answer for a session; an empty one takes it back. */
export function setFeel(id, answer) {
  if (answer) state.settings.feel[id] = { v: answer, d: today() };
  else delete state.settings.feel[id];
  save();
}
