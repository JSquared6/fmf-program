/** The three deep stretch flows, for weekends. The Flow type in flow-list.js says what each property is for. @type {import('./flow-list.js').Flow[]} */
export const DEEP_FLOWS = [
  {
    kind: 'Deep',
    n: 1,
    sub: 'Hips',
    moves: [
      {
        name: 'Frog Stretch',
        dose: '90 s',
        how: 'On all fours, slide your knees out wide with your shins parallel, forearms down. Ease your hips back and hold.',
      },
      { name: 'Pigeon Stretch', dose: '90 s each side' },
      {
        name: 'Half Saddle',
        dose: '60 s each side',
        how: 'Sit on one heel, other leg straight. Lean back on your hands. Skip it if your knee or back complains.',
      },
      {
        name: 'Happy Baby',
        dose: '60 s',
        how: 'On your back, hold the outsides of your feet. Pull your knees toward your armpits.',
      },
    ],
  },
  {
    kind: 'Deep',
    n: 2,
    sub: 'Shoulders and Chest',
    moves: [
      {
        name: 'Wall Down Dog',
        dose: '60 s',
        how: 'Hands on a wall at shoulder height. Step back and sink your chest.',
      },
      {
        name: 'Prone Arm Cross',
        dose: '45 s each side',
        how: 'Face down, both arms threaded across under your chest.',
      },
      {
        name: 'Cow-Face Arms',
        dose: '45 s each side',
        how: "One hand down your back, one up. Use a band if they don't meet.",
      },
      {
        name: 'Mermaid',
        dose: '45 s each side',
        how: 'Sit with your legs folded to one side. Reach up and over.',
      },
      {
        name: 'Camel',
        dose: '2 × 30 s',
        how: 'Kneel tall, hands on your hips. Lift your chest and lean back.',
      },
    ],
  },
  {
    kind: 'Deep',
    n: 3,
    sub: 'Legs and Back',
    moves: [
      {
        name: 'Wide-Leg Fold with Clasp',
        dose: '60 s',
        how: 'Wide stance, fingers laced behind you. Fold and let your hands float up.',
      },
      {
        name: 'Calf Stretch',
        dose: '45 s each side',
        how: 'Staggered stance, back heel down. Bend the back knee halfway through.',
      },
      {
        name: 'Stacked Shins',
        dose: '60 s each side',
        how: 'Sit with one shin on top of the other. Hinge forward.',
      },
      {
        name: 'Seated Twist',
        dose: '45 s each side',
        how: 'Cross one foot over the other thigh. Turn toward the raised knee.',
      },
      {
        name: 'Sphinx',
        dose: '60 s',
        how: 'Face down on your forearms. Draw your chest forward and up.',
      },
    ],
  },
];
