import { own } from '../lib/objects.js';
import { SESS } from '../program/sessions.js';
import { state } from '../store/state.js';

/* ---------- test results, typed where the test is done (v1.20.0) ----------
   A test block ("2-Minute Push-Ups", "2-Mile Run", "Back Squat 1RM", a hard set of 3) gets a box. What is typed goes to the same place as
   Log a test (state.tests), with sid = this session, so the box shows it again and typing over it corrects it instead of adding a second result.
   Times and feet take two boxes: number pads have no colon. */
/** @type {[RegExp, string][]} the title of a block, and its test in TESTS */
const TEST_BLOCKS = [
  [/^2-Minute Push-Ups/, 'pushups'],
  [/^2-Minute Sit-Ups/, 'situps'],
  [/^Plank \(Max/, 'plank'],
  [/^Strict Pull-Ups \(Max/, 'pullups'],
  [/^2-Mile Run/, 'two'],
  [/^400m Run/, 'run400'],
  [/^Broad Jump/, 'broad'],
  [/^10-Minute Snatch Test/, 'snatch'],
  [/^4-Mile Ruck Test/, 'ruck'],
  [/^Back Squat 1RM/, 'squat'],
  [/^Bench Press 1RM/, 'bench'],
  [/^Deadlift 1RM/, 'dead'],
  [/^Hex Bar Deadlift 1RM/, 'hex'],
];

/** @type {[string, RegExp][]} */
const LIFT_NAMES = [
  ['squat', /Back Squat/],
  ['bench', /Bench Press/],
  ['hex', /Hex Bar Deadlift/],
  ['dead', /(?:^|[^r] )Deadlift/],
];

/**
 * The tests in a block, which get a box for their result.
 * @returns {{ type: string, x3: boolean }[]} type: see TESTS. x3: a hard set of 3, so the one-rep max is worked out from it
 */
export function blockTests(block) {
  const title = String(block.title || '');
  if (block.exercises) return [];
  if (/^Strength Check:|Sets? of 3\b/.test(title))
    return LIFT_NAMES.filter(([, pattern]) => pattern.test(title)).map(([type]) => ({
      type,
      x3: true,
    }));
  if (block.type !== 'test' && !/ · Test$/.test(title)) return [];
  const known = TEST_BLOCKS.find(([pattern]) => pattern.test(title));
  return known ? [{ type: known[1], x3: false }] : [];
}

/** True for the block that is the Phantoms Combine. */
export const isCombineBlk = block =>
  block.type === 'test' && /^Phantoms Combine/.test(block.title || '');

/** True for a session with the Phantoms Combine in it. */
export const isCombineDay = id => own(SESS, id) && SESS[id].day.blocks.some(isCombineBlk);

/** The result typed in a session for a test, or undefined. */
export const testOf = (sid, type) =>
  state.tests.find(test => test.sid === sid && test.type === type);
