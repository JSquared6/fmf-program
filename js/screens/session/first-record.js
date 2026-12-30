import { isDone } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { sessMark, sessUi } from '../../training/workout-state.js';

// One banner per lift or test per workout. Kept with the workout under way (settings.ui.sess), so a reload doesn't show it twice.
const recSeen = new Set();

export function firstRecord(sid, key) {
  if (!sessUi(sid) && !isDone(sid)) sessMark(sid);
  const u = sessUi(sid),
    k = `${sid}|${key}`;
  if (!u) {
    if (recSeen.has(k)) return false;
    recSeen.add(k);
    return true;
  }
  if ((u.rec || []).includes(key)) return false;
  u.rec = [...(u.rec || []), key];
  save();
  return true;
}
