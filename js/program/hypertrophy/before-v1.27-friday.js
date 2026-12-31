import { BODYWEIGHT, HEAVY_SETS, RAMP_NOTE, STOP_NOTE, lift, superset } from '../blocks.js';
/* The Fridays of the Hypertrophy cycle as they were from v1.16.0 to v1.26.0. A workout logged then still shows them, so don't change them. */

/** The blocks that were new in v1.16.0, one list for each of the seven weeks. */
export const OLD_FRIDAY = [
  // Week 1
  [
    superset('Hamstrings & Lats', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Hamstrings & Quads', { rounds: 4, rest: '60 s' }, [
      lift('Deficit RDL', {
        reps: '8–10',
        load: 'barbell, your choice for the target RPE',
        rpe: 8,
      }),
      lift('Leg Extension', { reps: 15, rpe: 9 }),
    ]),
  ],
  // Week 2
  [
    superset('Hamstrings & Lats', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Hamstrings & Quads', { rounds: 4, rest: '60 s' }, [
      lift('Deficit RDL', {
        reps: '8–10',
        load: 'barbell, your choice for the target RPE',
        rpe: 8,
      }),
      lift('Leg Extension', { reps: 15, rpe: 9 }),
    ]),
  ],
  // Week 3
  [
    superset('Hamstrings & Lats', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Hamstrings & Quads', { rounds: 5, rest: '60 s' }, [
      lift('Deficit RDL', {
        reps: '8–10',
        load: 'barbell, your choice for the target RPE',
        rpe: 8,
      }),
      lift('Leg Extension', { reps: 15, rpe: 9 }),
    ]),
  ],
  // Week 4
  [
    superset(
      'Hamstrings & Lats',
      { rounds: 4, rest: '2 min', note: 'Hex bar this week. Sets 1–3 are your ramp.' },
      [
        lift('Hex Bar Deadlift', {
          reps: '5 / 3 / 3 / 3',
          load: 'ramp up to a heavy set of 3 at RPE 8',
          rpe: '8 on the last set',
        }),
        lift('Pull-Up', {
          reps: '25% of your Combine pull-up max (round up)',
          load: BODYWEIGHT,
          rpe: 7,
        }),
      ],
    ),
    superset('Hamstrings & Quads', { rounds: 3, rest: '60 s' }, [
      lift('Deficit RDL', {
        reps: '8–10',
        load: 'barbell, your choice for the target RPE',
        rpe: 8,
      }),
      lift('Leg Extension', { reps: 15, rpe: 9 }),
    ]),
  ],
  // Week 5
  [
    superset('Hamstrings & Lats', { rounds: 6, rest: '90 s', note: STOP_NOTE }, [
      lift('Deadlift', { reps: 8, load: '70% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Quads & Lower Back', { rounds: 3, rest: '60 s' }, [
      lift('Front Squat', { reps: 8, rpe: 8 }),
      lift('Bench Reverse Hyper', { reps: 15, load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
  // Week 6
  [
    superset('Hamstrings & Lats', { rounds: 8, rest: '90 s', note: STOP_NOTE }, [
      lift('Deadlift', { reps: 6, load: '75% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Quads & Lower Back', { rounds: 3, rest: '60 s' }, [
      lift('Front Squat', { reps: 8, rpe: 8 }),
      lift('Bench Reverse Hyper', { reps: 15, load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
  // Week 7
  [
    superset('Hamstrings & Lats', { rounds: 6, rest: '90 s', note: STOP_NOTE }, [
      lift('Deadlift', { reps: 5, load: '80% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Quads & Lower Back', { rounds: 3, rest: '60 s' }, [
      lift('Front Squat', { reps: 8, rpe: 8 }),
      lift('Bench Reverse Hyper', { reps: 15, load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
];
