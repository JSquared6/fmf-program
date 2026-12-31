import {
  BENCH,
  CHEST_DOWN_BENCH,
  chestDown,
  down,
  fromFront,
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
    { x: 48, y: 72, lean: -68, hands: [26, 40], feet: [86, 88], footAngle: -60 },
    { x: 48, y: 62, lean: -62, hands: [26, 40], feet: [86, 86], footAngle: -60 },
    [
      ['dot', 26, 40],
      ['line', 26, 40, 26, 91],
    ],
  ),
  'Lat Pulldown': pair(
    fromFront({ x: 50, y: 70, lean: 0, hands: [32, 26, 68, 26], feet: [40, 90, 60, 90] }),
    fromFront({ x: 50, y: 70, lean: 0, hands: [32, 40, 68, 40], feet: [40, 90, 60, 90] }),
    ['barFromFront', ['cable', 50, -14], ['bench', 34, 66, 75]],
  ),
  'Triangle Bar Pulldown': pair(
    seated([53, 20]),
    { x: 46, y: 68, lean: -10, hands: [51, 43], feet: [62, 90] },
    [['cable', 56, -14], ...SEAT],
  ),
  'Straight-Arm Pulldown': pair(
    { x: 38, y: 54, lean: 24, hands: [68, 18], feet: [44, 90] },
    { x: 40, y: 53, lean: 10, hands: [54, 48], feet: [44, 90] },
    [
      ['post', 86],
      ['cable', 86, -8],
    ],
  ),
  'Lat Sweep': pair(
    { x: 38, y: 54, lean: 24, hands: [68, 18], feet: [44, 90] },
    { x: 40, y: 53, lean: 10, hands: [54, 48], feet: [44, 90] },
    [
      ['post', 86],
      ['cable', 86, -8],
    ],
  ),
  'Triangle Bar Row': pair(
    { x: 30, y: 74, lean: 8, hands: [57, 56], feet: [66, 80], footAngle: -70 },
    { x: 30, y: 74, lean: -4, hands: [38, 60], feet: [66, 80], footAngle: -70 },
    [
      ['post', 88],
      ['cable', 88, 58],
      ['bench', 18, 44, 79],
    ],
  ),
  'Seated Cable Row': pair(
    { x: 30, y: 74, lean: 8, hands: [57, 56], feet: [66, 80], footAngle: -70 },
    { x: 30, y: 74, lean: -4, hands: [38, 60], feet: [66, 80], footAngle: -70 },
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
    { x: 38, y: 62, lean: 88, hands: [60, 84, 68, 72], feet: [22, 72, 2, 56], footAngle: 180 },
    { x: 38, y: 62, lean: 88, hands: [50, 64, 68, 72], feet: [22, 72, 2, 56], footAngle: 180 },
    ['dumbbell', ['bench', 14, 80, 74]],
  ),
  'Chest-Supported Rear Delt Fly': pair(
    chestDown([62, 68]),
    chestDown([54, 26, 66, 28]),
    ['dumbbells', ...CHEST_DOWN_BENCH],
    { labels: ['Start', 'Out to the sides'] },
  ),
  'Incline Cable Lat Sweep': pair(
    { x: 38, y: 62, lean: 48, hands: [78, 54], feet: [20, 90] },
    { x: 38, y: 62, lean: 48, hands: [42, 60], feet: [20, 90] },
    [
      ['pad', 43, 70, 66, 49],
      ['line', 56, 60, 56, 91],
      ['post', 94],
      ['cable', 94, 78],
    ],
  ),
  'Banded Face Pull': pair(
    { x: 40, y: 52, lean: -2, hands: [63, 28], feet: [42, 90] },
    { x: 40, y: 52, lean: -4, hands: [48, 21], feet: [42, 90] },
    [
      ['post', 88],
      ['band', 88, 24],
    ],
  ),
  'Face Pull': pair(
    { x: 40, y: 52, lean: -2, hands: [63, 28], feet: [42, 90] },
    { x: 40, y: 52, lean: -4, hands: [48, 21], feet: [42, 90] },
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
