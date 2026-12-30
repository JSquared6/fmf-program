/* FMF Program · The Hypertrophy cycle, Weeks 1 to 7, as rebuilt with the "Make Me Miserable" workout (v1.27.0).
   Runs after js/program.js. The plan it follows is plans/hypertrophy-cycle/hypertrophy-cycle-final.json, and test suite 31 compares the two.
   Loads are shares of a tested max, or "at least" a share of bodyweight. Work done against the clock (circuits, as many rounds as you can)
   is a list with a timer and one check, so there is nothing to type between stations.
   The day a change replaces stays as day.was, as in js/program.js: a workout already logged keeps showing what was done. */
'use strict';

(function () {
  const BW = 'bodyweight',
    EFFORT_LOAD = 'your choice for the target RPE';
  const ex = (name, reps, load, rpe, how) => ({
    name,
    rpe: String(rpe ?? ''),
    reps: String(reps),
    load: load || EFFORT_LOAD,
    ...(how ? { how } : {}),
  });
  const superset = (title, rounds, rest, exercises, note) => ({
    title,
    type: 'superset',
    rounds: String(rounds),
    rest,
    ...(note ? { note } : {}),
    exercises,
  });
  // One lift on its own
  const alone = (title, sets, reps, load, rpe, rest, note) => ({
    title,
    type: 'exercise',
    sets: String(sets),
    reps: String(reps),
    load: load || EFFORT_LOAD,
    rpe: String(rpe ?? ''),
    rest,
    ...(note ? { note } : {}),
  });
  const maxOf = lift => p => `${p}% of your ${lift} 1RM`,
    squat = maxOf('back squat'),
    dead = maxOf('deadlift'),
    bench = maxOf('bench press');
  const own1 = p => `${p}% of 1RM`; // the lift's own max
  const least = (p, pair) =>
      `at least ${p}% of your bodyweight${pair ? ` (both ${pair} together)` : ''}`,
    DBS = 'dumbbells',
    BELLS = 'bells';
  const share = p => `${p}% of your Combine pull-up max (round up)`;
  const SHORT = '1 short of failure',
    FAIL = 'to failure',
    MANY = 'as many as you can';

  /* ---------- the pieces that come back ---------- */
  const WALK = 'walk back to the start (about 60–90 s)';
  const jumps = n =>
    superset('Glutes & Hamstrings', n, WALK, [
      ex('Broad Jump', 2, BW, 8),
      ex('Sprint (Standing Start)', '1 × 25 yd', BW, 9),
    ]);
  const RAMP = 'Sets 1–3 are your ramp. The set of 3 at 85% is your heavy top set.',
    TOP = ['5 / 3 / 3 / 3', '50 / 70 / 80 / 85% of 1RM', '8 on the last set'];
  const heavy = name => ex(name, ...TOP);
  const VEST = 'bodyweight, or the 20 lb vest once your Combine max is 15+';
  const pull = (p, rpe, load = BW) => ex('Pull-Up', share(p), load, rpe),
    chin = () => ex('Chin-Up', SHORT, BW, 9);
  const roll = (reps, rpe = 7) =>
    ex('Ab Rollout', reps, 'barbell with a 45 lb plate on each end', rpe);
  const crunch = (reps = '10–12', rpe = 8) => ex('Kneeling Rope Cable Crunch', reps, '', rpe),
    garhammer = () => ex('Incline Garhammer Raise', '12–15', BW, 8);
  const legRaise = () => ex('Hanging Leg Raise', '8–12', BW, 8),
    kneeTwist = (reps = 8, rpe) =>
      ex('Hanging Knee Raise with Twist', `${reps} each side`, BW, rpe);
  const deficit = (reps, p) =>
    ex('Deficit RDL', reps, dead(p), '', 'From a 6 inch deficit. New to it? Start at 3 inches.');
  const lateral = (reps, p, rpe) => ex('Dumbbell Lateral Raise', reps, p && least(p, DBS), rpe),
    rear = () => ex('Chest-Supported Rear Delt Fly', 15, '', '7–8');
  const closeGrip = (reps, p) => ex('Close-Grip Bench Press', reps, bench(p));
  const ropeDown = (reps, p) => ex('Rope Pushdown', reps, least(p)),
    overhead = (reps, p) => ex('Overhead Cable Extension (Rope)', reps, least(p)),
    skull = (reps, p) => ex('EZ-Bar Skull Crusher', reps, least(p));
  const triRow = (reps, p) => ex('Triangle Bar Row', reps, least(p)),
    triDown = () => ex('Triangle Bar Pulldown', 12, least(65)),
    sweep = (reps, p) => ex('Lat Sweep', reps, least(p));
  const run = () => ({
    title: 'Optional Easy Run',
    rpe: '5–6',
    type: 'run',
    distance_or_time: '15 min',
    pace: 'Easy, conversational. You can speak in full sentences.',
    zone: '2',
    indoors: 'treadmill, rower, or bike for the same time and zone',
    note: 'Outside your session. Do it later in the day if you have time.',
  });
  // 30 s on, 30 s off: one station a minute, over and over until the time is up. js/ready.js shortens both of these by their first line.
  const clock = (name, min, stations) => ({
    title: `${name} Circuit (${min} min)`,
    type: 'block',
    lines: [
      `30 s on, 30 s off × ${min}. One station a minute, in this order, over and over until time is up.`,
      ...stations.map((s, i) => `Station ${i + 1}: ${s}`),
      'As many clean reps as you can at each station.',
    ],
  });
  const amrap = (name, min, lines, what = 'rounds') => ({
    title: `${name} (${min} min)`,
    type: 'block',
    lines: [`As many ${what} as possible in ${min} min. Rest only as needed.`, ...lines],
  });
  const CURLS = [['Barbell Curl'], ['Hammer Curl', DBS], ['Smith Machine Curl']].map(
    ([n, pair]) => `${n}, ${least(25, pair)}`,
  );

  /* ---------- Monday: legs ---------- */
  const ONE_HALF =
      "Hack squat: go all the way down, come halfway up, go back down, then stand. That's one rep.",
    NO_LOCK =
      'Hack squat: stop just short of locking your knees, so the tension never leaves your legs.';
  const MON = [
    () => [
      alone('Broad Jump', 4, 2, BW, 8, WALK),
      superset('Quads & Hamstrings', 4, '90 s', [heavy('Back Squat'), deficit('10–12', 45)], RAMP),
      superset('Quads & Glutes', 6, '60 s', [
        ex('Back Squat', 8, own1(65)),
        ex('Leg Press', '10–12', squat(95)),
      ]),
      superset(
        'Quads & Lower Abs',
        6,
        '60 s',
        [ex('Hack Squat (1.5 Reps)', 4, squat(70)), legRaise()],
        ONE_HALF,
      ),
    ],
    () => [
      jumps(4),
      superset(
        'Quads & Hamstrings',
        4,
        '90 s',
        [heavy('Back Squat'), ex('Double-Kettlebell RDL', 8, `${dead(40)}, both bells together`)],
        RAMP,
      ),
      superset(
        'Quads & Glutes',
        5,
        '90 s',
        [
          ex('Back Squat', 8, own1(65)),
          ex('Hack Squat (1.5 Reps)', 12, squat(75)),
          ex('Leg Press', MANY, squat(85)),
        ],
        ONE_HALF,
      ),
      superset('Legs & Abs', 3, '60 s', [
        ex('Leg Extension', 15, '', 7),
        ex('Hamstring Curl', 20, '', 7),
        kneeTwist(),
      ]),
    ],
    () => [
      jumps(4),
      superset('Quads & Hamstrings', 4, '90 s', [heavy('Back Squat'), deficit(8, 45)], RAMP),
      superset('Glutes & Hamstrings', 8, '60 s', [
        ex('Barbell Walking Lunge', '8 each leg', squat(30)),
        deficit(8, 45),
      ]),
      superset('Upper Abs & Lower Abs', 4, '60 s', [legRaise(), roll('8–10')]),
    ],
    () => [
      jumps(3),
      alone('Back Squat', 4, ...TOP, '90 s', RAMP),
      superset('Quads & Hamstrings', 8, '2 min', [
        ex('Back Squat', 6, own1(75)),
        ex('Barbell RDL', 6, dead(55)),
      ]),
      superset(
        'Legs & Abs',
        3,
        '60 s',
        [
          ex('Walking Lunge', '20 each leg', least(25), '', 'Barbell or dumbbells.'),
          ex('Hack Squat (No Lockout)', 8, '', '8–9'),
          kneeTwist(),
        ],
        NO_LOCK,
      ),
    ],
    () => [
      jumps(4),
      alone('Back Squat', 4, ...TOP, '90 s', RAMP),
      alone(
        'Front Squat',
        1,
        'to failure (12–20 reps)',
        'a weight you could lift 12–20 times',
        10,
        '2 min',
        'One all-out set. Set the safety bars first.',
      ),
      alone('Back Squat', 5, MANY, own1(55), '', '2 min'),
      alone('Leg Press', 5, 6, squat(85), '', '90 s'),
      alone('Hanging Leg Raise', 3, '8–12', BW, 8, '60 s'),
    ],
    () => [
      jumps(4),
      alone(
        'Back Squat',
        12,
        6,
        own1(75),
        '',
        '2 min',
        'Stop if a rep slows down or your back rounds, and record the sets you finished.',
      ),
      superset('Quads & Hamstrings', 4, '60 s', [
        ex('Leg Extension', 15, '', 8),
        ex('Hamstring Curl', 22, '', 8),
      ]),
      superset('Upper Abs & Lower Abs', 3, '60 s', [kneeTwist('8–10', 9), roll('12–15')]),
    ],
    () => [
      jumps(4),
      superset('Quads & Hamstrings', 6, '75 s', [
        ex('Back Squat', 5, own1(80), 8),
        ex('Double-Kettlebell RDL', '10–12', '', 7),
      ]),
      superset('Quads & Glutes', 3, '60 s', [
        ex('Leg Press', 10, '', 9),
        ex('Rear-Foot-Elevated Split Squat', '8 each leg', '', 8),
      ]),
      superset('Upper Abs & Lower Abs', 3, '60 s', [legRaise(), roll('6–8')]),
    ],
  ];

  /* ---------- Tuesday: chest and shoulders ---------- */
  const benchTop = (p, rpe) =>
    superset('Chest & Lats', 4, '90 s', [heavy('Bench Press'), pull(p, rpe, VEST)], RAMP);
  const benchVol = (rounds, rest, reps, load, rpe, p, prpe) =>
    superset('Chest & Lats', rounds, rest, [
      ex('Bench Press', reps, own1(load), rpe),
      pull(p, prpe, VEST),
    ]);
  const TUE = [
    () => [
      benchTop(30, 7),
      superset('Chest & Shoulders', 5, 'none. Go as fast as you can with good form.', [
        ex('Incline Bench Press', 10, bench(60), '', 'Barbell or dumbbells.'),
        ex('Overhead Press', 10, bench(40), '', 'Barbell or dumbbells.'),
        ex('Chest-Focused Dip', '20 / 15 / 12 / 8 / 5', BW),
      ]),
      superset('Shoulders', 3, '60 s', [
        ex('Push Press', '8–12', least(60), '', 'With a barbell.'),
        lateral(FAIL, 20),
      ]),
      alone('Ab Rollout', 3, '10–12', 'barbell with a 45 lb plate on each end', 7, '60 s'),
    ],
    () => [
      benchTop(35, 7),
      clock('Shoulder and Chest', 30, [
        `Push Press, barbell or dumbbells, ${least(55)}`,
        'Push-Up, strict form',
        'Chest-Focused Dip',
      ]),
      superset('Side Delts & Abs', 3, '60 s', [lateral(8, 15), roll('10–12')]),
    ],
    () => [
      benchTop(40, 7),
      superset('Upper Chest & Chest', 5, '90 s', [
        ex('Incline Dumbbell Press', '10–12', bench(40)),
        ex(
          'Deficit Push-Up',
          '35 / 30 / 25 / 20 / 15',
          BW,
          '',
          'Hands on two dumbbells, so your chest goes below them.',
        ),
      ]),
      superset('Shoulders', 3, '60 s', [ex('Arnold Press', '10–12', '', 9), lateral(12, 25)]),
      superset('Upper Abs & Lower Abs', 3, '60 s', [crunch(), garhammer()]),
    ],
    () => [
      benchVol(8, '2 min', 8, 70, '', 35, 7),
      superset('Traps & Shoulders', 5, '60 s', [
        ex('Upright Row', 12, least(35), '', 'With a barbell.'),
        ex('Arnold Press', 12, least(45, DBS)),
      ]),
      superset('Chest & Abs', 3, '60 s', [
        ex('Chest-Focused Dip', FAIL, BW),
        ex('Weighted Push-Up', FAIL, '25–45 lb'),
        roll(FAIL, ''),
      ]),
    ],
    () => [
      benchTop(45, 8),
      superset('Upper Chest & Chest', 6, '60 s', [
        ex('Incline Bench Press', 8, '', '7–8', 'Barbell or dumbbells.'),
        ex('Dumbbell Fly', 12, least(25, DBS)),
      ]),
      superset('Shoulders', 5, '45 s', [
        ex('Seated Dumbbell Shoulder Press', '15 / 15 / 8 / 8 / 8', 'heavy on the sets of 8'),
        lateral(12, 25),
      ]),
      alone('Ab Rollout', 3, '8–10', 'barbell with a 45 lb plate on each end', 7, '60 s'),
    ],
    () => [
      benchVol(10, '75 s', 6, 75, 8, 45, 8),
      superset('Shoulders & Chest', 3, '60 s', [
        ex('Overhead Press', '8–10', 'barbell, ' + EFFORT_LOAD, 9),
        ex('Dumbbell Fly', 12, '', 9),
      ]),
      superset(
        'Side Delts & Rear Delts',
        3,
        '45 s',
        [lateral(15, 0, 9), rear()],
        'Last set of lateral raises: drop set.',
      ),
    ],
    () => [
      benchVol(6, '75 s', 5, 80, 8, 45, 8),
      superset('Shoulders & Chest', 3, '60 s', [
        ex('Arnold Press', '10–12', '', 9),
        ex('Dumbbell Fly', 12, '', 9),
      ]),
      superset('Side Delts & Rear Delts', 3, '45 s', [lateral(15, 0, 9), rear()]),
    ],
  ];

  /* ---------- Thursday: arms ---------- */
  const THU = [
    () => [
      superset('Triceps & Lats', 4, '75 s', [closeGrip(8, 60), chin()]),
      superset('Biceps', 5, '60 s', [
        ex('Cable Curl', 12, least(35), '', 'With a straight bar.'),
        ex('Cable Curl (Rope)', '10–12', least(45)),
      ]),
      amrap('Triceps AMRAP', 20, [
        `Bar Pushdown: 12 reps, ${least(40)}`,
        `Rope Pushdown: 8–12 reps, ${least(30)}`,
        `Overhead Cable Extension (Rope): 10 slow reps, ${least(40)}`,
      ]),
    ],
    () => [
      superset('Triceps & Lats', 6, '90 s', [closeGrip(8, 60), chin()]),
      superset('Triceps', 4, '60 s', [ex('Bar Pushdown', 8, least(35)), ropeDown(8, 30)]),
      amrap('Biceps AMRAP', 20, [
        ...CURLS.map(c => c.replace(', ', ': as many reps as you can, ')),
      ]),
    ],
    () => [
      superset('Lats & Biceps', 3, '75 s', [
        chin(),
        ex('Behind-the-Head Cable Curl', SHORT, '', 9, 'With a bar, at the lat pulldown machine.'),
        ex('Preacher Curl', SHORT, least(45), '', 'Slow. Keep tension on the muscle.'),
      ]),
      superset('Biceps', 3, '60 s', [
        ex('Cable Curl', 12, 'heavy', '', 'With a straight bar.'),
        ex('Cable Curl (Rope)', 12, 'heavy'),
      ]),
      clock('Triceps', 30, [
        `EZ-Bar Skull Crusher, ${least(35)}`,
        `Overhead Cable Extension (Rope), ${least(30)}`,
        'Triceps-Focused Dip',
      ]),
    ],
    () => [
      superset('Lats & Triceps', 3, '75 s', [chin(), ex('Close-Grip Bench Press', 20, '', 7)]),
      superset('Triceps & Biceps', 5, '60 s', [
        skull(8, 30),
        ex(
          'Behind-the-Head Cable Curl',
          12,
          least(30),
          '',
          'With a bar, at the lat pulldown machine.',
        ),
      ]),
      superset('Triceps & Biceps', 4, '60 s', [
        ropeDown(12, 35),
        ex('Cable Curl (Rope)', 12, least(45)),
      ]),
      superset('Triceps & Biceps', 6, '60 s', [
        ex('Single-Arm Cable Extension', '12 each arm', least(25)),
        ex('Smith Machine Curl (Dumbbells)', FAIL, '', 9),
      ]),
    ],
    () => [
      superset('Triceps', 10, '60 s', [ropeDown(12, 35), skull(12, 35), overhead(10, 30)]),
      superset('Biceps', 10, '60 s', [
        ex('Barbell Curl', 12, least(25)),
        ex('Hammer Curl', 12, least(25, DBS)),
        ex('Smith Machine Curl', 10, least(25)),
      ]),
    ],
    () => [
      superset('Triceps & Lats', 4, '75 s', [closeGrip(6, 65), chin()]),
      clock('Triceps', 45, [
        `Rope Pushdown, ${least(35)}`,
        `EZ-Bar Skull Crusher, ${least(35)}`,
        'Triceps-Focused Dip',
        `Overhead Cable Extension (Rope), ${least(30)}`,
      ]),
    ],
    () => [
      superset('Triceps & Lats', 3, '90 s', [closeGrip(12, 60), chin()]),
      clock('Biceps', 45, CURLS),
    ],
  ];

  /* ---------- Friday: deadlift and back ---------- */
  const prone = n =>
    alone('Acceleration Sprint (Prone Start)', n, '1 × 20 yd', BW, 9, 'walk back to the start');
  const kbRow = (reps, load, rpe) => ex('Double-Kettlebell Bent-Over Row', reps, load, rpe),
    swing = (load, rpe) => ex('Kettlebell Swing', 12, load, rpe);
  const abs = () => superset('Upper Abs & Lower Abs', 3, '60 s', [crunch(), garhammer()]);
  const bell = () =>
    ex('Single-Bell Complex', '1 round', 'one kettlebell you can press for every rep', 7);
  const FRI = [
    () => [
      prone(4),
      superset(
        'Hamstrings & Upper Back',
        4,
        '2 min',
        [heavy('Deadlift'), kbRow(10, least(50, BELLS))],
        RAMP,
      ),
      superset('Lats & Upper Back', 5, '60 s', [triDown(), triRow(12, 75)]),
      superset('Full Body & Lats', 3, '90 s', [bell(), ex('Pull-Up', SHORT, BW, 9)]),
      abs(),
    ],
    () => [
      prone(4),
      superset('Hamstrings & Lats', 4, '2 min', [heavy('Deadlift'), triDown()], RAMP),
      superset('Hamstrings & Lats', 6, '60 s', [ex('Deadlift', 6, own1(55)), sweep(15, 45)]),
      amrap(
        'Sandbag Get-Up AMRAP',
        15,
        ['Sandbag Get-Up: sets of 4, with a 40–60 lb sandbag (RPE 6)'],
        'reps',
      ),
    ],
    () => [
      prone(4),
      superset(
        'Hamstrings & Lats',
        4,
        '2 min',
        [heavy('Deadlift'), swing('about 25% of your bodyweight'), pull(40)],
        RAMP,
      ),
      superset('Upper Back & Lats', 5, '60 s', [
        kbRow(10, '', 9),
        ex('Lat Pulldown (Reverse Grip)', 10, '', 9),
        pull(40),
      ]),
      amrap('Full Body AMRAP', 25, [
        'Sandbag Get-Up: 6 reps, 3 each side, 40–60 lb sandbag',
        'Sandbag Snatch: 6 reps, 40–60 lb sandbag',
        `Pull-Up: ${share(40)}`,
      ]),
    ],
    () => [
      prone(3),
      superset('Hamstrings & Lats', 4, '2 min', [heavy('Deadlift'), pull(40, 7)], RAMP),
      superset('Hamstrings & Upper Back', 6, '60 s', [
        ex('Hex Bar Deadlift', 6, dead(70)),
        kbRow('8–12', 'very heavy'),
      ]),
      superset('Shoulders & Hamstrings', 5, '60 s', [
        ex('Overhead Press', 8, least(45), '', 'With a barbell.'),
        swing('', 6),
      ]),
      superset('Full Body & Abs', 4, '60 s', [
        ex('Turkish Get-Up', '2 each side', 'a kettlebell, as heavy as is safe', 9),
        crunch('10–12', 9),
      ]),
    ],
    () => [
      prone(4),
      alone(
        'Deadlift',
        10,
        6,
        own1(75),
        '',
        '2 min',
        'Stop if a rep slows down or your back rounds, and record the sets you finished.',
      ),
      superset('Upper Back & Lats', 5, '60 s', [triRow(12, 85), sweep(12, 55)]),
      abs(),
    ],
    () => [
      superset('Hamstrings & Lats', 10, '90 s', [ex('Deadlift', 6, own1(75), 8), pull(25, 7)]),
      superset('Lats & Abs', 3, '60 s', [
        ex('Lat Pulldown (Wide Grip)', '12–15', '', 8),
        crunch('12–15'),
      ]),
      amrap('Combine Carry AMRAP', 20, [
        'Farmer Carry: 100m in your 25m lane (2 × 53 lb M / 2 × 35 lb F)',
        'Bear-Hug Carry: 100m in your 25m lane (60 lb M / 40 lb F sandbag)',
        'Sprint: 100m in your 25m lane',
        'Double-Kettlebell Push Press: 8 reps (2 × 53 lb M / 2 × 35 lb F)',
      ]),
    ],
    () => [
      prone(4),
      superset('Hamstrings & Lats', 6, '90 s', [ex('Deadlift', 5, own1(80), 8), pull(45, 7)]),
      superset('Quads & Lower Back', 3, '60 s', [
        ex('Front Squat', 8, '', 8),
        ex('Bench Reverse Hyper', 15, BW, 8),
      ]),
      alone(
        'Single-Bell Complex',
        3,
        '1 round',
        'one kettlebell you can press for every rep',
        7,
        '90 s',
      ),
      superset('Upper Abs & Lower Abs', 3, '60 s', [
        crunch(),
        ex('Reverse Sit-Up', '12–15', BW, 8),
      ]),
    ],
  ];

  /* ---------- Wednesday: the key run, as it was. Week 4 sprints, and the planks grow ---------- */
  const PLANK = [30, 30, 45, 45, 60, 60, 75];
  const dash = (n, m) => ({
    title: `${m}m Sprints`,
    rpe: '9',
    type: 'run',
    distance_or_time: `${n} × ${m}m`,
    zone: '5',
    indoors: 'treadmill at 1% incline',
    rest: '90 s walk between reps',
  });
  function wednesday(d, wi) {
    if (wi === 3)
      d.blocks.splice(
        d.blocks.findIndex(b => /Intervals/.test(b.title)),
        1,
        dash(2, 400),
        dash(8, 200),
      );
    d.blocks = d.blocks.map(b =>
      b.exercises
        ? {
            ...b,
            exercises: b.exercises.map(x =>
              x.name === 'Side Plank' ? { ...x, reps: `${PLANK[wi]} s each side` } : x,
            ),
          }
        : b,
    );
  }

  /* ---------- put the weeks in ---------- */
  const DAYS = { Monday: MON, Tuesday: TUE, Thursday: THU, Friday: FRI };
  const FRIDAY = [
    'Speed + Deadlift + Back',
    'Speed + Deadlift + Get-Ups',
    'Speed + Deadlift + Work Capacity',
    'Speed + Deadlift + Back',
    'Speed + Deadlift + Back',
    'Deadlift + Work Capacity',
    'Speed + Deadlift + Quads',
  ];
  const NOTES = [
    'Loads come from your tested maxes. "At least" a share of your bodyweight is a floor: go heavier when the reps are clean.',
    'Tuesday and Thursday each have a timed block. Start the timer in the block and follow the stations.',
    'The longest work capacity block of the cycle is on Friday: 25 minutes.',
    'Volume climbs: 8 rounds of squats on Monday and 8 rounds of bench on Tuesday. Wednesday is sprints.',
    'High volume all week. Thursday is 10 rounds for triceps, then 10 for biceps.',
    'The peak: 12 sets of squats, 10 rounds of bench and 10 of deadlifts at 75% of your 1RM.',
    'Fewer sets at 80% of your 1RM. Thursday is the long biceps circuit.',
  ];
  const c1 = TY.cycles.find(c => c.number === 1);
  c1.weeks.slice(0, 7).forEach((w, wi) => {
    w.notes = [NOTES[wi]];
    w.running = `about ${wi < 4 ? 3 : 4} miles, up to ${wi < 4 ? 11 : 12} with the optional runs`;
    w.days.forEach((was, i) => {
      const d = { ...was, blocks: [...was.blocks], was };
      w.days[i] = d;
      if (was.day === 'Wednesday') wednesday(d, wi);
      else if (DAYS[was.day])
        d.blocks = [
          ...was.blocks.slice(
            0,
            was.blocks.findIndex(b => !['mobility_flow', 'warm_up'].includes(b.type)),
          ),
          ...DAYS[was.day][wi](),
          run(),
        ];
      if (was.day === 'Thursday')
        Object.assign(d, { session: 'Arms', objective: 'Build bigger arms.' });
      if (was.day === 'Friday')
        Object.assign(d, {
          session: FRIDAY[wi],
          objective:
            wi === 5
              ? 'Push the hinge volume to its peak and build work capacity.'
              : 'Stay fast, keep the hinge heavy, and build a thicker back.',
        });
      // the flow stays the same block as in the old version, so both show the same flow number
      d.blocks = d.blocks.map((b, k) => {
        const id = String.fromCharCode(65 + k);
        return b.id === id ? b : { ...b, id };
      });
    });
  });

  /* ---------- how-to pages for the new movements. A page the book has by then wins ---------- */
  const at = title => TY.exercises.findIndex(e => e.title === title);
  const page = (title, ch, mus, eq, md) => {
    if (at(title) < 0) TY.exercises.push({ title, ch, md, mus, eq });
  };
  const how = (text, sub, label = 'No Machine') =>
    `- **How to Do It:** ${text}${sub ? `\n- **${label}:** ${sub}` : ''}`;
  page(
    'Barbell RDL',
    10,
    ['Back', 'Legs'],
    ['Barbell'],
    '- **How to Do It:** Stand tall with the bar at your hips. Push your hips back with soft knees and lower the bar close to your legs until your hamstrings are tight, usually just below the knee. Drive your hips forward to stand.\n- **Key Cue:** "Hips back, not down."',
  );
  page(
    'Hanging Knee Raise with Twist',
    15,
    ['Trunk'],
    ['Bodyweight'],
    how(
      "Hang from a bar. Raise your knees up and to one side, toward your elbow. Lower them slowly, then go to the other side. Don't swing.",
      'Russian twist.',
      'No Bar',
    ),
  );
  page(
    'Reverse Sit-Up',
    15,
    ['Trunk'],
    ['Bodyweight'],
    how(
      'Lie on your back with your knees bent and your hands on the floor beside you. Curl your hips off the floor and bring your knees toward your chest. Lower slowly until your feet almost touch.',
    ),
  );
  page(
    'Smith Machine Curl',
    14,
    ['Arms'],
    ['Barbell'],
    how(
      'Stand at a Smith machine with the bar at your thighs, palms up. Curl it straight up close to your body, letting your elbows move back, then lower slowly. With dumbbells: the same path, with the dumbbells close to your body.',
      'barbell curl.',
    ),
  );
  page(
    'Single-Arm Cable Extension',
    14,
    ['Arms'],
    ['Cable'],
    how(
      'Face a high cable and hold one handle, elbow pinned at your side. Straighten your arm all the way down, squeeze, then return slowly. Do all reps on one arm, then switch.',
      'one-arm band pushdown.',
    ),
  );
  page(
    'Deficit Push-Up',
    14,
    ['Chest', 'Shoulders', 'Arms'],
    ['Dumbbell', 'Bodyweight'],
    how(
      'Put two dumbbells on the floor just outside your shoulders and hold the handles. Lower your chest below your hands, then press until your arms are locked. Keep one straight line from head to heels.',
      'push-up on handles, or a regular push-up.',
      'No Dumbbells',
    ),
  );
  page(
    'Sandbag Snatch',
    13,
    ['Legs', 'Back', 'Shoulders'],
    ['Sandbag'],
    how(
      'Straddle the bag with a flat back and grip it by the sides. Drive your hips, pull the bag up close to your body, then punch your hands under it and catch it overhead with locked arms. Bring it down to your chest, then to the floor.',
      'sandbag clean and press.',
      'New to It',
    ),
  );
  const link = (name, title) => {
    const i = at(title);
    if (i >= 0 && !Object.prototype.hasOwnProperty.call(TY.exmap, name)) TY.exmap[name] = i;
  };
  for (const n of [
    'Barbell RDL',
    'Hanging Knee Raise with Twist',
    'Reverse Sit-Up',
    'Smith Machine Curl',
    'Single-Arm Cable Extension',
    'Deficit Push-Up',
    'Sandbag Snatch',
  ])
    link(n, n);
  link('Smith Machine Curl (Dumbbells)', 'Smith Machine Curl');
  link('Cable Curl (Rope)', 'Cable Curl');
  link('Lat Pulldown (Wide Grip)', 'Lat Pulldown');
})();
