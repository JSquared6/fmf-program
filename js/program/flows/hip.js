/** The Hip Flows. The Flow type in flow-list.js says what each property is for. @type {import('./flow-list.js').Flow[]} */
export const HIP_FLOWS = [
  {
    kind: 'Hip',
    n: 1,
    sub: 'Floor',
    moves: [
      { name: 'Adductor Rock to Hip Walkout', dose: '5 reps each side' },
      { name: '90/90 Shin Box', dose: '5 reps each side', isQuick: true },
      {
        name: 'Low Lunge with Rotation',
        dose: '3 reps each side, 2 s hold at the top',
        isQuick: true,
      },
      { name: 'Glute Bridge', dose: '10 reps, 2 s squeeze at the top' },
      { name: 'Squat to Stand', dose: '5 reps', isQuick: true },
    ],
  },
  {
    kind: 'Hip',
    n: 2,
    sub: 'Standing',
    moves: [
      {
        name: 'Pyramid Hinge',
        dose: '5 reps each side',
        how: 'Split stance, hips square. Hinge long over a straight front leg, then stand.',
      },
      {
        name: 'Lateral Squat',
        dose: '6 reps each side',
        how: 'Wide stance. Sit over one foot, heel down, other leg straight.',
        isQuick: true,
      },
      {
        name: 'Squat Knee Drop',
        dose: '5 reps each side',
        how: 'In a deep squat, rotate one knee in toward the floor, then switch.',
        isQuick: true,
      },
      {
        name: 'Toe and Ankle Rock',
        dose: '8 reps',
        how: 'Stay in the squat. Rock onto your toes, then back to flat feet.',
      },
      { name: 'Hip Airplane', dose: '5 reps each side', isQuick: true },
    ],
  },
  {
    kind: 'Hip',
    n: 3,
    sub: 'Lunge Chain',
    note: 'Do the first four on one side without stopping, then switch.',
    quickNote: 'Do the first two on one side without stopping, then switch.',
    moves: [
      {
        name: 'Ankle Rock',
        dose: '8 reps each side',
        how: 'Half-kneeling. Drive your front knee over your toes, heel down.',
        isQuick: true,
      },
      {
        name: 'Lizard Lunge',
        dose: '20 s each side',
        how: 'Both hands inside your front foot. Sink toward your forearms with a flat back.',
      },
      {
        name: 'Half Split',
        dose: '5 reps each side',
        how: 'From a low lunge, shift your hips back and straighten your front leg, then return to the lunge.',
        isQuick: true,
      },
      {
        name: 'Three-Legged Dog',
        dose: '5 reps each side',
        how: 'From down dog, lift one leg, bend the knee, and open your hip.',
      },
      { name: 'Birddog to Gecko', dose: '5 reps each side', isQuick: true },
    ],
  },
  {
    kind: 'Hip',
    n: 4,
    sub: 'On Your Back',
    moves: [
      {
        name: 'Single-Leg Circle',
        dose: '5 reps each way, each leg',
        how: 'On your back, one leg up. Circle it from the hip and keep your pelvis still.',
        isQuick: true,
      },
      {
        name: 'Hamstring Floss',
        dose: '8 reps each side',
        how: 'On your back, hold behind your thigh. Straighten and bend your knee.',
        isQuick: true,
      },
      {
        name: 'Lying Windshield Wiper',
        dose: '6 reps each side',
        how: 'On your back, knees bent at 90, arms wide. Lower both knees side to side.',
      },
      {
        name: 'Side Kick',
        dose: '8 reps each side',
        how: 'Lie on your side. Swing your top leg forward, then sweep it long behind you.',
      },
      {
        name: 'Rolling Bridge',
        dose: '5 reps',
        how: 'On your back, feet flat. Peel up from your tailbone one bone at a time. Roll down slowly.',
        isQuick: true,
      },
    ],
  },
  {
    kind: 'Hip',
    n: 5,
    sub: 'Kneeling to Squat',
    moves: [
      {
        name: 'Rock-Back',
        dose: '10 reps',
        how: 'On all fours, back flat. Rock your hips toward your heels.',
      },
      {
        name: 'Kneeling Hip Circle',
        dose: '4 reps each way, each leg',
        how: 'On all fours, circle one bent knee up, out, and behind you. Trunk still.',
        isQuick: true,
      },
      {
        name: 'Couch Stretch',
        dose: '25 s each side',
        how: 'Back shin up a wall or bench. Squeeze that glute and stay tall.',
        isQuick: true,
      },
      {
        name: 'Pedal Down Dog',
        dose: '10 reps each side',
        how: 'From down dog, hips high. Bend one knee and press the other heel down.',
      },
      {
        name: 'Squat with Reach',
        dose: '5 reps each side',
        how: 'In a deep squat, one hand down. Turn and reach the other to the ceiling.',
        isQuick: true,
      },
    ],
  },
];
