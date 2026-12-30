/** The Run Flows. The Flow type in flow-list.js says what each property is for. @type {import('./flow-list.js').Flow[]} */
export const RUN_FLOWS = [
  {
    kind: 'Run',
    n: 1,
    sub: 'Leg Swings',
    moves: [
      { name: 'Low Lunge Hip Flexor Stretch', dose: '20 s each side', isQuick: true },
      { name: 'Figure-4 Stretch', dose: '20 s each side' },
      { name: 'Instep Stretch', dose: '20 s' },
      {
        name: 'Leg Swings',
        dose: '10 reps front to back and 10 reps side to side, each leg',
        isQuick: true,
      },
      { name: 'A-Skips', dose: '2 × 20 yd', isQuick: true },
    ],
  },
  {
    kind: 'Run',
    n: 2,
    sub: 'Feet First',
    moves: [
      {
        name: 'Toe Squat',
        dose: '20 s',
        how: 'Kneel with your toes tucked. Sit back on your heels.',
      },
      {
        name: 'Foot March',
        dose: '10 reps each side',
        how: 'Stand tall. Rise onto one calf, lower, switch. Then rock back and lift your toes.',
        isQuick: true,
      },
      {
        name: 'Rear Lunge',
        dose: '5 reps each side',
        how: 'Hands on hips. Step straight back onto the ball of your foot, then return.',
        isQuick: true,
      },
      {
        name: 'Standing Windmill',
        dose: '5 reps each side',
        how: 'Wide stance, arms out. Bend and reach one hand to the opposite foot.',
      },
      {
        name: 'Pogo Hops',
        dose: '2 × 20 reps',
        how: 'Small, quick hops off your ankles. Knees nearly straight.',
        isQuick: true,
      },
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
];
