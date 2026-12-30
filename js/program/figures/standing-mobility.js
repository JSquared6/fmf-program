import {
  FEET,
  FEET_WIDE,
  fromFront,
  fromSide,
  hold,
  lyingFromAbove,
  OVERHEAD,
  pair,
  seenFromAbove,
  stand,
  standFacing,
  steps,
} from './poses.js';
/** Drawings of standing mobility. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const STANDING_MOBILITY = {
  'Deep Squat Hold': hold(fromSide(37, 79, 18, [54, 64], FEET)),
  'Squat to Stand': pair(
    fromSide(38, 56, 118, [54, 86], FEET),
    fromSide(36, 78, 24, [54, 82], FEET),
  ),
  'Squat with Reach': pair(
    fromSide(37, 79, 18, [56, 78], FEET),
    fromSide(37, 79, 18, [48, 33, 56, 78], FEET),
    [],
    {
      labels: ['Squat', 'Reach up'],
    },
  ),
  'Squat Knee Drop': pair(
    fromFront(50, 77, 0, [46, 62, 54, 62], [34, 90, 66, 90]),
    fromFront(50, 77, 0, [46, 62, 54, 62], [34, 90, 66, 90], { kneeDrops: true }),
    [],
    { labels: ['Deep squat', 'One knee in'] },
  ),
  'Toe and Ankle Rock': pair(
    fromSide(37, 79, 18, [54, 64], FEET),
    fromSide(41, 74, 18, [58, 58], [51, 84], { footAngle: 55 }),
    [],
    { labels: ['Flat feet', 'Onto your toes'] },
  ),
  'Ankle Rock': pair(
    fromSide(44, 71, 4, [52, 70], [62, 90, 25, 90], { footAngle: [0, 180] }),
    fromSide(53, 71, 8, [60, 70], [62, 90, 34, 90], { footAngle: [0, 180] }),
    [],
    { labels: ['Start', 'Knee past toes'] },
  ),
  'PVC Shoulder Series': steps(
    [stand(OVERHEAD), standFacing([62, 14, 68, 18]), fromSide(36, 74, 20, [47, 27], FEET)],
    ['stick'],
    { labels: ['Press', 'Halo', 'Squat'] },
  ),
  'Shoulder Pass-Through': steps(
    [
      fromSide(50, 52, 0, [70, 40], FEET),
      stand(OVERHEAD),
      fromSide(50, 52, 0, [29, 40], FEET, { elbow: 1 }),
    ],
    ['stick'],
    { labels: ['Front', 'Overhead', 'Behind'] },
  ),
  'Wall Roll-Down': pair(
    fromSide(50, 52, 0, [52, 52], [53, 90]),
    fromSide(48, 53, 104, [70, 80], [53, 90]),
    [['line', 43, -4, 43, 91]],
  ),
  'Bench T-Spine Extension': hold(
    fromSide(30, 73, 82, [66, 48], [13, 90], { footAngle: 180, elbow: 1 }),
    [['bench', 54, 84, 66]],
  ),
  'Wall Arm Circle': pair(fromSide(50, 52, 0, [71, 40], FEET), fromSide(50, 52, 0, [44, 5], FEET), [
    ['line', 78, -10, 78, 91],
  ]),
  'Banded Wall Slide': pair(
    fromSide(50, 52, 0, [64, 18], FEET),
    fromSide(50, 52, 0, [62, 6], FEET),
    [['line', 67, -10, 67, 91]],
  ),
  'Wall Down Dog': hold(fromSide(36, 56, 82, [82, 50], [40, 90]), [['line', 85, -10, 85, 91]]),
  'Standing Windmill': pair(
    fromFront(50, 53, 0, [28, 26, 72, 26], FEET_WIDE),
    fromFront(50, 55, 62, [68, 82, 72, 22], FEET_WIDE),
  ),
  'Gate Reach': pair(
    fromFront(50, 71, 0, [36, 60, 64, 60], [44, 90, 82, 90]),
    fromFront(50, 71, 34, [58, 24, 78, 70], [44, 90, 82, 90]),
  ),
  'Calf Stretch': hold(fromSide(42, 57, 22, [72, 32], [58, 90, 20, 88]), [
    ['line', 75, -10, 75, 91],
  ]),
  'Shoulder Circle': pair(stand([54, 52]), stand([51, 4]), [], {
    labels: ['Start', 'Big slow circle'],
  }),
  'Floor Chest Opener': hold(
    fromSide(46, 85, 90, [92, 88, 58, 88], [9, 88, 24, 74], { footAngle: 180 }),
  ),
  Scorpion: pair(
    lyingFromAbove([46, 90, 54, 90]),
    lyingFromAbove([46, 90, 30, 78], { knees: [46, 71, 46, 68] }),
    [],
    seenFromAbove(['Face down', 'Foot across']),
  ),
  'Prone Arm Cross': hold(
    fromFront(50, 52, 0, [72, 24, 28, 28], [46, 90, 54, 90], { elbowsIn: true }),
    [],
    {
      isFromAbove: true,
    },
  ),
  'Cow-Face Arms': hold(fromFront(50, 52, 0, [47, 36, 52, 33], [46, 90, 54, 90])),
  Mermaid: hold(
    fromFront(50, 80, 22, [66, 28, 76, 86], [34, 89, 20, 89], { knees: [32, 82, 38, 88] }),
  ),
  'Stacked Shins': hold(
    fromFront(50, 80, 0, [36, 78, 64, 78], [64, 88, 36, 86], { knees: [30, 85, 70, 85] }),
  ),
  'Eagle Arms': hold(standFacing([54, 18, 46, 18], { elbowsIn: true })),
  'Wide-Leg Fold with Clasp': hold(fromSide(46, 55, 120, [58, 44], [52, 90, 40, 90], { elbow: 1 })),
};
