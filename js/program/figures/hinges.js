import {
  down,
  FEET,
  fromFront,
  fromSide,
  hinge,
  hold,
  ON_BACK,
  onBack,
  pair,
  stand,
} from './poses.js';
/** Drawings of hinges. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const HINGES = {
  'Hex Bar Deadlift': pair(fromSide(39, 73, 38, [53, 78], FEET), stand([51, 52]), ['barbell']),
  'Conventional Deadlift': pair(fromSide(36, 67, 58, [57, 79], FEET), stand([54, 52]), ['barbell']),
  'Floor Hinge Lift': pair(fromSide(37, 59, 86, [58, 80], FEET), stand([54, 52]), ['barbell'], {
    labels: ['Hips high', 'Finish'],
  }),
  'Kettlebell and Dumbbell RDL': down(stand([54, 52]), hinge([58, 74]), ['dumbbells']),
  'Barbell RDL': down(stand([54, 52]), hinge([58, 74]), ['barbell']),
  'Deficit RDL': down(
    fromSide(50, 44, 0, [54, 44], [51, 82, 49, 82]),
    fromSide(37, 49, 82, [58, 72], [51, 82, 49, 82]),
    ['barbell', ['box', 38, 84, 24]],
  ),
  'Good Morning': down(stand(ON_BACK), hinge([57, 50]), ['barbell']),
  'Standing Hip Hinge Hold': hold(fromSide(37, 56, 80, [84, 46], FEET)),
  'Back Extension': pair(
    fromSide(46, 84, 90, [62, 84], [10, 87], { footAngle: 150 }),
    fromSide(46, 84, 64, [60, 70], [10, 87], { footAngle: 150 }),
  ),
  'Bench Reverse Hyper': pair(
    fromSide(46, 56, 90, [74, 66], [38, 90], { footAngle: 40, knee: 1 }),
    fromSide(46, 56, 90, [74, 66], [9, 55], { footAngle: 180 }),
    [['bench', 44, 80, 62]],
  ),
  'Glute Bridge': pair(onBack([52, 89], [74, 90]), fromSide(54, 73, -118, [46, 89], [74, 90])),
  'Hip Airplane': pair(
    fromFront(50, 54, 78, [70, 40, 88, 40], [50, 90, 20, 44]),
    fromFront(50, 54, 78, [74, 72, 74, 26], [50, 90, 18, 34]),
    [],
    { labels: ['Hips closed', 'Hips open'] },
  ),
  'Pyramid Hinge': down(
    fromSide(48, 55, 0, [50, 55], [62, 90, 34, 90]),
    fromSide(46, 56, 100, [68, 82], [62, 90, 34, 90]),
  ),
};
