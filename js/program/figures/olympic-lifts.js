import {
  FEET,
  fromSide,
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
      fromSide(36, 67, 58, [57, 79], FEET),
      fromSide(50, 49, -6, [55, 42], [51, 87], { footAngle: 40, elbow: -1 }),
      fromSide(45, 58, 4, [53, 38], FEET),
    ],
    ['barbell'],
    { labels: ['Start', 'Pull', 'Catch'] },
  ),
  'Hang Power Clean': steps(
    [
      fromSide(38, 56, 55, [58, 66], FEET),
      fromSide(50, 49, -6, [55, 42], [51, 87], { footAngle: 40 }),
      fromSide(45, 58, 4, [53, 38], FEET),
    ],
    ['barbell'],
    { labels: ['Start', 'Pull', 'Catch'] },
  ),
  Thruster: pair(fromSide(37, 75, 20, [51, 57], FEET), stand(OVERHEAD), ['barbell'], {
    labels: ['Squat', 'Stand and press'],
  }),
  'Snatch to Overhead Squat': steps(
    [fromSide(36, 67, 58, [57, 79], FEET), stand(OVERHEAD), fromSide(36, 74, 20, [47, 27], FEET)],
    ['barbell'],
    { labels: ['Start', 'Overhead', 'Squat'] },
  ),
  'Clean & Squat (Dumbbell or Kettlebell)': steps(
    [hinge([57, 72]), stand([54, 32]), fromSide(37, 75, 18, [50, 56], FEET)],
    ['dumbbells'],
    { labels: ['Hang', 'Clean', 'Squat'] },
  ),
  'Clean-Lunge-Press (Dumbbell or Kettlebell)': steps(
    [stand([54, 32]), splitStance(70, [54, 50]), stand(OVERHEAD)],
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
    fromSide(40, 72, 26, [56, 54], FEET),
    fromSide(50, 47, 0, [54, 5], [51, 86], { footAngle: 30 }),
    ['ball'],
    { labels: ['Load', 'Throw'] },
  ),
  'Wall Ball': pair(fromSide(37, 75, 16, [54, 56], FEET), stand([60, 7]), [
    'ball',
    ['line', 88, -14, 88, 91],
  ]),
  'Medicine Ball Get-Up': pair(onBack([40, 74]), stand([58, 38]), ['ball']),
};
