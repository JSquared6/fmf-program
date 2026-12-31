import { DB } from '../storage/database.js';
import { hydrate } from '../storage/hydrate.js';
import { entryCount, hasData } from '../storage/persist.js';

/** The settings, goals and profile as text, without what opening the app once changes by itself. */
const choicesOf = ({ settings, goals, profile }) =>
  JSON.stringify([{ ...settings, splashSeen: true, lastSeenVersion: '' }, goals, profile]);

/**
 * True when this person has saved anything of their own; opening the app once doesn't count. Asked after the data was read.
 * Without the database (blocked, or too slow to open) there may be records we can't see, so that counts as yes.
 * @param {import('../store/state.js').State} saved
 */
export function hasStarted(saved) {
  if (!DB.db || saved.settings.welcomed || hasData() || entryCount()) return true;
  if (saved.routines.length || saved.runs.length) return true;
  if ([saved.libDone, saved.notes].some(records => Object.keys(records).length)) return true;
  return choicesOf(saved) !== choicesOf(hydrate(null));
}
