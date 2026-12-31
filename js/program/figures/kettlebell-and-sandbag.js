import {
  carry,
  FEET,
  fromSide,
  hinge,
  onBack,
  pair,
  plankHigh,
  stand,
  standFacing,
  steps,
} from './poses.js';
/** Drawings of kettlebell and sandbag. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const KETTLEBELL_AND_SANDBAG = {
  'Kettlebell Swing': pair(hinge([42, 73]), stand([73, 33]), ['kettlebell'], {
    labels: ['Hike back', 'Snap your hips'],
  }),
  'Kettlebell Clean': pair(hinge([44, 73]), stand([55, 34]), ['kettlebell']),
  'Kettlebell Snatch': pair(hinge([44, 73]), stand([51, 4]), ['kettlebell']),
  'Turkish Get-Up': steps(
    [
      onBack([34, 62, 20, 88], [74, 90, 93, 88]),
      fromSide(56, 86, -48, [38, 46, 24, 88], [74, 90, 93, 88]),
      fromSide(50, 69, 0, [50, 21, 40, 66], [66, 90, 31, 90], { footAngle: [0, 180] }),
      stand([50, 4, 46, 52]),
    ],
    ['kettlebell'],
    { labels: ['Lie', 'Sit up', 'Kneel', 'Stand'] },
  ),
  Halo: pair(
    standFacing([46, 32, 54, 32]),
    standFacing([64, 15, 68, 18]),
    ['kettlebellAboveHands'],
    {
      labels: ['At your chest', 'Circle your head'],
    },
  ),
  'Around the World': pair(
    standFacing([44, 50, 56, 50]),
    standFacing([40, 46, 66, 50]),
    ['kettlebellInOtherHand'],
    {
      labels: ['In front', 'Around you'],
    },
  ),
  'Double-Kettlebell Row': pair(
    fromSide(37, 57, 74, [59, 74], FEET),
    fromSide(37, 57, 74, [47, 58], FEET),
    ['kettlebells'],
  ),
  'The Single-Bell Complex': steps(
    [
      fromSide(37, 57, 74, [47, 58], FEET),
      stand([73, 33]),
      fromSide(37, 75, 16, [53, 58], FEET),
      plankHigh(),
    ],
    ['kettlebell'],
    { labels: ['Row, clean', 'Swing', 'Squat, curl', 'Push-ups'] },
  ),
  'Sandbag Get-Up': steps(
    [
      onBack([36, 76]),
      fromSide(50, 69, 6, [54, 46], [66, 90, 31, 90], { footAngle: [0, 180] }),
      stand([55, 28]),
    ],
    ['sandbag'],
    { labels: ['Lie', 'Kneel', 'Stand'] },
  ),
  'Sandbag Snatch': pair(fromSide(35, 72, 60, [58, 82], FEET), stand([52, 6]), ['sandbag']),
  'Sandbag Clean': pair(fromSide(35, 72, 60, [58, 82], FEET), stand([58, 33]), ['sandbag']),
  'Cross Clean': pair(fromSide(35, 72, 60, [58, 82], FEET), stand([54, 22]), ['sandbag'], {
    labels: ['Start', 'To one shoulder'],
  }),
  'Clean and Press': steps(
    [fromSide(35, 72, 60, [58, 82], FEET), stand([58, 33]), stand([53, 4])],
    ['sandbag'],
    { labels: ['Start', 'Clean', 'Press'] },
  ),
  'Clean and Squat': steps(
    [fromSide(35, 72, 60, [58, 82], FEET), stand([58, 33]), fromSide(37, 75, 18, [54, 58], FEET)],
    ['sandbag'],
    { labels: ['Start', 'Clean', 'Squat'] },
  ),
  'Keg Lift': pair(fromSide(35, 74, 50, [60, 72], FEET), stand([60, 42]), ['sandbag']),
  'Squat Thrust': pair(fromSide(37, 75, 18, [54, 58], FEET), stand([53, 4]), ['sandbag']),
  'Bear-Hug Carry': carry([62, 38], ['sandbag']),
  'Sandbag Over-the-Top': steps(
    [fromSide(35, 72, 60, [58, 82], FEET), stand([53, 4]), fromSide(35, 72, 60, [58, 82], FEET)],
    ['sandbag'],
    { labels: ['One side', 'Overhead', 'Other side'] },
  ),
};
