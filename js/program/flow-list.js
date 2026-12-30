// One movement: [name, dose, how, 1 when it's one of the three quick-flow movements].
// Where the book already teaches a movement (how is ''), its page keeps the book's words and gets the dose below.
export const FLOWS = [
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

export const FLOW_KINDS = ['Hip', 'Upper', 'Run', 'Deep'];

export const REAR_DELT = 'Chest-Supported Rear Delt Fly';
