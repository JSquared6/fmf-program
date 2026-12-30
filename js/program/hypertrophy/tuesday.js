import { REAR_DELT } from '../flows/flow-list.js';
import {
  BODYWEIGHT,
  HEAVY_SETS,
  PLATED_BARBELL,
  RAMP_NOTE,
  circuit,
  lift,
  oneLift,
  superset,
} from '../blocks.js';
/* Hypertrophy cycle, Tuesday: chest and shoulders. The mobility flow and the warm-up before it, and the optional run after it, are added in weeks.js. */

/** The blocks of Tuesday, one list for each of the seven weeks. */
export const TUESDAY = [
  // Week 1
  [
    superset('Chest & Lats', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Bench Press', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '30% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 7,
      }),
    ]),
    superset(
      'Chest & Shoulders',
      { rounds: 5, rest: 'none. Go as fast as you can with good form.' },
      [
        lift('Incline Bench Press', {
          reps: 10,
          load: '60% of your bench press 1RM',
          how: 'Barbell or dumbbells.',
        }),
        lift('Overhead Press', {
          reps: 10,
          load: '40% of your bench press 1RM',
          how: 'Barbell or dumbbells.',
        }),
        lift('Chest-Focused Dip', { reps: '20 / 15 / 12 / 8 / 5', load: BODYWEIGHT }),
      ],
    ),
    superset('Shoulders', { rounds: 3, rest: '60 s' }, [
      lift('Push Press', {
        reps: '8–12',
        load: 'at least 60% of your bodyweight',
        how: 'With a barbell.',
      }),
      lift('Dumbbell Lateral Raise', {
        reps: 'to failure',
        load: 'at least 20% of your bodyweight (both dumbbells together)',
      }),
    ]),
    oneLift('Ab Rollout', { sets: 3, reps: '10–12', load: PLATED_BARBELL, rpe: 7, rest: '60 s' }),
  ],
  // Week 2
  [
    superset('Chest & Lats', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Bench Press', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '35% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 7,
      }),
    ]),
    circuit('Shoulder and Chest', { minutes: 30 }, [
      'Push Press, barbell or dumbbells, at least 55% of your bodyweight',
      'Push-Up, strict form',
      'Chest-Focused Dip',
    ]),
    superset('Side Delts & Abs', { rounds: 3, rest: '60 s' }, [
      lift('Dumbbell Lateral Raise', {
        reps: 8,
        load: 'at least 15% of your bodyweight (both dumbbells together)',
      }),
      lift('Ab Rollout', { reps: '10–12', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
  // Week 3
  [
    superset('Chest & Lats', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Bench Press', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '40% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 7,
      }),
    ]),
    superset('Upper Chest & Chest', { rounds: 5, rest: '90 s' }, [
      lift('Incline Dumbbell Press', { reps: '10–12', load: '40% of your bench press 1RM' }),
      lift('Deficit Push-Up', {
        reps: '35 / 30 / 25 / 20 / 15',
        load: BODYWEIGHT,
        how: 'Hands on two dumbbells, so your chest goes below them.',
      }),
    ]),
    superset('Shoulders', { rounds: 3, rest: '60 s' }, [
      lift('Arnold Press', { reps: '10–12', rpe: 9 }),
      lift('Dumbbell Lateral Raise', {
        reps: 12,
        load: 'at least 25% of your bodyweight (both dumbbells together)',
      }),
    ]),
    superset('Upper Abs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Kneeling Rope Cable Crunch', { reps: '10–12', rpe: 8 }),
      lift('Incline Garhammer Raise', { reps: '12–15', load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
  // Week 4
  [
    superset('Chest & Lats', { rounds: 8, rest: '2 min' }, [
      lift('Bench Press', { reps: 8, load: '70% of 1RM' }),
      lift('Pull-Up', {
        reps: '35% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 7,
      }),
    ]),
    superset('Traps & Shoulders', { rounds: 5, rest: '60 s' }, [
      lift('Upright Row', {
        reps: 12,
        load: 'at least 35% of your bodyweight',
        how: 'With a barbell.',
      }),
      lift('Arnold Press', {
        reps: 12,
        load: 'at least 45% of your bodyweight (both dumbbells together)',
      }),
    ]),
    superset('Chest & Abs', { rounds: 3, rest: '60 s' }, [
      lift('Chest-Focused Dip', { reps: 'to failure', load: BODYWEIGHT }),
      lift('Weighted Push-Up', { reps: 'to failure', load: '25–45 lb' }),
      lift('Ab Rollout', { reps: 'to failure', load: PLATED_BARBELL }),
    ]),
  ],
  // Week 5
  [
    superset('Chest & Lats', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Bench Press', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '45% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 8,
      }),
    ]),
    superset('Upper Chest & Chest', { rounds: 6, rest: '60 s' }, [
      lift('Incline Bench Press', { reps: 8, rpe: '7–8', how: 'Barbell or dumbbells.' }),
      lift('Dumbbell Fly', {
        reps: 12,
        load: 'at least 25% of your bodyweight (both dumbbells together)',
      }),
    ]),
    superset('Shoulders', { rounds: 5, rest: '45 s' }, [
      lift('Seated Dumbbell Shoulder Press', {
        reps: '15 / 15 / 8 / 8 / 8',
        load: 'heavy on the sets of 8',
      }),
      lift('Dumbbell Lateral Raise', {
        reps: 12,
        load: 'at least 25% of your bodyweight (both dumbbells together)',
      }),
    ]),
    oneLift('Ab Rollout', { sets: 3, reps: '8–10', load: PLATED_BARBELL, rpe: 7, rest: '60 s' }),
  ],
  // Week 6
  [
    superset('Chest & Lats', { rounds: 10, rest: '75 s' }, [
      lift('Bench Press', { reps: 6, load: '75% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '45% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 8,
      }),
    ]),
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
      { rounds: 3, rest: '45 s', note: 'Last set of lateral raises: drop set.' },
      [
        lift('Dumbbell Lateral Raise', { reps: 15, rpe: 9 }),
        lift(REAR_DELT, { reps: 15, rpe: '7–8' }),
      ],
    ),
  ],
  // Week 7
  [
    superset('Chest & Lats', { rounds: 6, rest: '75 s' }, [
      lift('Bench Press', { reps: 5, load: '80% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '45% of your Combine pull-up max (round up)',
        load: 'bodyweight, or the 20 lb vest once your Combine max is 15+',
        rpe: 8,
      }),
    ]),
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
