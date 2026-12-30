import { DB } from '../storage/database.js';
import { hydrate } from '../storage/hydrate.js';
import { entryCount, hasData } from '../storage/persist.js';

// After start() has read the data: has this person saved anything of their own? Opening the app once doesn't count.
// Without the database (blocked, or too slow to open) there may be records we can't see, so that counts as yes.
export function hasStarted(s) {
  if (
    !DB.db ||
    s.settings.welcomed ||
    hasData() ||
    entryCount() ||
    s.routines.length ||
    s.runs.length
  )
    return true;
  if ([s.libDone, s.notes].some(o => Object.keys(o).length)) return true;
  const own = x =>
    JSON.stringify({ ...x.settings, splashSeen: true, lastSeenVersion: '' }) +
    JSON.stringify([x.goals, x.profile]);
  return own(s) !== own(hydrate(null));
}
