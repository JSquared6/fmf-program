import { own } from '../lib/objects.js';
import { state } from './state.js';

/** True for a logged set that holds something: a number, or a check mark. */
export const isFilledSet = set => !!set && !!(set.w || set.r || set.t || set.ok);

/** The lists of sets in a session's log, without the keys about the whole session (they start with "_"). */
export const setLists = log =>
  Object.entries(log).filter(([key, sets]) => !key.startsWith('_') && Array.isArray(sets));

/** Every set logged in a session, all exercises together. */
export function setsOf(id) {
  const log = own(state.logs, id) ? state.logs[id] : {};
  return setLists(log)
    .flatMap(([, sets]) => sets)
    .filter(Boolean);
}
