import {
  BENCH,
  CHEST_DOWN_BENCH,
  chestDown,
  down,
  fromFront,
  fromSide,
  hang,
  hinge,
  onBench,
  pair,
  PULL_UP_BAR,
  pulledUp,
  SEAT,
  seated,
  standFacing,
} from './poses.js';
/** Drawings of pull ups and rows. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const PULL_UPS_AND_ROWS = {
  'Strict Pull-Up': pair(hang(), pulledUp(), PULL_UP_BAR),
  'Vested Pull-Up': pair(hang(), pulledUp(), PULL_UP_BAR),
  'Chin-Up': pair(
    hang({ hands: [43, -6, 57, -6] }),
    pulledUp({ hands: [43, -6, 57, -6] }),
    PULL_UP_BAR,
    { labels: ['Palms to you', 'Finish'] },
  ),
  'Weighted Chin-Up': pair(
    hang({ hands: [43, -6, 57, -6] }),
    pulledUp({ hands: [43, -6, 57, -6] }),
    [...PULL_UP_BAR, 'weightBelt'],
    { labels: ['Palms to you', 'Finish'] },
  ),
  'Mixed-Grip Pull-Up': pair(
    hang({ hands: [39, -6, 61, -6] }),
    pulledUp({ hands: [39, -6, 61, -6] }),
    PULL_UP_BAR,
    { labels: ['One palm each way', 'Finish'] },
  ),
  'Inverted Row': pair(
    fromSide(48, 72, -68, [26, 40], [86, 88], { footAngle: -60 }),
    fromSide(48, 62, -62, [26, 40], [86, 86], { footAngle: -60 }),
    [
      ['dot', 26, 40],
      ['line', 26, 40, 26, 91],
    ],
  ),
  'Lat Pulldown': pair(
    fromFront(50, 70, 0, [32, 26, 68, 26], [40, 90, 60, 90]),
    fromFront(50, 70, 0, [32, 40, 68, 40], [40, 90, 60, 90]),
    ['barFromFront', ['cable', 50, -14], ['bench', 34, 66, 75]],
  ),
  'Triangle Bar Pulldown': pair(seated([53, 20]), fromSide(46, 68, -10, [51, 43], [62, 90]), [
    ['cable', 56, -14],
    ...SEAT,
  ]),
  'Straight-Arm Pulldown': pair(
    fromSide(38, 54, 24, [68, 18], [44, 90]),
    fromSide(40, 53, 10, [54, 48], [44, 90]),
    [
      ['post', 86],
      ['cable', 86, -8],
    ],
  ),
  'Lat Sweep': pair(
    fromSide(38, 54, 24, [68, 18], [44, 90]),
    fromSide(40, 53, 10, [54, 48], [44, 90]),
    [
      ['post', 86],
      ['cable', 86, -8],
    ],
  ),
  'Triangle Bar Row': pair(
    fromSide(30, 74, 8, [57, 56], [66, 80], { footAngle: -70 }),
    fromSide(30, 74, -4, [38, 60], [66, 80], { footAngle: -70 }),
    [
      ['post', 88],
      ['cable', 88, 58],
      ['bench', 18, 44, 79],
    ],
  ),
  'Seated Cable Row': pair(
    fromSide(30, 74, 8, [57, 56], [66, 80], { footAngle: -70 }),
    fromSide(30, 74, -4, [38, 60], [66, 80], { footAngle: -70 }),
    [
      ['post', 88],
      ['cable', 88, 58],
      ['bench', 18, 44, 79],
    ],
  ),
  'Incline Dumbbell Row': pair(chestDown([62, 68]), chestDown([50, 58]), [
    'dumbbells',
    ...CHEST_DOWN_BENCH,
  ]),
  'Bent-Over Dumbbell Row': pair(hinge([59, 74]), hinge([46, 58]), ['dumbbells']),
  'Birddog Dumbbell Row': pair(
    fromSide(38, 62, 88, [60, 84, 68, 72], [22, 72, 2, 56], { footAngle: 180 }),
    fromSide(38, 62, 88, [50, 64, 68, 72], [22, 72, 2, 56], { footAngle: 180 }),
    ['dumbbell', ['bench', 14, 80, 74]],
  ),
  'Chest-Supported Rear Delt Fly': pair(
    chestDown([62, 68]),
    chestDown([54, 26, 66, 28]),
    ['dumbbells', ...CHEST_DOWN_BENCH],
    { labels: ['Start', 'Out to the sides'] },
  ),
  'Incline Cable Lat Sweep': pair(
    fromSide(38, 62, 48, [78, 54], [20, 90]),
    fromSide(38, 62, 48, [42, 60], [20, 90]),
    [
      ['pad', 43, 70, 66, 49],
      ['line', 56, 60, 56, 91],
      ['post', 94],
      ['cable', 94, 78],
    ],
  ),
  'Banded Face Pull': pair(
    fromSide(40, 52, -2, [63, 28], [42, 90]),
    fromSide(40, 52, -4, [48, 21], [42, 90]),
    [
      ['post', 88],
      ['band', 88, 24],
    ],
  ),
  'Face Pull': pair(
    fromSide(40, 52, -2, [63, 28], [42, 90]),
    fromSide(40, 52, -4, [48, 21], [42, 90]),
    [
      ['post', 88],
      ['cable', 88, 24],
    ],
  ),
  'Band Pull-Apart': pair(standFacing([44, 33, 56, 33]), standFacing([19, 30, 81, 30]), [
    'bandBetweenHands',
  ]),
  'Dumbbell Pullover': down(onBench([34, 41]), onBench([13, 56]), ['uprightDumbbellLow', ...BENCH]),
};
