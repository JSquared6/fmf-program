import { down, FEET, fromFront, hinge, hold, ON_BACK, onBack, pair, stand } from './poses.js';
/** Drawings of hinges. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const HINGES = {
  'Hex Bar Deadlift': pair(
    { x: 39, y: 73, lean: 38, hands: [53, 78], feet: FEET },
    stand([51, 52]),
    ['barbell'],
  ),
  'Conventional Deadlift': pair(
    { x: 36, y: 67, lean: 58, hands: [57, 79], feet: FEET },
    stand([54, 52]),
    ['barbell'],
  ),
  'Floor Hinge Lift': pair(
    { x: 37, y: 59, lean: 86, hands: [58, 80], feet: FEET },
    stand([54, 52]),
    ['barbell'],
    {
      labels: ['Hips high', 'Finish'],
    },
  ),
  'Kettlebell and Dumbbell RDL': down(stand([54, 52]), hinge([58, 74]), ['dumbbells']),
  'Barbell RDL': down(stand([54, 52]), hinge([58, 74]), ['barbell']),
  'Deficit RDL': down(
    { x: 50, y: 44, lean: 0, hands: [54, 44], feet: [51, 82, 49, 82] },
    { x: 37, y: 49, lean: 82, hands: [58, 72], feet: [51, 82, 49, 82] },
    ['barbell', ['box', 38, 84, 24]],
  ),
  'Good Morning': down(stand(ON_BACK), hinge([57, 50]), ['barbell']),
  'Standing Hip Hinge Hold': hold({ x: 37, y: 56, lean: 80, hands: [84, 46], feet: FEET }),
  'Back Extension': pair(
    { x: 46, y: 84, lean: 90, hands: [62, 84], feet: [10, 87], footAngle: 150 },
    { x: 46, y: 84, lean: 64, hands: [60, 70], feet: [10, 87], footAngle: 150 },
  ),
  'Bench Reverse Hyper': pair(
    { x: 46, y: 56, lean: 90, hands: [74, 66], feet: [38, 90], footAngle: 40, knee: 1 },
    { x: 46, y: 56, lean: 90, hands: [74, 66], feet: [9, 55], footAngle: 180 },
    [['bench', 44, 80, 62]],
  ),
  'Glute Bridge': pair(onBack([52, 89], [74, 90]), {
    x: 54,
    y: 73,
    lean: -118,
    hands: [46, 89],
    feet: [74, 90],
  }),
  'Hip Airplane': pair(
    fromFront({ x: 50, y: 54, lean: 78, hands: [70, 40, 88, 40], feet: [50, 90, 20, 44] }),
    fromFront({ x: 50, y: 54, lean: 78, hands: [74, 72, 74, 26], feet: [50, 90, 18, 34] }),
    [],
    { labels: ['Hips closed', 'Hips open'] },
  ),
  'Pyramid Hinge': down(
    { x: 48, y: 55, lean: 0, hands: [50, 55], feet: [62, 90, 34, 90] },
    { x: 46, y: 56, lean: 100, hands: [68, 82], feet: [62, 90, 34, 90] },
  ),
};
