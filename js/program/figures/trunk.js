import {
  FEET_WIDE,
  fromFront,
  fromSide,
  hang,
  hold,
  legRaise,
  onBack,
  onFours,
  pair,
  plankHigh,
  plankLow,
  PULL_UP_BAR,
  sidePlank,
  steps,
} from './poses.js';
/** Drawings of trunk. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const TRUNK = {
  'Ab Rollout': pair(
    fromSide(46, 71, 34, [66, 84], [27, 90], { footAngle: 180 }),
    fromSide(51, 77, 80, [93, 85], [19, 90], { footAngle: 180 }),
    ['wheel'],
  ),
  'Hanging Leg Raise': legRaise([80, 46]),
  'Hanging Knee Raise with Twist': legRaise([66, 52]),
  'Reverse Sit-Up': pair(
    onBack([54, 89], [76, 90]),
    fromSide(54, 82, -78, [54, 89], [62, 54], { footAngle: -30 }),
  ),
  'Ankles to Bar': legRaise([53, -2], 34),
  'Toes to Bar': legRaise([53, -2], 34),
  'Knee Raise': legRaise([66, 52]),
  'Straight-Leg Raise': legRaise([86, 38]),
  'Kneeling Rope Cable Crunch': pair(
    fromSide(44, 71, 12, [54, 40], [25, 90], { footAngle: 180 }),
    fromSide(40, 74, 72, [68, 72], [25, 90], { footAngle: 180 }),
    [
      ['post', 90],
      ['cable', 78, -10],
      ['line', 78, -10, 90, -10],
    ],
  ),
  'Incline Garhammer Raise': pair(
    fromSide(56, 74, -52, [27, 48], [76, 72], { footAngle: -30 }),
    fromSide(52, 66, -62, [27, 48], [62, 42], { footAngle: -30 }),
    [
      ['pad', 26, 57, 58, 82],
      ['line', 44, 74, 44, 91],
    ],
  ),
  'Sit-Up': pair(onBack([26, 84], [76, 90]), fromSide(56, 86, 8, [58, 58], [76, 90])),
  'Flutter Kicks': pair(
    onBack([54, 89], [93, 74, 94, 84], { footAngle: -60 }),
    onBack([54, 89], [94, 84, 93, 74], { footAngle: -60 }),
    [],
    { labels: ['Switch', 'Switch'] },
  ),
  'Russian Twist': pair(
    fromSide(48, 84, -28, [52, 68], [72, 80]),
    fromSide(48, 84, -28, [36, 80], [72, 80]),
    ['plate'],
  ),
  Plank: hold(fromSide(47, 78, 80, [82, 89], [10, 85], { footAngle: 80, elbow: -1 })),
  'Elevated Front Bridge': hold(fromSide(50, 74, 98, [84, 89], [13, 68], { footAngle: 80 }), [
    ['bench', 2, 22, 74],
  ]),
  'Side Plank': hold(sidePlank()),
  'Side Plank with Leg Raise': pair(sidePlank(), sidePlank({ feet: [14, 87, 16, 62] })),
  'Side Plank Sandwich': steps([sidePlank(), plankLow(), sidePlank()], [], {
    labels: ['Hold a side', '5 push-ups', 'Other side'],
  }),
  'Side Plank Inner-Thigh Hold': hold(
    fromSide(51, 74, 97, [87, 89, 77, 54], [36, 87, 14, 68], { footAngle: [150, -30] }),
    [['bench', 2, 24, 75]],
  ),
  'Copenhagen Adductor': hold(
    fromSide(51, 74, 97, [87, 89, 77, 54], [15, 81, 14, 68], { footAngle: -30 }),
    [['bench', 2, 24, 73]],
  ),
  'Plank Kettlebell Saw': pair(plankHigh([58, 84, 70, 90]), plankHigh([82, 84, 70, 90]), [
    'kettlebell',
  ]),
  'Hollow Hold': hold(fromSide(54, 86, -76, [8, 72], [90, 74], { footAngle: -50 })),
  'Dead Bug': pair(
    onBack([33, 63], [76, 66], { knee: 1, footAngle: -20 }),
    onBack([12, 78, 33, 63], [76, 66, 93, 82], { footAngle: -20 }),
  ),
  Birddog: pair(onFours(), onFours({ hands: [63, 90, 86, 62], feet: [3, 68, 21, 90] })),
  'Birddog to Gecko': pair(
    onFours({ hands: [63, 90, 86, 62], feet: [3, 68, 21, 90] }),
    onFours({ hands: [63, 90], feet: [40, 72, 21, 90] }),
    [],
    { labels: ['Reach', 'Knee to elbow'] },
  ),
  'Kneeling Plate Arc': steps(
    [
      fromFront(50, 71, 0, [32, 66, 38, 66], [44, 90, 56, 90], { kneels: true }),
      fromFront(50, 71, 0, [46, 24, 54, 24], [44, 90, 56, 90], { kneels: true }),
      fromFront(50, 71, 0, [62, 66, 68, 66], [44, 90, 56, 90], { kneels: true }),
    ],
    ['plate'],
    { labels: ['One hip', 'Overhead', 'Other hip'] },
  ),
  'Kneeling Triangle': steps(
    [
      fromFront(50, 71, 0, [46, 24, 54, 24], [44, 90, 56, 90], { kneels: true }),
      fromFront(50, 71, -14, [26, 32, 32, 28], [44, 90, 56, 90], { kneels: true }),
      fromFront(50, 71, 14, [68, 28, 74, 32], [44, 90, 56, 90], { kneels: true }),
    ],
    ['plate'],
    { labels: ['Overhead', 'Left', 'Right'] },
  ),
  'Standing Cable Chop': pair(
    fromFront(50, 54, 0, [68, 22, 74, 26], FEET_WIDE),
    fromFront(48, 56, 0, [28, 56, 34, 60], FEET_WIDE),
    [
      ['post', 94],
      ['cable', 94, -8],
    ],
  ),
  Woodchopper: pair(
    fromFront(50, 54, 0, [68, 22, 74, 26], FEET_WIDE),
    fromFront(48, 56, 0, [28, 56, 34, 60], FEET_WIDE),
    ['ball'],
  ),
  'Torso Circles': pair(
    fromFront(50, 53, -14, [40, 40, 46, 40], FEET_WIDE),
    fromFront(50, 53, 14, [54, 40, 60, 40], FEET_WIDE),
    ['plate'],
  ),
  'Bar Seesaw': pair(
    fromFront(50, 53, -16, [26, 34, 58, 24], FEET_WIDE),
    fromFront(50, 53, 16, [42, 24, 74, 34], FEET_WIDE),
    ['barFromFront'],
  ),
  'Band Rotation': pair(
    fromFront(50, 53, 0, [68, 33, 72, 33], FEET_WIDE),
    fromFront(50, 53, 0, [28, 33, 32, 33], FEET_WIDE),
    [
      ['post', 94],
      ['band', 94, 33],
    ],
  ),
  'Windshield Wiper': pair(
    hang({ feet: [16, 34, 20, 40], kneesIn: true }),
    hang({ feet: [80, 40, 84, 34], kneesIn: true }),
    PULL_UP_BAR,
    { labels: ['One side', 'Other side'] },
  ),
  'Arm Haulers': pair(
    fromSide(46, 86, 88, [92, 84], [10, 87], { footAngle: 170 }),
    fromSide(46, 86, 82, [48, 80], [10, 87], { footAngle: 170 }),
  ),
};
