import {
  fromFront,
  fromSide,
  hold,
  kneel,
  lyingFromAbove,
  onBack,
  onFours,
  pair,
  plankHigh,
  seenFromAbove,
} from './poses.js';
/** Drawings of floor mobility. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const FLOOR_MOBILITY = {
  'Cat-Camel': pair(onFours({ arch: 8 }), onFours({ arch: -7 }), [], {
    labels: ['Round up', 'Belly down'],
  }),
  'Shoulder Blade Circles': pair(onFours({ arch: 4 }), onFours({ arch: -3 }), [], {
    labels: ['Blades apart', 'Blades together'],
  }),
  'Kneeling T-Spine Rotation with Shoulder Opener': pair(
    onFours({ hands: [66, 61, 63, 90], elbowBehindHead: [62, 80] }),
    onFours({ hands: [66, 61, 63, 90], elbowBehindHead: [58, 46] }),
    [],
    { labels: ['Elbow down', 'Elbow up'] },
  ),
  'Thread the Needle': pair(
    fromSide(40, 71, 98, [86, 86, 82, 90], [21, 90], { footAngle: 180 }),
    onFours({ hands: [64, 42, 63, 90] }),
    [],
    { labels: ['Reach under', 'Reach up'] },
  ),
  'Wrist Rocks': pair(onFours(), fromSide(46, 70, 74, [63, 90], [27, 90], { footAngle: 180 }), [], {
    labels: ['Back', 'Forward'],
  }),
  'Rock-Back': pair(onFours(), fromSide(28, 76, 85, [66, 90], [21, 90], { footAngle: 180 }), [], {
    labels: ['Start', 'Rock back'],
  }),
  'Kneeling Hip Circle': pair(onFours(), onFours({ feet: [14, 58, 21, 90] }), [], {
    labels: ['Start', 'Circle the knee'],
  }),
  "Child's Pose with Side Reach": hold(
    fromSide(25, 79, 100, [74, 89], [21, 90], { footAngle: 180 }),
  ),
  'Puppy Pose': hold(fromSide(40, 71, 112, [87, 89], [21, 90], { footAngle: 180 })),
  'Push-Up to Down Dog': pair(
    plankHigh(),
    fromSide(42, 50, 128, [78, 90], [16, 86], { footAngle: 60 }),
    [],
    {
      labels: ['Push-up', 'Hips up'],
    },
  ),
  'Downward Dog': hold(fromSide(42, 50, 128, [78, 90], [16, 86], { footAngle: 60 })),
  'Pedal Down Dog': pair(
    fromSide(42, 50, 128, [78, 90], [16, 86, 18, 82], { footAngle: [60, 75] }),
    fromSide(42, 50, 128, [78, 90], [18, 82, 16, 86], { footAngle: [75, 60] }),
    [],
    { labels: ['One heel down', 'Switch'] },
  ),
  'Three-Legged Dog': hold(
    fromSide(42, 50, 128, [78, 90], [8, 32, 16, 86], { footAngle: [220, 60] }),
  ),
  'Down Dog to Bear Crawl': pair(
    fromSide(42, 50, 128, [78, 90], [16, 86], { footAngle: 60 }),
    fromSide(36, 68, 78, [66, 90, 56, 90], [24, 87, 18, 87], { footAngle: 60 }),
    [],
    { labels: ['Down dog', 'Crawl'] },
  ),
  Cobra: hold(fromSide(44, 86, 48, [62, 90], [7, 88], { footAngle: 180 })),
  Sphinx: hold(fromSide(44, 86, 62, [78, 89], [7, 88], { footAngle: 180 })),
  'Swan Lift': pair(
    fromSide(46, 86, 90, [64, 88], [9, 88], { footAngle: 180 }),
    fromSide(46, 86, 66, [60, 80], [9, 88], { footAngle: 180 }),
  ),
  'Prone T Raise': pair(
    fromSide(46, 86, 90, [70, 89], [9, 88], { footAngle: 180 }),
    fromSide(46, 86, 82, [73, 60], [9, 88], { footAngle: 180 }),
    [],
    { labels: ['Face down', 'Lift your arms'] },
  ),
  'Low Lunge Hip Flexor Stretch': hold(
    fromSide(48, 71, -4, [50, 72], [70, 90, 22, 90], { footAngle: [0, 180] }),
  ),
  'Low Lunge with Rotation': pair(
    fromSide(42, 74, 60, [62, 90], [66, 90, 8, 88], { footAngle: [0, 60] }),
    fromSide(42, 74, 60, [64, 38, 62, 90], [66, 90, 8, 88], { footAngle: [0, 60] }),
    [],
    { labels: ['Hand down', 'Reach up'] },
  ),
  'Lizard Lunge': hold(fromSide(40, 76, 74, [66, 90], [66, 90, 5, 88], { footAngle: [0, 60] })),
  'Half Split': hold(fromSide(36, 71, 54, [66, 84], [73, 86, 18, 90], { footAngle: [-70, 180] })),
  'Couch Stretch': hold(fromSide(40, 71, 0, [44, 70], [60, 90, 24, 58], { footAngle: [0, 250] }), [
    ['line', 18, 30, 18, 91],
  ]),
  'Pigeon Stretch': hold(fromSide(42, 84, 10, [58, 88], [58, 89, 5, 88], { footAngle: [0, 180] })),
  'Frog Stretch': hold(fromFront(50, 78, 0, [38, 88, 62, 88], [20, 89, 80, 89])),
  'Figure-4 Stretch': hold(
    fromSide(46, 86, -90, [54, 72], [55, 66, 72, 66], { footAngle: [-60, -30], knee: [-1, 1] }),
  ),
  'Supine Twist': pair(
    lyingFromAbove([46, 90, 54, 90]),
    lyingFromAbove([80, 72, 82, 78], { knees: [64, 57, 68, 63] }),
    [],
    seenFromAbove(['On your back', 'Knee across']),
  ),
  'Lying Windshield Wiper': pair(
    lyingFromAbove([26, 78, 32, 82], { knees: [32, 60, 38, 64] }),
    lyingFromAbove([68, 82, 74, 78], { knees: [62, 64, 68, 60] }),
    [],
    seenFromAbove(['Knees left', 'Knees right']),
  ),
  'Hamstring Floss': pair(
    onBack([62, 72], [72, 62, 93, 88], { footAngle: [-40, -70] }),
    onBack([64, 68], [62, 49, 93, 88], { footAngle: [-90, -70] }),
  ),
  'Single-Leg Circle': pair(
    onBack([52, 89], [70, 50, 93, 88], { footAngle: -80 }),
    onBack([52, 89], [48, 50, 93, 88], { footAngle: -80 }),
    [],
    { labels: ['Circle out', 'And around'] },
  ),
  'Happy Baby': hold(fromSide(54, 86, -86, [58, 64], [62, 54], { footAngle: 180, knee: 1 })),
  'Rolling Bridge': pair(
    onBack([52, 89], [74, 90]),
    fromSide(54, 73, -118, [46, 89], [74, 90]),
    [],
    {
      labels: ['Start', 'Roll up slowly'],
    },
  ),
  'Reverse Tabletop': hold(fromSide(52, 68, -84, [28, 89], [72, 90])),
  'Seated Shoulder Extension': hold(fromSide(54, 86, -22, [26, 88], [78, 90])),
  'Seated Twist': hold(
    fromSide(46, 86, 0, [62, 72, 34, 86], [66, 90, 83, 88], { footAngle: [0, -70] }),
  ),
  'Pilates Saw': pair(
    fromSide(40, 86, 0, [56, 66], [78, 88], { footAngle: -80 }),
    fromSide(40, 86, 42, [76, 78], [78, 88], { footAngle: -80 }),
  ),
  'Instep Stretch': hold(fromSide(38, 79, -14, [28, 88], [35, 90], { footAngle: 180 })),
  'Half Saddle': hold(fromSide(42, 79, -30, [20, 86], [39, 90, 79, 90], { footAngle: [180, -70] })),
  Camel: pair(kneel([50, 71]), fromSide(54, 71, -40, [35, 74], [35, 90], { footAngle: 180 })),
  'Toe Squat': hold(fromSide(38, 77, 0, [52, 80], [35, 86], { footAngle: 80 })),
  'Side Kick': pair(
    fromSide(50, 86, -90, [30, 88], [88, 88, 88, 76]),
    fromSide(50, 86, -90, [30, 88], [80, 64, 88, 88]),
    [],
    { labels: ['Leg up', 'Kick forward'] },
  ),
  'Adductor Rock to Hip Walkout': pair(
    onFours(),
    fromSide(28, 76, 85, [66, 90], [21, 90], { footAngle: 180 }),
    [],
    { labels: ['One leg out wide', 'Rock back'] },
  ),
  '90/90 Shin Box': pair(
    fromFront(50, 80, 0, [36, 88, 64, 88], [40, 89, 78, 89], { knees: [28, 84, 66, 80] }),
    fromFront(50, 80, 0, [36, 88, 64, 88], [22, 89, 60, 89], { knees: [34, 80, 72, 84] }),
    [],
    { labels: ['Knees left', 'Knees right'] },
  ),
};
