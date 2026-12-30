import {
  AT_HIPS,
  AT_SHOULDERS,
  down,
  FEET,
  fromFront,
  fromSide,
  hold,
  kneel,
  lunge,
  ON_BACK,
  OVERHEAD,
  pair,
  splitStance,
  squat,
  stand,
} from './poses.js';
/** Drawings of squats. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const SQUATS = {
  'Back Squat': down(stand(ON_BACK), squat([44, 57]), ['barbell']),
  'Front Squat': down(stand(AT_SHOULDERS), fromSide(37, 75, 20, [51, 57], FEET), ['barbell']),
  'Pause Front Squat': pair(
    stand(AT_SHOULDERS),
    fromSide(37, 75, 20, [51, 57], FEET),
    ['barbell'],
    {
      labels: ['Top', 'Pause here'],
    },
  ),
  'Explosive Half Squat': pair(
    fromSide(41, 62, 22, [46, 42], FEET),
    fromSide(50, 48, 0, [45, 28], [51, 86, 49, 86], { footAngle: 40 }),
    ['barbell'],
    { labels: ['Half way down', 'Drive up fast'] },
  ),
  'Box Squat': down(stand(ON_BACK), squat([44, 57]), ['barbell', ['box', 18, 78, 24]]),
  'Front Squat and Goblet Squat': down(stand([58, 34]), fromSide(37, 75, 16, [53, 58], FEET), [
    'uprightDumbbellLow',
  ]),
  'Double-Dumbbell Squat': down(stand([54, 31]), fromSide(37, 75, 18, [50, 56], FEET), [
    'dumbbells',
  ]),
  'Air Squat': down(stand([54, 52]), squat([74, 54])),
  'Overhead Squat': down(stand(OVERHEAD), fromSide(36, 74, 20, [47, 27], FEET), ['barbell']),
  'Leg Press': down(
    fromSide(46, 74, -55, [48, 82], [73, 47], { footAngle: -45 }),
    fromSide(46, 74, -55, [48, 82], [64, 57], { footAngle: -45 }),
    [['pad', 19, 66, 43, 83], ['line', 32, 78, 32, 91], 'sled'],
  ),
  'Hack Squat': down(
    fromSide(47, 53, -22, [44, 38], [62, 87], { footAngle: -10 }),
    fromSide(38, 73, -22, [36, 58], [62, 87], { footAngle: -10 }),
    [
      ['line', 24, 20, 53, 91],
      ['pad', 57, 91, 66, 86],
    ],
  ),
  'Split Squat': down(splitStance(55, [51, 55]), splitStance(70, [51, 70]), ['dumbbells']),
  'Rear-Foot-Elevated Split Squat': down(
    fromSide(52, 56, 4, [54, 56], [62, 90, 22, 70], { footAngle: [0, 170] }),
    fromSide(46, 72, 8, [50, 72], [62, 90, 22, 70], { footAngle: [0, 170] }),
    ['dumbbells', ['bench', 8, 28, 74]],
  ),
  'Walking Lunge': lunge(AT_HIPS, [51, 70]),
  'In-Place Lunge': lunge(AT_HIPS, [51, 70]),
  'Reverse Lunge': lunge(AT_HIPS, [51, 70]),
  'Rear Lunge': lunge(AT_HIPS, [51, 70]),
  'Barbell Walking Lunge': lunge(ON_BACK, [45, 50], ['barbell']),
  'Overhead Lunge Hold': hold(splitStance(62, [51, 14])),
  'Jumping Lunge': pair(
    splitStance(70, [58, 68, 42, 68]),
    fromSide(50, 42, 0, [62, 40, 38, 40], [60, 76, 40, 76], { footAngle: 50 }),
    [],
    { labels: ['Lunge', 'Jump and switch'] },
  ),
  'Lateral Squat': down(
    fromFront(50, 57, 0, [47, 42, 53, 42], [28, 90, 72, 90]),
    fromFront(36, 73, 0, [38, 58, 46, 58], [28, 90, 74, 90]),
  ),
  'Step-Up': pair(
    fromSide(44, 53, 6, [48, 55], [60, 70, 42, 90]),
    fromSide(62, 32, 0, [64, 34], [62, 70, 60, 70]),
    ['dumbbells', ['box', 52, 72, 26]],
  ),
  'Leg Extension': pair(
    fromSide(40, 66, -10, [42, 72], [60, 84]),
    fromSide(40, 66, -10, [42, 72], [77, 64], { footAngle: -60 }),
    [
      ['pad', 24, 40, 32, 70],
      ['bench', 30, 56, 72],
    ],
  ),
  'Hamstring Curl': pair(
    fromSide(46, 64, 90, [66, 78], [8, 64], { footAngle: 90 }),
    fromSide(46, 64, 90, [66, 78], [28, 44], { footAngle: 180 }),
    [['bench', 30, 82, 71]],
  ),
  'Nordic Hamstring Curl': down(
    kneel([54, 50]),
    fromSide(57.6, 79, 55, [86, 88], [23, 90], { footAngle: 180 }),
    [],
  ),
};
