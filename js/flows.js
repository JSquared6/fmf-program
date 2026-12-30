/* FMF Program · The mobility flows (v1.13.0): 13 five-minute flows and 3 deep stretch flows, and which one each day gets.
   data.js is built from the book, which still has the three older flows. Until the book catches up, this file puts the new
   ones in TY.flows and TY.exercises as the app loads. buildModel() then calls programFlows() to number each day's flow.
   Loads after js/model.js. Nothing in TY.exercises moves: TY.exmap points at positions in it. */
'use strict';

// One movement: [name, dose, how, 1 when it's one of the three quick-flow movements].
// Where the book already teaches a movement (how is ''), its page keeps the book's words and gets the dose below.
const FLOWS = [
  {
    kind: 'Upper',
    n: 1,
    sub: 'All Fours',
    moves: [
      ['Cat-Camel', '8 reps', ''],
      [
        'Kneeling T-Spine Rotation with Shoulder Opener',
        '6 reps each side',
        'Kneel on all fours with one hand behind your head. Rotate that elbow down toward your opposite wrist, then rotate up toward the ceiling as far as you can. Keep your hips still. Switch sides.',
        1,
      ],
      [
        'Shoulder Blade Circles',
        '5 reps each way',
        'On all fours, arms straight. Draw slow circles with your shoulder blades only.',
      ],
      ['Banded Face Pull', '15 reps', '', 1],
      ['Push-Up to Down Dog', '5 reps', '', 1],
    ],
  },
  {
    kind: 'Upper',
    n: 2,
    sub: 'Wall and Bench',
    moves: [
      [
        'Wall Roll-Down',
        '3 reps',
        'Stand with your back to a wall. Peel your spine off one bone at a time, then restack.',
      ],
      [
        'Bench T-Spine Extension',
        '6 slow reps',
        'Kneel with your elbows on a bench. Sit your hips back and sink your chest between your arms.',
        1,
      ],
      [
        'Wall Arm Circle',
        '3 reps each side',
        'Stand side-on to a wall. Walk your hand up, overhead, and behind you without turning your chest.',
      ],
      [
        'Banded Wall Slide',
        '10 reps',
        'Light band around your wrists, forearms on the wall. Press out gently and slide up.',
        1,
      ],
      ['Shoulder Pass-Through', '10 reps', '', 1],
    ],
  },
  {
    kind: 'Upper',
    n: 3,
    sub: 'Thread and Crawl',
    moves: [
      [
        'Seated Shoulder Extension',
        '5 pulses, then a 15 s hold',
        'Sit with your hands behind you. Chest up, then slide your hips toward your heels.',
      ],
      ['Wrist Rocks', '8 reps', 'On all fours, rock your weight over your hands and back.'],
      [
        'Thread the Needle',
        '5 reps each side',
        'On all fours, slide one arm under your body along the floor, letting your shoulder and head drop toward the floor. Hold, then reach that arm up toward the ceiling. Switch sides.',
        1,
      ],
      ["Child's Pose with Side Reach", '20 s each side', '', 1],
      [
        'Down Dog to Bear Crawl',
        '30 s',
        'From down dog, drop into a bear crawl. Go forward, then back.',
        1,
      ],
    ],
  },
  {
    kind: 'Upper',
    n: 4,
    sub: 'Face Down',
    moves: [
      [
        'Floor Chest Opener',
        '20 s each side',
        'Face down, one arm straight out. Press with the other hand and roll your chest open.',
        1,
      ],
      [
        'Scorpion',
        '5 reps each side',
        'Face down, arms in a T. Carry one foot across to the opposite side.',
      ],
      [
        'Puppy Pose',
        '5 breaths',
        'On your knees, hips over your knees. Walk your hands forward and melt your chest down.',
      ],
      [
        'Swan Lift',
        '6 reps',
        'Face down, hands by your shoulders. Lift your chest long, pause, lower slowly.',
        1,
      ],
      [
        'Prone T Raise',
        '10 reps',
        'Face down, arms out in a T, thumbs up. Lift your arms and squeeze your shoulder blades down.',
        1,
      ],
    ],
  },
  {
    kind: 'Upper',
    n: 5,
    sub: 'Kneeling and Seated',
    moves: [
      [
        'Eagle Arms',
        '20 s each side',
        'Cross your elbows, wrap your forearms, and lift your elbows. Or hug your shoulders.',
      ],
      [
        'Gate Reach',
        '5 reps each side',
        'Kneel tall, one leg straight out to the side. Slide that hand down the leg and reach the other over.',
        1,
      ],
      [
        'Pilates Saw',
        '4 reps each side',
        'Sit with your legs wide, arms out. Twist, then reach your hand past the opposite foot.',
        1,
      ],
      [
        'Shoulder Circle',
        '3 reps each way, each arm',
        'Stand tall. Take one straight arm through its biggest slow circle.',
      ],
      [
        'Reverse Tabletop',
        '8 reps',
        'Sit with your hands behind your hips, feet flat. Drive your hips up and open your chest.',
        1,
      ],
    ],
  },

  {
    kind: 'Hip',
    n: 1,
    sub: 'Floor',
    moves: [
      ['Adductor Rock to Hip Walkout', '5 reps each side', ''],
      ['90/90 Shin Box', '5 reps each side', '', 1],
      ['Low Lunge with Rotation', '3 reps each side, 2 s hold at the top', '', 1],
      ['Glute Bridge', '10 reps, 2 s squeeze at the top', ''],
      ['Squat to Stand', '5 reps', '', 1],
    ],
  },
  {
    kind: 'Hip',
    n: 2,
    sub: 'Standing',
    moves: [
      [
        'Pyramid Hinge',
        '5 reps each side',
        'Split stance, hips square. Hinge long over a straight front leg, then stand.',
      ],
      [
        'Lateral Squat',
        '6 reps each side',
        'Wide stance. Sit over one foot, heel down, other leg straight.',
        1,
      ],
      [
        'Squat Knee Drop',
        '5 reps each side',
        'In a deep squat, rotate one knee in toward the floor, then switch.',
        1,
      ],
      [
        'Toe and Ankle Rock',
        '8 reps',
        'Stay in the squat. Rock onto your toes, then back to flat feet.',
      ],
      ['Hip Airplane', '5 reps each side', '', 1],
    ],
  },
  {
    kind: 'Hip',
    n: 3,
    sub: 'Lunge Chain',
    note: 'Do the first four on one side without stopping, then switch.',
    quickNote: 'Do the first two on one side without stopping, then switch.',
    moves: [
      [
        'Ankle Rock',
        '8 reps each side',
        'Half-kneeling. Drive your front knee over your toes, heel down.',
        1,
      ],
      [
        'Lizard Lunge',
        '20 s each side',
        'Both hands inside your front foot. Sink toward your forearms with a flat back.',
      ],
      [
        'Half Split',
        '5 reps each side',
        'From a low lunge, shift your hips back and straighten your front leg, then return to the lunge.',
        1,
      ],
      [
        'Three-Legged Dog',
        '5 reps each side',
        'From down dog, lift one leg, bend the knee, and open your hip.',
      ],
      ['Birddog to Gecko', '5 reps each side', '', 1],
    ],
  },
  {
    kind: 'Hip',
    n: 4,
    sub: 'On Your Back',
    moves: [
      [
        'Single-Leg Circle',
        '5 reps each way, each leg',
        'On your back, one leg up. Circle it from the hip and keep your pelvis still.',
        1,
      ],
      [
        'Hamstring Floss',
        '8 reps each side',
        'On your back, hold behind your thigh. Straighten and bend your knee.',
        1,
      ],
      [
        'Lying Windshield Wiper',
        '6 reps each side',
        'On your back, knees bent at 90, arms wide. Lower both knees side to side.',
      ],
      [
        'Side Kick',
        '8 reps each side',
        'Lie on your side. Swing your top leg forward, then sweep it long behind you.',
      ],
      [
        'Rolling Bridge',
        '5 reps',
        'On your back, feet flat. Peel up from your tailbone one bone at a time. Roll down slowly.',
        1,
      ],
    ],
  },
  {
    kind: 'Hip',
    n: 5,
    sub: 'Kneeling to Squat',
    moves: [
      ['Rock-Back', '10 reps', 'On all fours, back flat. Rock your hips toward your heels.'],
      [
        'Kneeling Hip Circle',
        '4 reps each way, each leg',
        'On all fours, circle one bent knee up, out, and behind you. Trunk still.',
        1,
      ],
      [
        'Couch Stretch',
        '25 s each side',
        'Back shin up a wall or bench. Squeeze that glute and stay tall.',
        1,
      ],
      [
        'Pedal Down Dog',
        '10 reps each side',
        'From down dog, hips high. Bend one knee and press the other heel down.',
      ],
      [
        'Squat with Reach',
        '5 reps each side',
        'In a deep squat, one hand down. Turn and reach the other to the ceiling.',
        1,
      ],
    ],
  },

  {
    kind: 'Run',
    n: 1,
    sub: 'Leg Swings',
    moves: [
      ['Low Lunge Hip Flexor Stretch', '20 s each side', '', 1],
      ['Figure-4 Stretch', '20 s each side', ''],
      ['Instep Stretch', '20 s', ''],
      ['Leg Swings', '10 reps front to back and 10 reps side to side, each leg', '', 1],
      ['A-Skips', '2 × 20 yd', '', 1],
    ],
  },
  {
    kind: 'Run',
    n: 2,
    sub: 'Feet First',
    moves: [
      ['Toe Squat', '20 s', 'Kneel with your toes tucked. Sit back on your heels.'],
      [
        'Foot March',
        '10 reps each side',
        'Stand tall. Rise onto one calf, lower, switch. Then rock back and lift your toes.',
        1,
      ],
      [
        'Rear Lunge',
        '5 reps each side',
        'Hands on hips. Step straight back onto the ball of your foot, then return.',
        1,
      ],
      [
        'Standing Windmill',
        '5 reps each side',
        'Wide stance, arms out. Bend and reach one hand to the opposite foot.',
      ],
      ['Pogo Hops', '2 × 20 reps', 'Small, quick hops off your ankles. Knees nearly straight.', 1],
    ],
  },
  {
    kind: 'Run',
    n: 3,
    sub: 'Sun Salutation',
    steps: [
      'Stand tall, then reach your arms overhead.',
      'Fold forward.',
      'Step your right foot back into a low lunge.',
      'Step back to down dog.',
      'Lower to the floor and lift into a cobra.',
      'Push back to down dog.',
      'Step your right foot forward into a low lunge.',
      'Fold, then stand and reach overhead.',
    ],
  },

  {
    kind: 'Deep',
    n: 1,
    sub: 'Hips',
    moves: [
      [
        'Frog Stretch',
        '90 s',
        'On all fours, slide your knees out wide with your shins parallel, forearms down. Ease your hips back and hold.',
      ],
      ['Pigeon Stretch', '90 s each side', ''],
      [
        'Half Saddle',
        '60 s each side',
        'Sit on one heel, other leg straight. Lean back on your hands. Skip it if your knee or back complains.',
      ],
      [
        'Happy Baby',
        '60 s',
        'On your back, hold the outsides of your feet. Pull your knees toward your armpits.',
      ],
    ],
  },
  {
    kind: 'Deep',
    n: 2,
    sub: 'Shoulders and Chest',
    moves: [
      [
        'Wall Down Dog',
        '60 s',
        'Hands on a wall at shoulder height. Step back and sink your chest.',
      ],
      [
        'Prone Arm Cross',
        '45 s each side',
        'Face down, both arms threaded across under your chest.',
      ],
      [
        'Cow-Face Arms',
        '45 s each side',
        "One hand down your back, one up. Use a band if they don't meet.",
      ],
      ['Mermaid', '45 s each side', 'Sit with your legs folded to one side. Reach up and over.'],
      ['Camel', '2 × 30 s', 'Kneel tall, hands on your hips. Lift your chest and lean back.'],
    ],
  },
  {
    kind: 'Deep',
    n: 3,
    sub: 'Legs and Back',
    moves: [
      [
        'Wide-Leg Fold with Clasp',
        '60 s',
        'Wide stance, fingers laced behind you. Fold and let your hands float up.',
      ],
      [
        'Calf Stretch',
        '45 s each side',
        'Staggered stance, back heel down. Bend the back knee halfway through.',
      ],
      ['Stacked Shins', '60 s each side', 'Sit with one shin on top of the other. Hinge forward.'],
      [
        'Seated Twist',
        '45 s each side',
        'Cross one foot over the other thigh. Turn toward the raised knee.',
      ],
      ['Sphinx', '60 s', 'Face down on your forearms. Draw your chest forward and up.'],
    ],
  },
];
const FLOW_KINDS = ['Hip', 'Upper', 'Run', 'Deep'];
const REAR_DELT = 'Chest-Supported Rear Delt Fly';
const flowName = f => `${f.kind} Flow ${f.n}`;
const flowOf = (kind, n) => FLOWS.find(f => f.kind === kind && f.n === +n);
// Position of a flow (or, with no number, of that kind's "pick one" list) in TY.flows.
const flowIndex = (kind, n) =>
  TY.flows.findIndex(f => f.kind === kind && (n ? f.n === +n : f.pick));

// A flow as the app's sheets show it. quick keeps the three starred movements, or half the passes of the Sun Salutation.
function flowMd(f, quick) {
  if (f.steps)
    return `**Dose:** ${quick ? 'two' : 'four'} passes, one breath per move\n\nOne linked flow. Switch the lead leg each pass.\n\n${f.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
  const note = quick ? f.quickNote : f.note;
  return (
    (note ? note + '\n\n' : '') +
    f.moves
      .filter(m => !quick || m[3])
      .map((m, i) => `### ${i + 1}. ${m[0]}\n**Dose:** ${m[1]}\n${m[2]}`)
      .join('\n\n')
  );
}

(function loadFlows() {
  const ex = TY.exercises,
    at = t => ex.findIndex(e => e.title === t),
    add = e => ex.push({ ch: 17, mus: ['Mobility'], eq: ['Bodyweight'], ...e }) - 1;
  const text = md =>
    md
      .replace(/^(?:- )?\*\*Dose:\*\*.*$/gm, '')
      .replace(/^- \*\*How to Do It:\*\* /m, '')
      .trim(); // a movement page without its dose

  // The book's one page for both T-spine rotations becomes the Kneeling T-Spine Rotation's.
  const ts = at('T-Spine Rotation (Alternates Weekly)');
  if (ts >= 0) {
    ex[ts].title = 'Kneeling T-Spine Rotation with Shoulder Opener';
    delete TY.exmap['Thread the Needle'];
    TY.exmap['T-Spine Rotation'] = ts;
  }
  for (const f of FLOWS)
    for (const m of f.moves || []) {
      const pages = ex.map((e, i) => i).filter(i => ex[i].title === m[0] && ex[i].ch === 17); // Chapter 17: a flow's name can also be a warm-up drill
      if (!m[2]) m[2] = pages.length ? text(ex[pages[0]].md) : '';
      const md = `**Dose:** ${m[1]}\n${m[2]}`;
      pages.forEach(i => {
        ex[i].md = md;
      });
      TY.exmap[m[0]] = pages.length ? pages[0] : add({ title: m[0], md });
    }

  // TY.flows: how to, then each kind's list and its flows, then the weekend and the extra movements.
  const old = t => TY.flows.find(f => f.title.startsWith(t)),
    more = old('Additional Mobility Movements'),
    howTo =
      "- **One round, about one minute per movement.** Each movement lists its reps or hold time.\n- **Move slowly and breathe.** Exhale as you move deeper.\n- **Mobility, not pain.** Work to the edge of your range, never past it.\n- **Your session names the day's flow.** They rotate, so back-to-back days feel different.\n- **Quick flows** are the three movements that matter most from the day's flow. Finish early and the time left goes to your main work.\n- **Deep flows** are long holds for weekends, or any evening after training. Don't do them right before you lift or run.";
  const weekend = `On Saturday and Sunday:\n\n1. **Deep Flow,** about 10 minutes. The week's plan names which one.\n2. **Any 5-minute flow** you want more of: Hip Flow, Upper Flow, or Run Flow.\n\nHold each deep stretch at a level you can breathe through, and ease out slowly.`;
  const moved = new Set(FLOWS.flatMap(f => (f.moves || []).map(m => m[0])));
  const extras = more
    ? more.md
        .split('\n')
        .filter(l => {
          const m = /^\| \*\*(.+?)\*\*/.exec(l);
          return !m || !moved.has(m[1]);
        })
        .join('\n')
        .replace(
          'These appear in warm-ups, between sets, and in the weekend routine.',
          'These appear in warm-ups, between sets, and in cool-downs.',
        )
    : '';
  TY.flows = [
    { title: 'How to Do the Flows', md: howTo },
    ...FLOW_KINDS.flatMap(k => [
      { title: k + ' Flow', kind: k, pick: true, md: '' },
      ...FLOWS.filter(f => f.kind === k).map(f => ({
        title: `${flowName(f)}: ${f.sub}`,
        kind: k,
        n: f.n,
        sub: f.sub,
        md: flowMd(f),
      })),
    ]),
    { title: 'The Weekend Routine (15 Minutes)', md: weekend },
    { title: 'Additional Mobility Movements', md: extras },
  ];

  // The same pages in the Exercise Guide and My Workouts. flow (or qflow) opens the flow instead of a page of text.
  const page = (was, title, o) => {
    let i = at(was);
    if (i < 0) i = add({ title });
    Object.assign(
      ex[i],
      { title, md: 'Pick a flow. Each one is a single round, about 5 minutes.' },
      o,
    );
    return i;
  };
  for (const k of ['Hip', 'Upper', 'Run']) {
    TY.exmap[k + ' Flow'] = page(
      `The ${k} Flow (${{ Hip: 'Lower-Body', Upper: 'Upper-Body', Run: 'Run' }[k]} Days)`,
      k + ' Flow',
      { flow: flowIndex(k) },
    );
    TY.exmap[`Quick ${k} Flow`] = page(`Quick ${k} Flow`, `Quick ${k} Flow`, { qflow: k });
  }
  TY.exmap['Deep Flow'] = page('Quick Flows', 'Deep Flow', { flow: flowIndex('Deep') });
  page('How to Do the Flows', 'How to Do the Flows', { md: howTo });
  page('Additional Mobility Movements', 'Additional Mobility Movements', { md: extras });
  TY.exmap['Weekend Mobility Routine'] = page(
    'The Weekend Routine (15–20 Minutes)',
    'The Weekend Routine (15 Minutes)',
    { md: weekend, flow: TY.flows.findIndex(f => /^The Weekend Routine/.test(f.title)) },
  );
  TY.flows.forEach((f, i) => {
    if (f.n) add({ title: f.title, md: f.md, flow: i });
  });

  const term = (t, d) => {
    const g = TY.glossary.find(x => x.term === t);
    if (g) g.definition = d;
  };
  term(
    'Mobility Flow',
    'the 5-minute movement routine that opens every session. Hip and upper flows have five versions each and run flows three, so they rotate. Three deep stretch flows are for weekends.',
  );
  term(
    'Quick Flow',
    "the three movements that matter most from the day's mobility flow. It keeps the 5-minute slot.",
  );

  // The rear delt lift that replaces the weighted face pull (Jon, 2026-12-24). The banded face pull stays in Upper Flow 1.
  const how =
    'Set a bench to 30–45 degrees and lie chest down. Light dumbbells, thumbs turned up, elbows slightly bent. Raise your arms out to shoulder height, then lower for 2–3 seconds. Stop the set when you start to shrug.';
  TY.exmap[REAR_DELT] = add({
    title: REAR_DELT,
    ch: 14,
    md: '- **How to Do It:** ' + how,
    mus: ['Shoulders', 'Back'],
    eq: ['Dumbbell'],
  });
  const table = ex[at('Rear Shoulders and Upper Back')];
  if (table)
    table.md = table.md.replace(/^\| \*\*Face Pull\*\* \|.*$/m, `| **${REAR_DELT}** | ${how} |`);
  TY.subs = TY.subs.replace(/^\| Face pull \|.*\n/m, ''); // it needs no cable, so there is nothing to swap
})();

/* Which flow each day gets. Each kind runs 1, 2, 3 … and starts over, from Week 1 of the first cycle to the last week, so a
   Tuesday and Thursday always get neighbors in the list. Upper 1 and 3, the two kneeling rotations, never share a week.
   Entry Week is set by hand: Tuesday teaches Upper 1 and Hip 2 in full, and Upper 1 comes back as Week 1's quick flow. */
const ENTRY_FLOWS = [{}, { Upper: 1, Hip: 2 }, { Run: 1 }, { Hip: 5 }, { Run: 2, Deep: 3 }];
const FLOW_NAMED = /\b((?:Quick )?)(Hip|Upper|Run) Flow\b(?! \d)/;
function programFlows() {
  const counter = () => {
    const c = {};
    return kind => {
      const n = FLOWS.filter(f => f.kind === kind).length;
      c[kind] = ((c[kind] || 0) % n) + 1;
      return c[kind];
    };
  };
  const week = (w, next) => {
    (w.days || []).forEach((d, di) =>
      d.blocks.forEach(b => {
        (b.exercises || []).forEach(x => {
          if (x.name === 'Face Pull') x.name = REAR_DELT;
        });
        const lines = b.lines || [],
          m = FLOW_NAMED.exec(b.title);
        if (/^Weekend Mobility Routine/.test(b.title)) {
          const n = next('Deep', di);
          b.lines = [
            `Deep Flow ${n}: ${flowOf('Deep', n).sub}, about 10 min`,
            'Any 5-minute flow you want more of',
          ];
        } else if (m) {
          const n = next(m[2], di),
            f = flowOf(m[2], n),
            quick = !!m[1];
          b.title = b.title.replace(FLOW_NAMED, `$1$2 Flow ${n}`);
          // Entry Week teaches a flow by listing it. Everywhere else its name opens it.
          if (lines.length > 1)
            b.lines = [
              ...f.moves.map(x => `${x[0]}: ${x[1]}`),
              ...lines
                .filter(l => /^Note:/.test(l))
                .map(
                  () =>
                    'Note: Go slow. Tap a movement to see how to do it. From Week 1 on, the flows rotate, so each session names its own.',
                ),
            ];
          else
            b.lines = [
              `${f.sub}: ${f.steps ? `one linked flow, ${quick ? 'two' : 'four'} passes` : quick ? 'three movements, one round' : 'all five movements, one round'}`,
            ];
        } else
          b.lines =
            b.lines &&
            lines.map(l =>
              /Run Flow stretches/.test(l)
                ? l.replace('the Run Flow stretches', 'the three Run Flow 1 stretches')
                : FLOW_NAMED.test(l)
                  ? l.replace(FLOW_NAMED, (x, q, k) => `${q}${k} Flow ${next(k, di)}`)
                  : l,
            );
        if (!b.lines) delete b.lines;
      }),
    );
    if ((w.weekend || []).some(x => /Weekend Mobility Routine(?! \()/.test(x))) {
      const n = next('Deep');
      w.weekend = w.weekend.map(x =>
        x.replace(/Weekend Mobility Routine(?! \()/, `Weekend Mobility Routine (Deep Flow ${n})`),
      );
    }
  };
  const ramp = counter(),
    main = counter();
  TY.onramp.weeks.forEach(w => week(w, ramp));
  week(TY.entry, (kind, di) => (ENTRY_FLOWS[di] || {})[kind] || 1);
  TY.cycles.forEach(c => c.weeks.forEach(w => week(w, main)));
}
