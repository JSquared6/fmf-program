/* The workout being edited. The editor and the exercise picker share it. */

/** @type {{ id: string, name: string, notes: string, items: object[], _for: string }|null} _for: the address it was opened with */
export let draft = null;

/** Starts editing a workout, or stops with null. */
export function setDraft(workout) {
  draft = workout;
}

/** An exercise as a new card shows it: 3 sets of 8. */
export const blankItem = () => ({ name: '', sets: '3', reps: '8', rest: '90 s', load: '' });

/** True while nobody changed the numbers of a new card. */
export function isUntouched({ sets, reps, rest }) {
  const blank = blankItem();
  return sets === blank.sets && reps === blank.reps && rest === blank.rest;
}
