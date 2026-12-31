import {
  FEET,
  hinge,
  onBack,
  OVERHEAD,
  pair,
  plankHigh,
  splitStance,
  stand,
  steps,
} from './poses.js';
/** Drawings of olympic lifts. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const OLYMPIC_LIFTS = {
  'Power Clean': steps(
    [
      { x: 36, y: 67, lean: 58, hands: [57, 79], feet: FEET },
      { x: 50, y: 49, lean: -6, hands: [55, 42], feet: [51, 87], footAngle: 40, elbow: -1 },
      { x: 45, y: 58, lean: 4, hands: [53, 38], feet: FEET },
    ],
    ['barbell'],
    { labels: ['Start', 'Pull', 'Catch'] },
  ),
  'Hang Power Clean': steps(
    [
      { x: 38, y: 56, lean: 55, hands: [58, 66], feet: FEET },
      { x: 50, y: 49, lean: -6, hands: [55, 42], feet: [51, 87], footAngle: 40 },
      { x: 45, y: 58, lean: 4, hands: [53, 38], feet: FEET },
    ],
    ['barbell'],
    { labels: ['Start', 'Pull', 'Catch'] },
  ),
  Thruster: pair(
    { x: 37, y: 75, lean: 20, hands: [51, 57], feet: FEET },
    stand(OVERHEAD),
    ['barbell'],
    {
      labels: ['Squat', 'Stand and press'],
    },
  ),
  'Snatch to Overhead Squat': steps(
    [
      { x: 36, y: 67, lean: 58, hands: [57, 79], feet: FEET },
      stand(OVERHEAD),
      { x: 36, y: 74, lean: 20, hands: [47, 27], feet: FEET },
    ],
    ['barbell'],
    { labels: ['Start', 'Overhead', 'Squat'] },
  ),
  'Clean & Squat (Dumbbell or Kettlebell)': steps(
    [hinge([57, 72]), stand([54, 32]), { x: 37, y: 75, lean: 18, hands: [50, 56], feet: FEET }],
    ['dumbbells'],
    { labels: ['Hang', 'Clean', 'Squat'] },
  ),
  'Clean-Lunge-Press (Dumbbell or Kettlebell)': steps(
    [stand([54, 32]), splitStance({ hipsAt: 70, hands: [54, 50] }), stand(OVERHEAD)],
    ['dumbbells'],
    { labels: ['Clean', 'Lunge', 'Press'] },
  ),
  'Clean, Press & Walkout': steps([hinge([57, 72]), stand(OVERHEAD), plankHigh()], [], {
    labels: ['Clean', 'Press', 'Walk out'],
  }),
  'Dumbbell Complex': steps([hinge([57, 72]), stand([54, 32]), stand(OVERHEAD)], ['dumbbells'], {
    labels: ['Hinge', 'Clean', 'Press'],
  }),
  'Ball Slam': pair(stand([53, 5]), hinge([62, 74]), ['ball']),
  'Ball Throw': pair(
    { x: 40, y: 72, lean: 26, hands: [56, 54], feet: FEET },
    { x: 50, y: 47, lean: 0, hands: [54, 5], feet: [51, 86], footAngle: 30 },
    ['ball'],
    { labels: ['Load', 'Throw'] },
  ),
  'Wall Ball': pair({ x: 37, y: 75, lean: 16, hands: [54, 56], feet: FEET }, stand([60, 7]), [
    'ball',
    ['line', 88, -14, 88, 91],
  ]),
  'Medicine Ball Get-Up': pair(onBack([40, 74]), stand([58, 38]), ['ball']),
};
