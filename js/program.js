/* FMF Program · Program changes made after the book was printed (v1.16.0).
   data.js is built from the book. Until the book and manuals are updated, the changes live here and are made once, as the app loads
   (after js/flows.js, before buildModel()):
     - Cycle 1 (Hypertrophy), reworked: every main lift has a partner, more machines and back work, long arm supersets, the deadlift on Fridays
     - Cycle 3 (Strength): the Strength Ladder uses the deadlift
     - the tests that set those loads, the text that names them, and how-to pages for the new exercises
   When the book has these changes and data.js is rebuilt, delete this file. The day a change replaces is kept as day.was: a
   workout logged before the change keeps showing the workout that was done (js/model.js). */
'use strict';

(function () {
  const YC = 'your choice for the target RPE';
  const ex = (name, reps, rpe, load) => ({
    name,
    rpe: String(rpe),
    reps: String(reps),
    load: load || YC,
  });
  const superset = (title, rounds, rest, exercises, note) => ({
    title,
    type: 'superset',
    rounds: String(rounds),
    rest,
    ...(note ? { note } : {}),
    exercises,
  });
  const cycle = n => TY.cycles.find(c => c.number === n);
  const dayOf = (w, name) => w.days.findIndex(d => d.day === name);
  // Swap a day for a changed copy, and keep the old one. Blocks are lettered again in order.
  function change(w, name, fn) {
    const i = dayOf(w, name),
      was = w.days[i],
      d = { ...was, blocks: was.blocks.map(b => ({ ...b })) };
    fn(d);
    d.blocks.forEach((b, k) => {
      d.blocks[k] = { ...b, id: String.fromCharCode(65 + k) };
    });
    was.blocks.forEach(b =>
      (b.exercises || []).forEach(x => {
        if (x.name === 'Face Pull') x.name = REAR_DELT;
      }),
    ); // as js/flows.js does for the other days
    d.was = was;
    w.days[i] = d;
  }

  /* ---------- Cycle 1: Hypertrophy ---------- */
  const RAMP = 'Sets 1–3 are your ramp. The set of 3 at 85% is your heavy top set.';
  const RAMP_VOL =
    'Ramp first: 50% × 5, then 60% × 3. Stop the block if a rep slows down or your back rounds, and record the rounds you finished.';
  const HEAVY = ['5 / 3 / 3 / 3', '8 on the last set', '50 / 70 / 80 / 85% of 1RM'];
  const VOLUME = { 4: ['8', '70% of 1RM'], 5: ['6', '75% of 1RM'], 6: ['5', '80% of 1RM'] }; // week index → reps, load

  function monday(d, wi) {
    const light = wi === 3,
      vol = VOLUME[wi],
      curl = r => ex('Hamstring Curl', r, 8),
      out = d.blocks.slice(0, 3); // flow, warm-up, jumps and sprints stay
    if (!vol) {
      out.push(
        superset(
          'Quads & Hamstrings',
          4,
          '90 s',
          [
            ex('Back Squat', ...HEAVY),
            ex(
              'Hamstring Curl',
              8,
              '8 on the last set',
              'heavier each set, only the last one hard',
            ),
          ],
          RAMP,
        ),
      );
      out.push(
        superset('Quads & Hamstrings', [6, 6, 8, 4][wi], '60 s', [
          ex('Back Squat', '10–12', 8, '60% of 1RM'),
          curl('10–12'),
        ]),
      );
    } else
      out.push(
        superset(
          'Quads & Hamstrings',
          [8, 8, 6][wi - 4],
          '75 s',
          [ex('Back Squat', vol[0], 8, vol[1]), curl('10–12')],
          RAMP_VOL,
        ),
      );
    const n = light ? 2 : 3;
    out.push(
      superset('Legs & Lower Abs', n, '60 s', [
        ex('Leg Press', vol ? 10 : 12, 9),
        ex('Hanging Leg Raise', '8–12', 8, 'bodyweight'),
      ]),
    );
    const abs = ex('Ab Rollout', '6–8', 7, 'barbell with a 45 lb plate on each end');
    if (wi % 2)
      out.push(
        superset('Legs & Upper Abs', n, '60 s', [
          ex('Barbell Walking Lunge', '10 each leg', 9, 'barbell, ' + YC),
          abs,
        ]),
      );
    else if (!vol)
      out.push(
        superset(
          'Legs & Upper Abs',
          n,
          '60 s',
          [ex('Hack Squat (1.5 Reps)', 8, 9), abs],
          "Hack squat: go all the way down, come halfway up, go back down, then stand. That's one rep.",
        ),
      );
    else
      out.push(
        superset(
          'Legs & Upper Abs',
          n,
          '60 s',
          [ex('Hack Squat (No Lockout)', 8, 9), abs],
          'Hack squat: stop just short of locking your knees, so the tension never leaves your legs.',
        ),
      );
    d.blocks = out;
  }

  const SHOULDERS = [
    ['Seated Dumbbell Shoulder Press', '10–12'],
    ['Push Press', '8–10', 'barbell'],
    ['Arnold Press', '10–12'],
    ['Overhead Press', '8–10', 'barbell'],
    ['Dumbbell Push Press', '8–12'],
    ['Overhead Press', '8–10', 'barbell'],
    ['Arnold Press', '10–12'],
  ];
  function tuesday(d, wi) {
    const n = wi === 3 ? 2 : 3,
      [press, reps, bar] = SHOULDERS[wi],
      raises = d.blocks.find(b => /Side Delts/.test(b.title)),
      run = d.blocks.find(b => b.type === 'run');
    const out = d.blocks.slice(0, 2); // flow, bench + pull-up stay
    if (wi < 4)
      out.push(
        superset('Chest & Upper Back', [6, 6, 8, 4][wi], '60 s', [
          ex(
            wi % 2 ? 'Incline Dumbbell Press' : 'Incline Bench Press (Barbell)',
            '10–12',
            8,
            'a weight you could lift about 15 times fresh',
          ),
          ex('Triangle Bar Row', '10–12', 8),
        ]),
      );
    out.push(
      superset('Shoulders & Chest', n, '60 s', [
        ex(press, reps, 9, bar && bar + ', ' + YC),
        ex('Dumbbell Fly', 12, 9),
      ]),
    );
    out.push(
      superset(
        'Side Delts & Rear Delts',
        n,
        '45 s',
        [ex('Dumbbell Lateral Raise', 15, 9), ex(REAR_DELT, 15, '7–8')],
        raises.note,
      ),
    );
    if (run) out.push(run);
    d.blocks = out;
  }

  // Long Arm Superset: 30 s on, 30 s off, one station a minute, biceps and triceps in turn.
  function longArms(min, stations, extra) {
    return {
      title: `Long Arm Superset (${min} min)`,
      type: 'block',
      lines: [
        `30 s on, 30 s off × ${min}. One station a minute, in this order, ${min / 4} times through.`,
        ...stations.map((s, i) => `Station ${i + 1}: ${s}`),
        'Start light: about 25% of bodyweight for curls, and about 30% of bodyweight for pushdowns and extensions.',
        "Drop the weight when you can't get 8 clean reps in 30 s.",
        ...(extra ? [extra] : []),
      ],
    };
  }
  const arms = (rounds, rest, a, b, note) =>
    superset('Biceps & Triceps', rounds, rest, [ex(...a), ex(...b)], note);
  const PUMP = 'light, constant tension';
  const ARMS = [
    [
      arms(6, '45 s', ['EZ-Bar Curl', '10–12', 8], ['Rope Pushdown', '10–12', 8]),
      arms(3, '60 s', ['Incline Dumbbell Curl', '8–12', 9], ['EZ-Bar Skull Crusher', '8–12', 9]),
    ],
    [longArms(28, ['EZ-Bar Curl', 'Rope Pushdown', 'Hammer Curl', 'Bench Dip'])],
    [
      arms(8, '45 s', ['Hammer Curl', '10–12', 8], ['EZ-Bar Skull Crusher', '10–12', 8]),
      arms(
        4,
        '20 s',
        ['Cable Curl', '15–20', 8, PUMP],
        ['Rope Pushdown', '15–20', 8, PUMP],
        'Slow tempo, keep tension the whole set. Last round: drop set on both.',
      ),
    ],
    [
      longArms(20, [
        'Preacher Curl',
        'Bar Pushdown',
        'Hammer Curl',
        'Overhead Cable Extension (Rope)',
      ]),
    ],
    [
      arms(8, '45 s', ['Cable Curl', '10–12', 8], ['Close-Grip Bench Press', '10–12', 8]),
      arms(
        3,
        '60 s',
        ['Dumbbell Preacher Curl', '8–12', 9],
        [
          'Overhead Cable Extension (Rope)',
          '12, holding the deepest stretch for 10 s on the last rep',
          9,
        ],
      ),
    ],
    [
      longArms(
        40,
        ['EZ-Bar Curl', 'Rope Pushdown', 'Hammer Curl', 'EZ-Bar Skull Crusher'],
        'If your elbows get sore, stop at 28 min.',
      ),
    ],
    [
      arms(6, '45 s', ['Seated Dumbbell Curl', '10–12', 8], ['JM Press', '10–12', 8]),
      arms(3, '60 s', ['Incline Dumbbell Curl', '8–12', 9], ['EZ-Bar Skull Crusher', '8–12', 9]),
    ],
  ];
  function thursday(d, wi) {
    const long = wi % 2 === 1,
      short = wi === 3 || wi === 5; // Weeks 4 and 6 do less back work
    const row = long
      ? ex('Incline Dumbbell Row', 10, 8)
      : ex('Double-Kettlebell Bent-Over Row', 10, 8, 'bell size for the target RPE');
    d.blocks = [
      d.blocks[0],
      superset('Lats & Upper Back', short ? 3 : 4, '75 s', [
        ex('Chin-Up', '1 short of failure', 9, 'bodyweight'),
        row,
      ]),
      superset('Lats', short ? 2 : 3, '60 s', [
        ex('Triangle Bar Pulldown', 12, 9),
        ex('Incline Cable Lat Sweep', '12–15', 9),
      ]),
      ...ARMS[wi],
    ];
  }

  function friday(d, wi) {
    const vol = VOLUME[wi],
      out = d.blocks.slice(0, 3),
      rest = d.blocks.slice(5); // flow, warm-up and sprint before, circuit and abs after
    const pulls = ex('Pull-Up', '25% of your Combine pull-up max (round up)', 7, 'bodyweight');
    if (wi === 3)
      out.push(
        superset(
          'Hamstrings & Lats',
          4,
          '2 min',
          [
            ex(
              'Hex Bar Deadlift',
              '5 / 3 / 3 / 3',
              '8 on the last set',
              'ramp up to a heavy set of 3 at RPE 8',
            ),
            pulls,
          ],
          'Hex bar this week. Sets 1–3 are your ramp.',
        ),
      );
    else if (!vol)
      out.push(superset('Hamstrings & Lats', 4, '2 min', [ex('Deadlift', ...HEAVY), pulls], RAMP));
    else
      out.push(
        superset(
          'Hamstrings & Lats',
          [6, 8, 6][wi - 4],
          '90 s',
          [ex('Deadlift', vol[0], 8, vol[1]), pulls],
          RAMP_VOL,
        ),
      );
    if (!vol)
      out.push(
        superset('Hamstrings & Quads', [4, 4, 5, 3][wi], '60 s', [
          ex('Deficit RDL', '8–10', 8, 'barbell, ' + YC),
          ex('Leg Extension', 15, 9),
        ]),
      );
    else
      out.push(
        superset('Quads & Lower Back', 3, '60 s', [
          ex('Front Squat', 8, 8),
          ex('Bench Reverse Hyper', 15, 8, 'bodyweight'),
        ]),
      );
    d.blocks = [...out, ...rest];
  }

  const c1 = cycle(1);
  c1.weeks.slice(0, 7).forEach((w, wi) => {
    change(w, 'Monday', d => monday(d, wi));
    change(w, 'Tuesday', d => tuesday(d, wi));
    change(w, 'Thursday', d => thursday(d, wi));
    change(w, 'Friday', d => friday(d, wi));
  });

  /* ---------- Cycle 3: the Strength Ladder on the deadlift ---------- */
  const toDeadlift = o =>
    typeof o === 'string'
      ? o
          .replace(/\bHex Bar Deadlift\b/g, 'Deadlift')
          .replace(/\bHex Bar\b/g, 'Deadlift')
          .replace(/\bhex bar deadlift\b/g, 'deadlift')
          .replace(/\bhex bar\b/g, 'deadlift')
      : Array.isArray(o)
        ? o.map(toDeadlift)
        : o && typeof o === 'object'
          ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toDeadlift(v)]))
          : o;
  const c3 = cycle(3);
  c3.objective = toDeadlift(c3.objective);
  c3.weeks.slice(0, 7).forEach(w => {
    w.notes = toDeadlift(w.notes);
    change(w, 'Friday', d => Object.assign(d, toDeadlift(d)));
  });
  c1.weeks.slice(0, 7).forEach(w => {
    if (w.notes) w.notes = toDeadlift(w.notes);
  });

  /* ---------- the tests that set those loads ----------
     Entry Week: deadlift (for Hypertrophy). Transition Week 1: hex bar (for Power, as before). Transition Week 2: deadlift (for Strength). */
  change(TY.entry, 'Friday', d => {
    d.blocks = d.blocks.map(b => (/Hex Bar Sets of 3/.test(b.title) ? toDeadlift(b) : b));
  });
  change(
    cycle(2).weeks.find(w => /Transition/.test(w.label)),
    'Friday',
    d => {
      d.blocks = d.blocks.map(b => (/^Strength Check/.test(b.title) ? toDeadlift(b) : b));
    },
  );
  // Speed & Peak is the first hex bar work since Power, so its percentages may come from an old number.
  cycle(5)
    .weeks.slice(0, 3)
    .forEach(w =>
      w.days.forEach(d =>
        d.blocks.forEach(b => {
          if ((b.exercises || []).some(e => e.name === 'Hex Bar Deadlift'))
            b.note = [
              b.note,
              'No recent hex bar 1RM? Go by effort: 3 reps at RPE 8, with about 2 left in you.',
            ]
              .filter(Boolean)
              .join(' ');
        }),
      ),
    );

  /* ---------- text that names the lifts ---------- */
  const swap = (o, k, pairs) => {
    for (const [from, to] of pairs) o[k] = o[k].replace(from, to);
  };
  swap(TY.tests, 'minor', [
    ['**1RM: Squat, Bench, Hex Bar**', '**1RM: Squat, Bench, Deadlift, Hex Bar**'],
  ]);
  swap(TY.tests, 'calendar', [
    [
      'Strength Check: set of 3 on squat, bench, hex bar',
      'Strength Check: set of 3 on squat, bench, and hex bar (Week 1) or deadlift (Week 2)',
    ],
    [/(\*\*Strength, Week 7\*\*.*)Hex bar 1RM/, '$1Deadlift 1RM'],
    ['back squat and hex bar deadlift on Friday', 'back squat and deadlift on Friday'],
  ]);
  for (const g of TY.glossary) {
    if (/^a hard set of 3 on the squat, bench, and hex bar/.test(g.definition))
      swap(g, 'definition', [
        [
          'squat, bench, and hex bar on Friday of Transition Weeks 1 and 2',
          'squat, bench, and hex bar (Transition Week 1) or deadlift (Transition Week 2), on Friday',
        ],
      ]);
    if (g.term === 'Strength Ladder') g.definition = toDeadlift(g.definition);
  }
  swap(TY, 'subs', [
    ['| Hex bar Ladder, contrast, and speed sets |', '| Hex bar contrast and speed sets |'],
    [
      /Set your Ladder goal from a conventional deadlift 1RM, not your hex bar number\./,
      'The two lifts have different 1RMs, so log each one on its own.',
    ],
    [
      '### No Kettlebells',
      '### No Leg Press or Hack Squat\n\n| Instead Of | Use |\n|---|---|\n| Leg press | Double-dumbbell squat |\n| Hack squat | Goblet squat with your heels raised on a plate |\n| Barbell walking lunge | Dumbbell or kettlebell walking lunge |\n\n### No Kettlebells',
    ],
    [
      '| Straight-arm pulldown, lat sweep | Dumbbell pullover |',
      '| Straight-arm pulldown, lat sweep, incline cable lat sweep | Dumbbell pullover, or a band anchored low |',
    ],
  ]);

  /* ---------- the exercise library ---------- */
  const at = title => TY.exercises.findIndex(e => e.title === title);
  const hexPage = TY.exercises[at('Hex Bar Deadlift')];
  if (hexPage)
    swap(hexPage, 'md', [
      ['(also called the hex bar)', '(also called the trap bar)'],
      [
        "It's the main hinge lift in this program and the deadlift used in the Phantoms Combine.",
        "It's the main hinge lift in the cycles with the most running and rucking, and the deadlift used in the Phantoms Combine. Hypertrophy and Strength use the conventional deadlift.",
      ],
    ]);
  // New pages go at the end, so every page already linked keeps its place. A page the book has by then wins.
  const page = (title, ch, mus, eq, md) => {
    if (at(title) < 0) TY.exercises.push({ title, ch, md, mus, eq });
  };
  const how = (text, sub) =>
    `- **How to Do It:** ${text}${sub ? `\n- **No Machine:** ${sub}` : ''}`;
  page(
    'Leg Press',
    10,
    ['Legs'],
    ['Cable'],
    how(
      'Feet about shoulder width on the platform. Lower until your hips are about to tuck under, then press back up without locking your knees.',
      'double-dumbbell squat.',
    ),
  );
  page(
    'Hack Squat',
    10,
    ['Legs'],
    ['Cable'],
    how(
      'Back and hips flat on the pad, feet about shoulder width. Go all the way down under control, then drive up through your whole foot. For a 1.5 rep, come halfway up, go back down, then stand. For no lockout, stop just short of straight knees.',
      'goblet squat with your heels raised on a plate.',
    ),
  );
  page(
    'Barbell Walking Lunge',
    10,
    ['Legs'],
    ['Barbell'],
    '- **How to Do It:** Bar on your upper back, as in the back squat. Take a long step, drop your back knee until it almost touches the floor, then drive through your front foot into the next step.\n- **Key Cue:** "Tall chest, long step."\n- **No Room or No Bar:** dumbbell or kettlebell walking lunge.',
  );
  page(
    'Deficit RDL',
    10,
    ['Back', 'Legs'],
    ['Barbell'],
    '- **How to Do It:** Stand on a plate or low box, 3 inches high to start and 6 at most. Hold the bar at your hips, push your hips back with soft knees, and lower it close to your legs. Stop when your back is about to round, then drive your hips forward.\n- **Key Cue:** "Hips back, not down."\n- **No Box:** the same lift from the floor.',
  );
  page(
    'Incline Cable Lat Sweep',
    14,
    ['Back'],
    ['Cable'],
    how(
      'Set a bench to 45 degrees, facing a low cable with a rope. Lie chest down. With nearly straight arms, sweep the rope down and back past your hips, squeeze your lats, then return slowly.',
      'straight-arm pulldown, or a band anchored low.',
    ),
  );
  page(
    'Triangle Bar Pulldown',
    14,
    ['Back'],
    ['Cable'],
    how(
      'Seated, thighs under the pad, hands on a close triangle handle. Pull it to your upper chest, driving your elbows down toward your ribs. Let your lats stretch at the top.',
      'chin-up.',
    ),
  );
  const link = (name, title) => {
    const i = at(title);
    if (i >= 0 && !Object.prototype.hasOwnProperty.call(TY.exmap, name)) TY.exmap[name] = i;
  };
  for (const n of [
    'Leg Press',
    'Hack Squat',
    'Barbell Walking Lunge',
    'Deficit RDL',
    'Incline Cable Lat Sweep',
    'Triangle Bar Pulldown',
  ])
    link(n, n);
  link('Hack Squat (1.5 Reps)', 'Hack Squat');
  link('Hack Squat (No Lockout)', 'Hack Squat');
  link('Deadlift', 'Conventional Deadlift');
  link('Push Press', 'Push Press');
  link('Overhead Press', 'Overhead Press');
  link('Dumbbell Fly', 'Dumbbell Fly');

  /* ---------- On-Ramp: the bodyweight test, spelled out where it is done (v1.17.0) ----------
     The book's day only says "See The Tests above". The four tests, their rules and a box for each result now sit in the block. */
  const T = (name, reps, how, secs, rest) => ({
    name,
    reps,
    rpe: '',
    load: '',
    how,
    test: true,
    ...(secs ? { secs } : {}),
    rest,
  });
  [
    [
      0,
      'Go hard, but keep every rep clean. These four numbers set your reps for the next three weeks.',
    ],
    [3, 'Same tests as Week 1. Compare every number.'],
    [7, 'Same tests as Week 1. Check the pull-up standard: 4 strict.'],
  ].forEach(([wi, note]) => {
    const w = TY.onramp.weeks[wi],
      b = w && w.days[0].blocks.find(x => x.title === 'On-Ramp Bodyweight Test');
    if (!b) return;
    delete b.lines;
    Object.assign(b, {
      type: 'test',
      note,
      exercises: [
        T(
          'In-Place Lunge',
          'As many as you can in 2 min',
          'Switch legs each rep. Each leg counts as one. Rest standing up if you need to.',
          120,
          '3 min',
        ),
        T(
          'Hand-Release Push-Up',
          'As many as you can in 2 min',
          'Rest only at the top, arms straight.',
          120,
          '3 min',
        ),
        T('Sit-Up', 'As many as you can in 2 min', '', 120, '3 min'),
        T(
          'Strict Pull-Up',
          'As many as you can, no time limit',
          "Hang to rest, feet off the floor. Can't do one? Jump up, lower yourself for a slow count of 3, and count those. Stop when you can't control the way down.",
          0,
          '',
        ),
      ],
    });
  });
})();
