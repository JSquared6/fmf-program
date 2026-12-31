import { carry, FEET, hinge, onBack, pair, plankHigh, stand, standFacing, steps } from './poses.js';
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
      { x: 56, y: 86, lean: -48, hands: [38, 46, 24, 88], feet: [74, 90, 93, 88] },
      {
        x: 50,
        y: 69,
        lean: 0,
        hands: [50, 21, 40, 66],
        feet: [66, 90, 31, 90],
        footAngle: [0, 180],
      },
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
    { x: 37, y: 57, lean: 74, hands: [59, 74], feet: FEET },
    { x: 37, y: 57, lean: 74, hands: [47, 58], feet: FEET },
    ['kettlebells'],
  ),
  'The Single-Bell Complex': steps(
    [
      { x: 37, y: 57, lean: 74, hands: [47, 58], feet: FEET },
      stand([73, 33]),
      { x: 37, y: 75, lean: 16, hands: [53, 58], feet: FEET },
      plankHigh(),
    ],
    ['kettlebell'],
    { labels: ['Row, clean', 'Swing', 'Squat, curl', 'Push-ups'] },
  ),
  'Sandbag Get-Up': steps(
    [
      onBack([36, 76]),
      { x: 50, y: 69, lean: 6, hands: [54, 46], feet: [66, 90, 31, 90], footAngle: [0, 180] },
      stand([55, 28]),
    ],
    ['sandbag'],
    { labels: ['Lie', 'Kneel', 'Stand'] },
  ),
  'Sandbag Snatch': pair({ x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET }, stand([52, 6]), [
    'sandbag',
  ]),
  'Sandbag Clean': pair({ x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET }, stand([58, 33]), [
    'sandbag',
  ]),
  'Cross Clean': pair(
    { x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET },
    stand([54, 22]),
    ['sandbag'],
    {
      labels: ['Start', 'To one shoulder'],
    },
  ),
  'Clean and Press': steps(
    [{ x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET }, stand([58, 33]), stand([53, 4])],
    ['sandbag'],
    { labels: ['Start', 'Clean', 'Press'] },
  ),
  'Clean and Squat': steps(
    [
      { x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET },
      stand([58, 33]),
      { x: 37, y: 75, lean: 18, hands: [54, 58], feet: FEET },
    ],
    ['sandbag'],
    { labels: ['Start', 'Clean', 'Squat'] },
  ),
  'Keg Lift': pair({ x: 35, y: 74, lean: 50, hands: [60, 72], feet: FEET }, stand([60, 42]), [
    'sandbag',
  ]),
  'Squat Thrust': pair({ x: 37, y: 75, lean: 18, hands: [54, 58], feet: FEET }, stand([53, 4]), [
    'sandbag',
  ]),
  'Bear-Hug Carry': carry([62, 38], ['sandbag']),
  'Sandbag Over-the-Top': steps(
    [
      { x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET },
      stand([53, 4]),
      { x: 35, y: 72, lean: 60, hands: [58, 82], feet: FEET },
    ],
    ['sandbag'],
    { labels: ['One side', 'Overhead', 'Other side'] },
  ),
};
