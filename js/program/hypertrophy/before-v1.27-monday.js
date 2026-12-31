import {
  BODYWEIGHT,
  HEAVY_SETS,
  PLATED_BARBELL,
  RAMP_NOTE,
  STOP_NOTE,
  lift,
  superset,
} from '../blocks.js';
/* The Mondays of the Hypertrophy cycle as they were from v1.16.0 to v1.26.0. A workout logged then still shows them, so don't change them. */

/** The blocks that were new in v1.16.0, one list for each of the seven weeks. */
export const OLD_MONDAY = [
  // Week 1
  [
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Hamstring Curl', {
        reps: 8,
        load: 'heavier each set, only the last one hard',
        rpe: '8 on the last set',
      }),
    ]),
    superset('Quads & Hamstrings', { rounds: 6, rest: '60 s' }, [
      lift('Back Squat', { reps: '10–12', load: '60% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 12, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset(
      'Legs & Upper Abs',
      {
        rounds: 3,
        rest: '60 s',
        note: "Hack squat: go all the way down, come halfway up, go back down, then stand. That's one rep.",
      },
      [
        lift('Hack Squat (1.5 Reps)', { reps: 8, rpe: 9 }),
        lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
      ],
    ),
  ],
  // Week 2
  [
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Hamstring Curl', {
        reps: 8,
        load: 'heavier each set, only the last one hard',
        rpe: '8 on the last set',
      }),
    ]),
    superset('Quads & Hamstrings', { rounds: 6, rest: '60 s' }, [
      lift('Back Squat', { reps: '10–12', load: '60% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 12, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset('Legs & Upper Abs', { rounds: 3, rest: '60 s' }, [
      lift('Barbell Walking Lunge', {
        reps: '10 each leg',
        load: 'barbell, your choice for the target RPE',
        rpe: 9,
      }),
      lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
  // Week 3
  [
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Hamstring Curl', {
        reps: 8,
        load: 'heavier each set, only the last one hard',
        rpe: '8 on the last set',
      }),
    ]),
    superset('Quads & Hamstrings', { rounds: 8, rest: '60 s' }, [
      lift('Back Squat', { reps: '10–12', load: '60% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 12, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset(
      'Legs & Upper Abs',
      {
        rounds: 3,
        rest: '60 s',
        note: "Hack squat: go all the way down, come halfway up, go back down, then stand. That's one rep.",
      },
      [
        lift('Hack Squat (1.5 Reps)', { reps: 8, rpe: 9 }),
        lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
      ],
    ),
  ],
  // Week 4
  [
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Hamstring Curl', {
        reps: 8,
        load: 'heavier each set, only the last one hard',
        rpe: '8 on the last set',
      }),
    ]),
    superset('Quads & Hamstrings', { rounds: 4, rest: '60 s' }, [
      lift('Back Squat', { reps: '10–12', load: '60% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 2, rest: '60 s' }, [
      lift('Leg Press', { reps: 12, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset('Legs & Upper Abs', { rounds: 2, rest: '60 s' }, [
      lift('Barbell Walking Lunge', {
        reps: '10 each leg',
        load: 'barbell, your choice for the target RPE',
        rpe: 9,
      }),
      lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
  // Week 5
  [
    superset('Quads & Hamstrings', { rounds: 8, rest: '75 s', note: STOP_NOTE }, [
      lift('Back Squat', { reps: 8, load: '70% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 10, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset(
      'Legs & Upper Abs',
      {
        rounds: 3,
        rest: '60 s',
        note: 'Hack squat: stop just short of locking your knees, so the tension never leaves your legs.',
      },
      [
        lift('Hack Squat (No Lockout)', { reps: 8, rpe: 9 }),
        lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
      ],
    ),
  ],
  // Week 6
  [
    superset('Quads & Hamstrings', { rounds: 8, rest: '75 s', note: STOP_NOTE }, [
      lift('Back Squat', { reps: 6, load: '75% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 10, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset('Legs & Upper Abs', { rounds: 3, rest: '60 s' }, [
      lift('Barbell Walking Lunge', {
        reps: '10 each leg',
        load: 'barbell, your choice for the target RPE',
        rpe: 9,
      }),
      lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
  // Week 7
  [
    superset('Quads & Hamstrings', { rounds: 6, rest: '75 s', note: STOP_NOTE }, [
      lift('Back Squat', { reps: 5, load: '80% of 1RM', rpe: 8 }),
      lift('Hamstring Curl', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Legs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 10, rpe: 9 }),
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
    ]),
    superset(
      'Legs & Upper Abs',
      {
        rounds: 3,
        rest: '60 s',
        note: 'Hack squat: stop just short of locking your knees, so the tension never leaves your legs.',
      },
      [
        lift('Hack Squat (No Lockout)', { reps: 8, rpe: 9 }),
        lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
      ],
    ),
  ],
];
