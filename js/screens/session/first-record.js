import { isDone } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { sessMark, sessUi } from '../../training/workout-state.js';

/** The records shown for workouts that aren't in progress any more, as "session|lift". */
const shownRecords = new Set();

/**
 * True the first time a lift or test sets a record in a workout: one banner each. It's kept with the workout in progress
 * (settings.ui.sess.rec), so a reload doesn't show it twice.
 * @param {string} sid
 * @param {string} what the exercise, or "test:…"
 */
export function firstRecord(sid, what) {
  if (!sessUi(sid) && !isDone(sid)) sessMark(sid);
  const open = sessUi(sid);
  if (!open) {
    const key = `${sid}|${what}`;
    const isFirst = !shownRecords.has(key);
    shownRecords.add(key);
    return isFirst;
  }
  if (open.rec?.includes(what)) return false;
  open.rec = [...(open.rec || []), what];
  save();
  return true;
}
