import { BLANK } from './defaults.js';

/**
 * One logged set. Every number is stored in pounds, reps and seconds; a field the movement doesn't log is missing.
 * @typedef {object} LoggedSet
 * @property {number|string} [w] weight in pounds
 * @property {number|string} [r] reps
 * @property {number|string} [t] time in seconds
 * @property {boolean} [ok] checked off
 * @property {number} [at] when it was checked off
 * @property {string} [id]
 */

/**
 * What was logged in one session. Besides the keys below, it has one list of sets per exercise: the block's letter ("D"), or
 * the letter and the exercise's place in the block ("E:0").
 * @typedef {Record<string, any>} SessionLog
 * @property {string} [_date] the day of the first logged set
 * @property {Record<string, string>} [_names] the exercise each list belongs to
 * @property {Record<string, true>} [_bd] blocks marked done by hand
 * @property {number} [_u] last changed
 */

/**
 * Everything the app saves. js/store/defaults.js says what each part means and how it starts.
 * @typedef {ReturnType<typeof BLANK> & { _saved?: number }} State
 */

/** The user's data. Read it anywhere; after changing it, call save(). @type {State} */
export let state = BLANK();

/** Replaces the whole state: after loading, an import or an erase. */
export function setState(next) {
  state = next;
}
