import { BODYWEIGHT, asManyAsPossible, circuit, lift, superset } from '../blocks.js';
/* Hypertrophy cycle, Thursday: arms. The mobility flow and the warm-up before it, and the optional run after it, are added in weeks.js. */

/** The blocks of Thursday, one list for each of the seven weeks. */
export const THURSDAY = [
  // Week 1
  [
    superset('Triceps & Lats', { rounds: 4, rest: '75 s' }, [
      lift('Close-Grip Bench Press', { reps: 8, load: '60% of your bench press 1RM' }),
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
    ]),
    superset('Biceps', { rounds: 5, rest: '60 s' }, [
      lift('Cable Curl', {
        reps: 12,
        load: 'at least 35% of your bodyweight',
        how: 'With a straight bar.',
      }),
      lift('Cable Curl (Rope)', { reps: '10–12', load: 'at least 45% of your bodyweight' }),
    ]),
    asManyAsPossible('Triceps AMRAP', { minutes: 20 }, [
      'Bar Pushdown: 12 reps, at least 40% of your bodyweight',
      'Rope Pushdown: 8–12 reps, at least 30% of your bodyweight',
      'Overhead Cable Extension (Rope): 10 slow reps, at least 40% of your bodyweight',
    ]),
  ],
  // Week 2
  [
    superset('Triceps & Lats', { rounds: 6, rest: '90 s' }, [
      lift('Close-Grip Bench Press', { reps: 8, load: '60% of your bench press 1RM' }),
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
    ]),
    superset('Triceps', { rounds: 4, rest: '60 s' }, [
      lift('Bar Pushdown', { reps: 8, load: 'at least 35% of your bodyweight' }),
      lift('Rope Pushdown', { reps: 8, load: 'at least 30% of your bodyweight' }),
    ]),
    asManyAsPossible('Biceps AMRAP', { minutes: 20 }, [
      'Barbell Curl: as many reps as you can, at least 25% of your bodyweight',
      'Hammer Curl: as many reps as you can, at least 25% of your bodyweight (both dumbbells together)',
      'Smith Machine Curl: as many reps as you can, at least 25% of your bodyweight',
    ]),
  ],
  // Week 3
  [
    superset('Lats & Biceps', { rounds: 3, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Behind-the-Head Cable Curl', {
        reps: '1 short of failure',
        rpe: 9,
        how: 'With a bar, at the lat pulldown machine.',
      }),
      lift('Preacher Curl', {
        reps: '1 short of failure',
        load: 'at least 45% of your bodyweight',
        how: 'Slow. Keep tension on the muscle.',
      }),
    ]),
    superset('Biceps', { rounds: 3, rest: '60 s' }, [
      lift('Cable Curl', { reps: 12, load: 'heavy', how: 'With a straight bar.' }),
      lift('Cable Curl (Rope)', { reps: 12, load: 'heavy' }),
    ]),
    circuit('Triceps', { minutes: 30 }, [
      'EZ-Bar Skull Crusher, at least 35% of your bodyweight',
      'Overhead Cable Extension (Rope), at least 30% of your bodyweight',
      'Triceps-Focused Dip',
    ]),
  ],
  // Week 4
  [
    superset('Lats & Triceps', { rounds: 3, rest: '75 s' }, [
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
      lift('Close-Grip Bench Press', { reps: 20, rpe: 7 }),
    ]),
    superset('Triceps & Biceps', { rounds: 5, rest: '60 s' }, [
      lift('EZ-Bar Skull Crusher', { reps: 8, load: 'at least 30% of your bodyweight' }),
      lift('Behind-the-Head Cable Curl', {
        reps: 12,
        load: 'at least 30% of your bodyweight',
        how: 'With a bar, at the lat pulldown machine.',
      }),
    ]),
    superset('Triceps & Biceps', { rounds: 4, rest: '60 s' }, [
      lift('Rope Pushdown', { reps: 12, load: 'at least 35% of your bodyweight' }),
      lift('Cable Curl (Rope)', { reps: 12, load: 'at least 45% of your bodyweight' }),
    ]),
    superset('Triceps & Biceps', { rounds: 6, rest: '60 s' }, [
      lift('Single-Arm Cable Extension', {
        reps: '12 each arm',
        load: 'at least 25% of your bodyweight',
      }),
      lift('Smith Machine Curl (Dumbbells)', { reps: 'to failure', rpe: 9 }),
    ]),
  ],
  // Week 5
  [
    superset('Triceps', { rounds: 10, rest: '60 s' }, [
      lift('Rope Pushdown', { reps: 12, load: 'at least 35% of your bodyweight' }),
      lift('EZ-Bar Skull Crusher', { reps: 12, load: 'at least 35% of your bodyweight' }),
      lift('Overhead Cable Extension (Rope)', {
        reps: 10,
        load: 'at least 30% of your bodyweight',
      }),
    ]),
    superset('Biceps', { rounds: 10, rest: '60 s' }, [
      lift('Barbell Curl', { reps: 12, load: 'at least 25% of your bodyweight' }),
      lift('Hammer Curl', {
        reps: 12,
        load: 'at least 25% of your bodyweight (both dumbbells together)',
      }),
      lift('Smith Machine Curl', { reps: 10, load: 'at least 25% of your bodyweight' }),
    ]),
  ],
  // Week 6
  [
    superset('Triceps & Lats', { rounds: 4, rest: '75 s' }, [
      lift('Close-Grip Bench Press', { reps: 6, load: '65% of your bench press 1RM' }),
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
    ]),
    circuit('Triceps', { minutes: 45 }, [
      'Rope Pushdown, at least 35% of your bodyweight',
      'EZ-Bar Skull Crusher, at least 35% of your bodyweight',
      'Triceps-Focused Dip',
      'Overhead Cable Extension (Rope), at least 30% of your bodyweight',
    ]),
  ],
  // Week 7
  [
    superset('Triceps & Lats', { rounds: 3, rest: '90 s' }, [
      lift('Close-Grip Bench Press', { reps: 12, load: '60% of your bench press 1RM' }),
      lift('Chin-Up', { reps: '1 short of failure', load: BODYWEIGHT, rpe: 9 }),
    ]),
    circuit('Biceps', { minutes: 45 }, [
      'Barbell Curl, at least 25% of your bodyweight',
      'Hammer Curl, at least 25% of your bodyweight (both dumbbells together)',
      'Smith Machine Curl, at least 25% of your bodyweight',
    ]),
  ],
];
