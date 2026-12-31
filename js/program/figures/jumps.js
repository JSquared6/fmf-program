import { FEET, pair, splitStance, squat, steps } from './poses.js';
/** Drawings of jumps. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const JUMPS = {
  'Broad Jump': pair(
    { x: 34, y: 70, lean: 44, hands: [30, 62], feet: [44, 90] },
    { x: 52, y: 46, lean: 22, hands: [80, 30], feet: [72, 72], footAngle: -10 },
    [],
    { labels: ['Load', 'Jump forward'] },
  ),
  'Box Jump': pair(
    { x: 26, y: 70, lean: 40, hands: [22, 62], feet: [38, 90] },
    { x: 62, y: 50, lean: 24, hands: [80, 42], feet: [73, 68] },
    [['box', 60, 70, 30]],
    { labels: ['Load', 'Land soft'] },
  ),
  'Seated Box Jump': pair(
    { x: 24, y: 72, lean: 24, hands: [26, 66], feet: [40, 90] },
    { x: 62, y: 50, lean: 24, hands: [80, 42], feet: [73, 68] },
    [
      ['box', 60, 70, 30],
      ['bench', 8, 32, 77],
    ],
    { labels: ['Seated', 'Land soft'] },
  ),
  'Squat Jump': pair(
    squat([38, 72]),
    { x: 50, y: 42, lean: 0, hands: [51, 18], feet: [50, 79], footAngle: 60 },
    [],
    {
      labels: ['Squat', 'Jump'],
    },
  ),
  'The Leg Blaster': steps(
    [
      squat([74, 54]),
      splitStance({ hipsAt: 70, hands: [51, 70] }),
      { x: 50, y: 42, lean: 0, hands: [62, 40, 38, 40], feet: [60, 76, 40, 76], footAngle: 50 },
      { x: 50, y: 42, lean: 0, hands: [51, 18], feet: [50, 79], footAngle: 60 },
    ],
    [],
    { labels: ['Squats', 'Lunges', 'Jump lunges', 'Squat jumps'] },
  ),
  'Pogo Hops': pair(
    { x: 49, y: 54, lean: 0, hands: [54, 54], feet: FEET },
    { x: 50, y: 45, lean: 0, hands: [54, 45], feet: [50, 83], footAngle: 60 },
    [],
    { labels: ['Bounce', 'Off your ankles'] },
  ),
};
