import {
  FEET,
  FEET_WIDE,
  fromFront,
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
  'Deep Squat Hold': hold({ x: 37, y: 79, lean: 18, hands: [54, 64], feet: FEET }),
  'Squat to Stand': pair(
    { x: 38, y: 56, lean: 118, hands: [54, 86], feet: FEET },
    { x: 36, y: 78, lean: 24, hands: [54, 82], feet: FEET },
  ),
  'Squat with Reach': pair(
    { x: 37, y: 79, lean: 18, hands: [56, 78], feet: FEET },
    { x: 37, y: 79, lean: 18, hands: [48, 33, 56, 78], feet: FEET },
    [],
    {
      labels: ['Squat', 'Reach up'],
    },
  ),
  'Squat Knee Drop': pair(
    fromFront({ x: 50, y: 77, lean: 0, hands: [46, 62, 54, 62], feet: [34, 90, 66, 90] }),
    fromFront({
      x: 50,
      y: 77,
      lean: 0,
      hands: [46, 62, 54, 62],
      feet: [34, 90, 66, 90],
      kneeDrops: true,
    }),
    [],
    { labels: ['Deep squat', 'One knee in'] },
  ),
  'Toe and Ankle Rock': pair(
    { x: 37, y: 79, lean: 18, hands: [54, 64], feet: FEET },
    { x: 41, y: 74, lean: 18, hands: [58, 58], feet: [51, 84], footAngle: 55 },
    [],
    { labels: ['Flat feet', 'Onto your toes'] },
  ),
  'Ankle Rock': pair(
    { x: 44, y: 71, lean: 4, hands: [52, 70], feet: [62, 90, 25, 90], footAngle: [0, 180] },
    { x: 53, y: 71, lean: 8, hands: [60, 70], feet: [62, 90, 34, 90], footAngle: [0, 180] },
    [],
    { labels: ['Start', 'Knee past toes'] },
  ),
  'PVC Shoulder Series': steps(
    [
      stand(OVERHEAD),
      standFacing([62, 14, 68, 18]),
      { x: 36, y: 74, lean: 20, hands: [47, 27], feet: FEET },
    ],
    ['stick'],
    { labels: ['Press', 'Halo', 'Squat'] },
  ),
  'Shoulder Pass-Through': steps(
    [
      { x: 50, y: 52, lean: 0, hands: [70, 40], feet: FEET },
      stand(OVERHEAD),
      { x: 50, y: 52, lean: 0, hands: [29, 40], feet: FEET, elbow: 1 },
    ],
    ['stick'],
    { labels: ['Front', 'Overhead', 'Behind'] },
  ),
  'Wall Roll-Down': pair(
    { x: 50, y: 52, lean: 0, hands: [52, 52], feet: [53, 90] },
    { x: 48, y: 53, lean: 104, hands: [70, 80], feet: [53, 90] },
    [['line', 43, -4, 43, 91]],
  ),
  'Bench T-Spine Extension': hold(
    { x: 30, y: 73, lean: 82, hands: [66, 48], feet: [13, 90], footAngle: 180, elbow: 1 },
    [['bench', 54, 84, 66]],
  ),
  'Wall Arm Circle': pair(
    { x: 50, y: 52, lean: 0, hands: [71, 40], feet: FEET },
    { x: 50, y: 52, lean: 0, hands: [44, 5], feet: FEET },
    [['line', 78, -10, 78, 91]],
  ),
  'Banded Wall Slide': pair(
    { x: 50, y: 52, lean: 0, hands: [64, 18], feet: FEET },
    { x: 50, y: 52, lean: 0, hands: [62, 6], feet: FEET },
    [['line', 67, -10, 67, 91]],
  ),
  'Wall Down Dog': hold({ x: 36, y: 56, lean: 82, hands: [82, 50], feet: [40, 90] }, [
    ['line', 85, -10, 85, 91],
  ]),
  'Standing Windmill': pair(
    fromFront({ x: 50, y: 53, lean: 0, hands: [28, 26, 72, 26], feet: FEET_WIDE }),
    fromFront({ x: 50, y: 55, lean: 62, hands: [68, 82, 72, 22], feet: FEET_WIDE }),
  ),
  'Gate Reach': pair(
    fromFront({ x: 50, y: 71, lean: 0, hands: [36, 60, 64, 60], feet: [44, 90, 82, 90] }),
    fromFront({ x: 50, y: 71, lean: 34, hands: [58, 24, 78, 70], feet: [44, 90, 82, 90] }),
  ),
  'Calf Stretch': hold({ x: 42, y: 57, lean: 22, hands: [72, 32], feet: [58, 90, 20, 88] }, [
    ['line', 75, -10, 75, 91],
  ]),
  'Shoulder Circle': pair(stand([54, 52]), stand([51, 4]), [], {
    labels: ['Start', 'Big slow circle'],
  }),
  'Floor Chest Opener': hold({
    x: 46,
    y: 85,
    lean: 90,
    hands: [92, 88, 58, 88],
    feet: [9, 88, 24, 74],
    footAngle: 180,
  }),
  Scorpion: pair(
    lyingFromAbove([46, 90, 54, 90]),
    lyingFromAbove([46, 90, 30, 78], { knees: [46, 71, 46, 68] }),
    [],
    seenFromAbove(['Face down', 'Foot across']),
  ),
  'Prone Arm Cross': hold(
    fromFront({
      x: 50,
      y: 52,
      lean: 0,
      hands: [72, 24, 28, 28],
      feet: [46, 90, 54, 90],
      elbowsIn: true,
    }),
    [],
    {
      isFromAbove: true,
    },
  ),
  'Cow-Face Arms': hold(
    fromFront({ x: 50, y: 52, lean: 0, hands: [47, 36, 52, 33], feet: [46, 90, 54, 90] }),
  ),
  Mermaid: hold(
    fromFront({
      x: 50,
      y: 80,
      lean: 22,
      hands: [66, 28, 76, 86],
      feet: [34, 89, 20, 89],
      knees: [32, 82, 38, 88],
    }),
  ),
  'Stacked Shins': hold(
    fromFront({
      x: 50,
      y: 80,
      lean: 0,
      hands: [36, 78, 64, 78],
      feet: [64, 88, 36, 86],
      knees: [30, 85, 70, 85],
    }),
  ),
  'Eagle Arms': hold(standFacing([54, 18, 46, 18], { elbowsIn: true })),
  'Wide-Leg Fold with Clasp': hold({
    x: 46,
    y: 55,
    lean: 120,
    hands: [58, 44],
    feet: [52, 90, 40, 90],
    elbow: 1,
  }),
};
