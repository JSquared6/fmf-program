import { REAR_DELT } from '../flows/flow-list.js';
import { lift, superset } from '../blocks.js';
/* The Tuesdays of the Hypertrophy cycle as they were from v1.16.0 to v1.26.0. A workout logged then still shows them, so don't change them. */

/** The blocks that were new in v1.16.0, one list for each of the seven weeks. */
export const OLD_TUESDAY = [
  // Week 1
  [
    superset('Chest & Upper Back', { rounds: 6, rest: '60 s' }, [
      lift('Incline Bench Press (Barbell)', {
        reps: '10–12',
        load: 'a weight you could lift about 15 times fresh',
        rpe: 8,
      }),
      lift('Triangle Bar Row', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Shoulders & Chest', { rounds: 3, rest: '60 s' }, [
      lift('Seated Dumbbell Shoulder Press', { reps: '10–12', rpe: 9 }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset('Side Delts & Rear Delts', { rounds: 3, rest: '45 s' }, [
      lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
      lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
    ]),
  ],
  // Week 2
  [
    superset('Chest & Upper Back', { rounds: 6, rest: '60 s' }, [
      lift('Incline Dumbbell Press', {
        reps: '10–12',
        load: 'a weight you could lift about 15 times fresh',
        rpe: 8,
      }),
      lift('Triangle Bar Row', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Shoulders & Chest', { rounds: 3, rest: '60 s' }, [
      lift('Push Press', { reps: '8–10', load: 'barbell, your choice for the target RPE', rpe: 9 }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset('Side Delts & Rear Delts', { rounds: 3, rest: '45 s' }, [
      lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
      lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
    ]),
  ],
  // Week 3
  [
    superset('Chest & Upper Back', { rounds: 8, rest: '60 s' }, [
      lift('Incline Bench Press (Barbell)', {
        reps: '10–12',
        load: 'a weight you could lift about 15 times fresh',
        rpe: 8,
      }),
      lift('Triangle Bar Row', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Shoulders & Chest', { rounds: 3, rest: '60 s' }, [
      lift('Arnold Press', { reps: '10–12', rpe: 9 }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset(
      'Side Delts & Rear Delts',
      { rounds: 3, rest: '45 s', note: 'Last round: drop set on the lateral raise.' },
      [
        lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
        lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
      ],
    ),
  ],
  // Week 4
  [
    superset('Chest & Upper Back', { rounds: 4, rest: '60 s' }, [
      lift('Incline Dumbbell Press', {
        reps: '10–12',
        load: 'a weight you could lift about 15 times fresh',
        rpe: 8,
      }),
      lift('Triangle Bar Row', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Shoulders & Chest', { rounds: 2, rest: '60 s' }, [
      lift('Overhead Press', {
        reps: '8–10',
        load: 'barbell, your choice for the target RPE',
        rpe: 9,
      }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset('Side Delts & Rear Delts', { rounds: 2, rest: '45 s' }, [
      lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
      lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
    ]),
  ],
  // Week 5
  [
    superset('Shoulders & Chest', { rounds: 3, rest: '60 s' }, [
      lift('Dumbbell Push Press', { reps: '8–12', rpe: 9 }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset('Side Delts & Rear Delts', { rounds: 3, rest: '45 s' }, [
      lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
      lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
    ]),
  ],
  // Week 6
  [
    superset('Shoulders & Chest', { rounds: 3, rest: '60 s' }, [
      lift('Overhead Press', {
        reps: '8–10',
        load: 'barbell, your choice for the target RPE',
        rpe: 9,
      }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset(
      'Side Delts & Rear Delts',
      { rounds: 3, rest: '45 s', note: 'Last round: drop set on the lateral raise.' },
      [
        lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
        lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
      ],
    ),
  ],
  // Week 7
  [
    superset('Shoulders & Chest', { rounds: 3, rest: '60 s' }, [
      lift('Arnold Press', { reps: '10–12', rpe: 9 }),
      lift('Dumbbell Fly', { reps: 12, rpe: 9 }),
    ]),
    superset('Side Delts & Rear Delts', { rounds: 3, rest: '45 s' }, [
      lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
      lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
    ]),
  ],
];
