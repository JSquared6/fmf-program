import { FEET, fromSide, pair, splitStance, squat, steps } from './poses.js';
/** Drawings of jumps. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const JUMPS = {
  'Broad Jump': pair(
    fromSide(34, 70, 44, [30, 62], [44, 90]),
    fromSide(52, 46, 22, [80, 30], [72, 72], { footAngle: -10 }),
    [],
    { labels: ['Load', 'Jump forward'] },
  ),
  'Box Jump': pair(
    fromSide(26, 70, 40, [22, 62], [38, 90]),
    fromSide(62, 50, 24, [80, 42], [73, 68]),
    [['box', 60, 70, 30]],
    { labels: ['Load', 'Land soft'] },
  ),
  'Seated Box Jump': pair(
    fromSide(24, 72, 24, [26, 66], [40, 90]),
    fromSide(62, 50, 24, [80, 42], [73, 68]),
    [
      ['box', 60, 70, 30],
      ['bench', 8, 32, 77],
    ],
    { labels: ['Seated', 'Land soft'] },
  ),
  'Squat Jump': pair(
    squat([38, 72]),
    fromSide(50, 42, 0, [51, 18], [50, 79], { footAngle: 60 }),
    [],
    {
      labels: ['Squat', 'Jump'],
    },
  ),
  'The Leg Blaster': steps(
    [
      squat([74, 54]),
      splitStance(70, [51, 70]),
      fromSide(50, 42, 0, [62, 40, 38, 40], [60, 76, 40, 76], { footAngle: 50 }),
      fromSide(50, 42, 0, [51, 18], [50, 79], { footAngle: 60 }),
    ],
    [],
    { labels: ['Squats', 'Lunges', 'Jump lunges', 'Squat jumps'] },
  ),
  'Pogo Hops': pair(
    fromSide(49, 54, 0, [54, 54], FEET),
    fromSide(50, 45, 0, [54, 45], [50, 83], { footAngle: 60 }),
    [],
    { labels: ['Bounce', 'Off your ankles'] },
  ),
};
