import {
  BODYWEIGHT,
  HEAVY_SETS,
  RAMP_NOTE,
  asManyAsPossible,
  lift,
  oneLift,
  proneSprints,
  superset,
} from '../blocks.js';
/* Hypertrophy cycle, Friday: deadlift and back. The mobility flow and the warm-up before it, and the optional run after it, are added in weeks.js. */

/** The blocks of Friday, one list for each of the seven weeks. */
export const FRIDAY = [
  // Week 1
  [
    proneSprints({ sets: 4 }),
    superset('Hamstrings & Upper Back', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Double-Kettlebell Bent-Over Row', {
        reps: 10,
        load: 'at least 50% of your bodyweight (both bells together)',
      }),
    ]),
    superset('Lats & Upper Back', { rounds: 5, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, load: 'at least 65% of your bodyweight' }),
      lift('Triangle Bar Row', { reps: 12, load: 'at least 75% of your bodyweight' }),
    ]),
    superset('Full Body & Lats', { rounds: 3, rest: '90 s' }, [
      lift('Single-Bell Complex', {
        reps: '1 round',
        load: 'one kettlebell you can press for every rep',
        rpe: 7,
      }),
      lift('Pull-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
    ]),
    superset('Upper Abs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Kneeling Rope Cable Crunch', { reps: '10–12', rpe: 8 }),
      lift('Incline Garhammer Raise', { reps: '12–15', load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
  // Week 2
  [
    proneSprints({ sets: 4 }),
    superset('Hamstrings & Lats', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Triangle Bar Pulldown', { reps: 12, load: 'at least 65% of your bodyweight' }),
    ]),
    superset('Hamstrings & Lats', { rounds: 6, rest: '60 s' }, [
      lift('Deadlift', { reps: 6, load: '55% of 1RM' }),
      lift('Lat Sweep', { reps: 15, load: 'at least 45% of your bodyweight' }),
    ]),
    asManyAsPossible('Sandbag Get-Up AMRAP', { minutes: 15, what: 'reps' }, [
      'Sandbag Get-Up: sets of 4, with a 40–60 lb sandbag (RPE 6)',
    ]),
  ],
  // Week 3
  [
    proneSprints({ sets: 4 }),
    superset('Hamstrings & Lats', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Kettlebell Swing', { reps: 12, load: 'about 25% of your bodyweight' }),
      lift('Pull-Up', { reps: '40% of your Combine pull-up max (round up)', load: BODYWEIGHT }),
    ]),
    superset('Upper Back & Lats', { rounds: 5, rest: '60 s' }, [
      lift('Double-Kettlebell Bent-Over Row', { reps: 10, rpe: 9 }),
      lift('Lat Pulldown (Reverse Grip)', { reps: 10, rpe: 9 }),
      lift('Pull-Up', { reps: '40% of your Combine pull-up max (round up)', load: BODYWEIGHT }),
    ]),
    asManyAsPossible('Full Body AMRAP', { minutes: 25 }, [
      'Sandbag Get-Up: 6 reps, 3 each side, 40–60 lb sandbag',
      'Sandbag Snatch: 6 reps, 40–60 lb sandbag',
      'Pull-Up: 40% of your Combine pull-up max (round up)',
    ]),
  ],
  // Week 4
  [
    proneSprints({ sets: 3 }),
    superset('Hamstrings & Lats', { rounds: 4, rest: '2 min', note: RAMP_NOTE }, [
      lift('Deadlift', HEAVY_SETS),
      lift('Pull-Up', {
        reps: '40% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Hamstrings & Upper Back', { rounds: 6, rest: '60 s' }, [
      lift('Hex Bar Deadlift', { reps: 6, load: '70% of your deadlift 1RM' }),
      lift('Double-Kettlebell Bent-Over Row', { reps: '8–12', load: 'very heavy' }),
    ]),
    superset('Shoulders & Hamstrings', { rounds: 5, rest: '60 s' }, [
      lift('Overhead Press', {
        reps: 8,
        load: 'at least 45% of your bodyweight',
        how: 'With a barbell.',
      }),
      lift('Kettlebell Swing', { reps: 12, rpe: 6 }),
    ]),
    superset('Full Body & Abs', { rounds: 4, rest: '60 s' }, [
      lift('Turkish Get-Up', {
        reps: '2 each side',
        load: 'a kettlebell, as heavy as is safe',
        rpe: 9,
      }),
      lift('Kneeling Rope Cable Crunch', { reps: '10–12', rpe: 9 }),
    ]),
  ],
  // Week 5
  [
    proneSprints({ sets: 4 }),
    oneLift('Deadlift', {
      sets: 10,
      reps: 6,
      load: '75% of 1RM',
      rest: '2 min',
      note: 'Stop if a rep slows down or your back rounds, and record the sets you finished.',
    }),
    superset('Upper Back & Lats', { rounds: 5, rest: '60 s' }, [
      lift('Triangle Bar Row', { reps: 12, load: 'at least 85% of your bodyweight' }),
      lift('Lat Sweep', { reps: 12, load: 'at least 55% of your bodyweight' }),
    ]),
    superset('Upper Abs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Kneeling Rope Cable Crunch', { reps: '10–12', rpe: 8 }),
      lift('Incline Garhammer Raise', { reps: '12–15', load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
  // Week 6
  [
    superset('Hamstrings & Lats', { rounds: 10, rest: '90 s' }, [
      lift('Deadlift', { reps: 6, load: '75% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '25% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Lats & Abs', { rounds: 3, rest: '60 s' }, [
      lift('Lat Pulldown (Wide Grip)', { reps: '12–15', rpe: 8 }),
      lift('Kneeling Rope Cable Crunch', { reps: '12–15', rpe: 8 }),
    ]),
    asManyAsPossible('Combine Carry AMRAP', { minutes: 20 }, [
      'Farmer Carry: 100m in your 25m lane (2 × 53 lb M / 2 × 35 lb F)',
      'Bear-Hug Carry: 100m in your 25m lane (60 lb M / 40 lb F sandbag)',
      'Sprint: 100m in your 25m lane',
      'Double-Kettlebell Push Press: 8 reps (2 × 53 lb M / 2 × 35 lb F)',
    ]),
  ],
  // Week 7
  [
    proneSprints({ sets: 4 }),
    superset('Hamstrings & Lats', { rounds: 6, rest: '90 s' }, [
      lift('Deadlift', { reps: 5, load: '80% of 1RM', rpe: 8 }),
      lift('Pull-Up', {
        reps: '45% of your Combine pull-up max (round up)',
        load: BODYWEIGHT,
        rpe: 7,
      }),
    ]),
    superset('Quads & Lower Back', { rounds: 3, rest: '60 s' }, [
      lift('Front Squat', { reps: 8, rpe: 8 }),
      lift('Bench Reverse Hyper', { reps: 15, load: BODYWEIGHT, rpe: 8 }),
    ]),
    oneLift('Single-Bell Complex', {
      sets: 3,
      reps: '1 round',
      load: 'one kettlebell you can press for every rep',
      rpe: 7,
      rest: '90 s',
    }),
    superset('Upper Abs & Lower Abs', { rounds: 3, rest: '60 s' }, [
      lift('Kneeling Rope Cable Crunch', { reps: '10–12', rpe: 8 }),
      lift('Reverse Sit-Up', { reps: '12–15', load: BODYWEIGHT, rpe: 8 }),
    ]),
  ],
];
