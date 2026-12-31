import {
  BODYWEIGHT,
  HEAVY_SETS,
  PLATED_BARBELL,
  RAMP_NOTE,
  WALK_BACK,
  jumpsAndSprints,
  lift,
  oneLift,
  superset,
} from '../blocks.js';
/* Hypertrophy cycle, Monday: legs. The mobility flow and the warm-up before it, and the optional run after it, are added in weeks.js. */

/** The blocks of Monday, one list for each of the seven weeks. */
export const MONDAY = [
  // Week 1
  [
    oneLift('Broad Jump', { sets: 4, reps: 2, load: BODYWEIGHT, rpe: 8, rest: WALK_BACK }),
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Deficit RDL', {
        reps: '10–12',
        load: '45% of your deadlift 1RM',
        how: 'From a 6 inch deficit. New to it? Start at 3 inches.',
      }),
    ]),
    superset('Quads & Glutes', { rounds: 6, rest: '60 s' }, [
      lift('Back Squat', { reps: 8, load: '65% of 1RM' }),
      lift('Leg Press', { reps: '10–12', load: '95% of your back squat 1RM' }),
    ]),
    superset(
      'Quads & Lower Abs',
      {
        rounds: 6,
        rest: '60 s',
        note: "Hack squat: go all the way down, come halfway up, go back down, then stand. That's one rep.",
      },
      [
        lift('Hack Squat (1.5 Reps)', { reps: 4, load: '70% of your back squat 1RM' }),
        lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
      ],
    ),
  ],
  // Week 2
  [
    jumpsAndSprints({ rounds: 4 }),
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Double-Kettlebell RDL', {
        reps: 8,
        load: '40% of your deadlift 1RM, both bells together',
      }),
    ]),
    superset(
      'Quads & Glutes',
      {
        rounds: 5,
        rest: '90 s',
        note: "Hack squat: go all the way down, come halfway up, go back down, then stand. That's one rep.",
      },
      [
        lift('Back Squat', { reps: 8, load: '65% of 1RM' }),
        lift('Hack Squat (1.5 Reps)', { reps: 12, load: '75% of your back squat 1RM' }),
        lift('Leg Press', { reps: 'as many as you can', load: '85% of your back squat 1RM' }),
      ],
    ),
    superset('Legs & Abs', { rounds: 3, rest: '60 s' }, [
      lift('Leg Extension', { reps: 15, rpe: 7 }),
      lift('Hamstring Curl', { reps: 20, rpe: 7 }),
      lift('Hanging Knee Raise with Twist', { reps: '8 each side', load: BODYWEIGHT }),
    ]),
  ],
  // Week 3
  [
    jumpsAndSprints({ rounds: 4 }),
    superset('Quads & Hamstrings', { rounds: 4, rest: '90 s', note: RAMP_NOTE }, [
      lift('Back Squat', HEAVY_SETS),
      lift('Deficit RDL', {
        reps: 8,
        load: '45% of your deadlift 1RM',
        how: 'From a 6 inch deficit. New to it? Start at 3 inches.',
      }),
    ]),
    superset('Glutes & Hamstrings', { rounds: 8, rest: '60 s' }, [
      lift('Barbell Walking Lunge', { reps: '8 each leg', load: '30% of your back squat 1RM' }),
      lift('Deficit RDL', {
        reps: 8,
        load: '45% of your deadlift 1RM',
        how: 'From a 6 inch deficit. New to it? Start at 3 inches.',
      }),
    ]),
    superset('Upper Abs & Lower Abs', { rounds: 4, rest: '60 s' }, [
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
      lift('Ab Rollout', { reps: '8–10', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
  // Week 4
  [
    jumpsAndSprints({ rounds: 3 }),
    oneLift('Back Squat', { sets: 4, ...HEAVY_SETS, rest: '90 s', note: RAMP_NOTE }),
    superset('Quads & Hamstrings', { rounds: 8, rest: '2 min' }, [
      lift('Back Squat', { reps: 6, load: '75% of 1RM' }),
      lift('Barbell RDL', { reps: 6, load: '55% of your deadlift 1RM' }),
    ]),
    superset(
      'Legs & Abs',
      {
        rounds: 3,
        rest: '60 s',
        note: 'Hack squat: stop just short of locking your knees, so the tension never leaves your legs.',
      },
      [
        lift('Walking Lunge', {
          reps: '20 each leg',
          load: 'at least 25% of your bodyweight',
          how: 'Barbell or dumbbells.',
        }),
        lift('Hack Squat (No Lockout)', { reps: 8, rpe: '8–9' }),
        lift('Hanging Knee Raise with Twist', { reps: '8 each side', load: BODYWEIGHT }),
      ],
    ),
  ],
  // Week 5
  [
    jumpsAndSprints({ rounds: 4 }),
    oneLift('Back Squat', { sets: 4, ...HEAVY_SETS, rest: '90 s', note: RAMP_NOTE }),
    oneLift('Front Squat', {
      sets: 1,
      reps: 'to failure (12–20 reps)',
      load: 'a weight you could lift 12–20 times',
      rpe: 10,
      rest: '2 min',
      note: 'One all-out set. Set the safety bars first.',
    }),
    oneLift('Back Squat', {
      sets: 5,
      reps: 'as many as you can',
      load: '55% of 1RM',
      rest: '2 min',
    }),
    oneLift('Leg Press', { sets: 5, reps: 6, load: '85% of your back squat 1RM', rest: '90 s' }),
    oneLift('Hanging Leg Raise', { sets: 3, reps: '8–12', load: BODYWEIGHT, rpe: 8, rest: '60 s' }),
  ],
  // Week 6
  [
    jumpsAndSprints({ rounds: 4 }),
    oneLift('Back Squat', {
      sets: 12,
      reps: 6,
      load: '75% of 1RM',
      rest: '2 min',
      note: 'Stop if a rep slows down or your back rounds, and record the sets you finished.',
    }),
    superset('Quads & Hamstrings', { rounds: 4, rest: '60 s' }, [
      lift('Leg Extension', { reps: 15, rpe: 8 }),
      lift('Hamstring Curl', { reps: 22, rpe: 8 }),
    ]),
    superset('Upper Abs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Hanging Knee Raise with Twist', { reps: '8–10 each side', load: BODYWEIGHT, rpe: 9 }),
      lift('Ab Rollout', { reps: '12–15', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
  // Week 7
  [
    jumpsAndSprints({ rounds: 4 }),
    superset('Quads & Hamstrings', { rounds: 6, rest: '75 s' }, [
      lift('Back Squat', { reps: 5, load: '80% of 1RM', rpe: 8 }),
      lift('Double-Kettlebell RDL', { reps: '10–12', rpe: 7 }),
    ]),
    superset('Quads & Glutes', { rounds: 3, rest: '60 s' }, [
      lift('Leg Press', { reps: 10, rpe: 9 }),
      lift('Rear-Foot-Elevated Split Squat', { reps: '8 each leg', rpe: 8 }),
    ]),
    superset('Upper Abs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Hanging Leg Raise', { reps: '8–12', load: BODYWEIGHT, rpe: 8 }),
      lift('Ab Rollout', { reps: '6–8', load: PLATED_BARBELL, rpe: 7 }),
    ]),
  ],
];
