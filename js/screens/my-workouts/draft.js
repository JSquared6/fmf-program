export let draft = null; // the workout being edited

export function setDraft(workout) {
  draft = workout;
}

export const blankItem = () => ({ name: '', sets: '3', reps: '8', rest: '90 s', load: '' });
