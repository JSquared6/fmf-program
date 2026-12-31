import { BODYWEIGHT, lift, longArmSuperset, superset } from '../blocks.js';
/* The Thursdays of the Hypertrophy cycle as they were from v1.16.0 to v1.26.0. A workout logged then still shows them, so don't change them. */

/** The blocks that were new in v1.16.0, one list for each of the seven weeks. */
export const OLD_THURSDAY = [
  // Week 1
  [
    superset('Lats & Upper Back', { rounds: 4, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Double-Kettlebell Bent-Over Row', {
        reps: 10,
        load: 'bell size for the target RPE',
        rpe: 8,
      }),
    ]),
    superset('Lats', { rounds: 3, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    superset('Biceps & Triceps', { rounds: 6, rest: '45 s' }, [
      lift('EZ-Bar Curl', { reps: '10–12', rpe: 8 }),
      lift('Rope Pushdown', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Biceps & Triceps', { rounds: 3, rest: '60 s' }, [
      lift('Incline Dumbbell Curl', { reps: '8–12', rpe: 9 }),
      lift('EZ-Bar Skull Crusher', { reps: '8–12', rpe: 9 }),
    ]),
  ],
  // Week 2
  [
    superset('Lats & Upper Back', { rounds: 4, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Incline Dumbbell Row', { reps: 10, rpe: 8 }),
    ]),
    superset('Lats', { rounds: 3, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    longArmSuperset({ minutes: 28 }, ['EZ-Bar Curl', 'Rope Pushdown', 'Hammer Curl', 'Bench Dip']),
  ],
  // Week 3
  [
    superset('Lats & Upper Back', { rounds: 4, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Double-Kettlebell Bent-Over Row', {
        reps: 10,
        load: 'bell size for the target RPE',
        rpe: 8,
      }),
    ]),
    superset('Lats', { rounds: 3, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    superset('Biceps & Triceps', { rounds: 8, rest: '45 s' }, [
      lift('Hammer Curl', { reps: '10–12', rpe: 8 }),
      lift('EZ-Bar Skull Crusher', { reps: '10–12', rpe: 8 }),
    ]),
    superset(
      'Biceps & Triceps',
      {
        rounds: 4,
        rest: '20 s',
        note: 'Slow tempo, keep tension the whole set. Last round: drop set on both.',
      },
      [
        lift('Cable Curl', { reps: '15–20', load: 'light, constant tension', rpe: 8 }),
        lift('Rope Pushdown', { reps: '15–20', load: 'light, constant tension', rpe: 8 }),
      ],
    ),
  ],
  // Week 4
  [
    superset('Lats & Upper Back', { rounds: 3, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Incline Dumbbell Row', { reps: 10, rpe: 8 }),
    ]),
    superset('Lats', { rounds: 2, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    longArmSuperset({ minutes: 20 }, [
      'Preacher Curl',
      'Bar Pushdown',
      'Hammer Curl',
      'Overhead Cable Extension (Rope)',
    ]),
  ],
  // Week 5
  [
    superset('Lats & Upper Back', { rounds: 4, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Double-Kettlebell Bent-Over Row', {
        reps: 10,
        load: 'bell size for the target RPE',
        rpe: 8,
      }),
    ]),
    superset('Lats', { rounds: 3, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    superset('Biceps & Triceps', { rounds: 8, rest: '45 s' }, [
      lift('Cable Curl', { reps: '10–12', rpe: 8 }),
      lift('Close-Grip Bench Press', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Biceps & Triceps', { rounds: 3, rest: '60 s' }, [
      lift('Dumbbell Preacher Curl', { reps: '8–12', rpe: 9 }),
      lift('Overhead Cable Extension (Rope)', {
        reps: '12, holding the deepest stretch for 10 s on the last rep',
        rpe: 9,
      }),
    ]),
  ],
  // Week 6
  [
    superset('Lats & Upper Back', { rounds: 3, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Incline Dumbbell Row', { reps: 10, rpe: 8 }),
    ]),
    superset('Lats', { rounds: 2, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    longArmSuperset({ minutes: 40, note: 'If your elbows get sore, stop at 28 min.' }, [
      'EZ-Bar Curl',
      'Rope Pushdown',
      'Hammer Curl',
      'EZ-Bar Skull Crusher',
    ]),
  ],
  // Week 7
  [
    superset('Lats & Upper Back', { rounds: 4, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Double-Kettlebell Bent-Over Row', {
        reps: 10,
        load: 'bell size for the target RPE',
        rpe: 8,
      }),
    ]),
    superset('Lats', { rounds: 3, rest: '60 s' }, [
      lift('Triangle Bar Pulldown', { reps: 12, rpe: 9 }),
      lift('Incline Cable Lat Sweep', { reps: '12–15', rpe: 9 }),
    ]),
    superset('Biceps & Triceps', { rounds: 6, rest: '45 s' }, [
      lift('Seated Dumbbell Curl', { reps: '10–12', rpe: 8 }),
      lift('JM Press', { reps: '10–12', rpe: 8 }),
    ]),
    superset('Biceps & Triceps', { rounds: 3, rest: '60 s' }, [
      lift('Incline Dumbbell Curl', { reps: '8–12', rpe: 9 }),
      lift('EZ-Bar Skull Crusher', { reps: '8–12', rpe: 9 }),
    ]),
  ],
];
