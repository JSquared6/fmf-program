import { withLetters } from './blocks.js';
import { REAR_DELT } from './flows/flow-list.js';
/* Tools to change the book's program for the app: a cycle, a day, or a line of text. */

/** A cycle of the book by its name: 'Hypertrophy', 'Power', 'Strength'. */
export const cycleOf = name => TY.cycles.find(cycle => cycle.name === name);

/** The rear delt fly took the place of the weighted face pull, everywhere (v1.13.0). Banded face pulls stay. */
export function replaceFacePulls(blocks) {
  for (const { exercises = [] } of blocks)
    for (const exercise of exercises) if (exercise.name === 'Face Pull') exercise.name = REAR_DELT;
}

/**
 * Changes one day of a week. The old day is kept as `was`: a workout logged before the change still shows what was done
 * (loggedDay() in sessions.js).
 * @param {object} week
 * @param {string} name "Monday"
 * @param {(day: object) => object} change what is new, from the old day: { blocks }, and maybe { session, objective }
 */
export function changeDay(week, name, change) {
  const index = week.days.findIndex(({ day }) => day === name);
  const was = week.days[index];
  const day = { ...was, ...change(was), was };
  day.blocks = withLetters(day.blocks);
  week.days[index] = day;
}

/**
 * Replaces text in one property.
 * @param {object} owner
 * @param {string} property
 * @param {[string|RegExp, string][]} replacements what it says, and what it should say
 */
export function replaceText(owner, property, replacements) {
  for (const [from, to] of replacements) owner[property] = owner[property].replace(from, to);
}

/** Changes every text in a value: a string, or a list or object with strings at any depth. Returns a copy. */
export function mapText(value, change) {
  if (typeof value === 'string') return change(value);
  if (Array.isArray(value)) return value.map(item => mapText(item, change));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, mapText(item, change)]),
  );
}

/** Where a page of the exercise library is in TY.exercises, or -1. */
export const pageIndex = title => TY.exercises.findIndex(page => page.title === title);
