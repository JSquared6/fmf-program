import { own } from '../lib/objects.js';
import { SESS } from '../program/sessions.js';
import { state } from '../store/state.js';

/* ---------- test results, typed where the test is done (v1.20.0) ----------
   A test block ("2-Minute Push-Ups", "2-Mile Run", "Back Squat 1RM", a hard set of 3) gets a box. What is typed goes to the same place as
   Log a test (S.tests), with sid = this session, so the box shows it again and typing over it corrects it instead of adding a second result.
   Times and feet take two boxes: number pads have no colon. */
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

const LIFT_NAMES = [
  ['squat', /Back Squat/],
  ['bench', /Bench Press/],
  ['hex', /Hex Bar Deadlift/],
  ['dead', /(?:^|[^r] )Deadlift/],
];

// The tests in a block: [{ type, x3 }]. x3: a hard set of 3, so the 1RM is worked out from it.
export function blockTests(b) {
  const t = String(b.title || '');
  if (b.exercises) return [];
  if (/^Strength Check:|Sets? of 3\b/.test(t))
    return LIFT_NAMES.filter(([, re]) => re.test(t)).map(([type]) => ({ type, x3: true }));
  const hit = (b.type === 'test' || / · Test$/.test(t)) && TEST_BLOCKS.find(([re]) => re.test(t));
  return hit ? [{ type: hit[1], x3: false }] : [];
}

export const isCombineBlk = b => b.type === 'test' && /^Phantoms Combine/.test(b.title || '');

export const isCombineDay = id => own(SESS, id) && SESS[id].day.blocks.some(isCombineBlk);

export const testOf = (sid, type) => state.tests.find(t => t.sid === sid && t.type === type);
