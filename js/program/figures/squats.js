import {
  AT_HIPS,
  AT_SHOULDERS,
  down,
  FEET,
  fromFront,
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
  'Front Squat': down(
    stand(AT_SHOULDERS),
    { x: 37, y: 75, lean: 20, hands: [51, 57], feet: FEET },
    ['barbell'],
  ),
  'Pause Front Squat': pair(
    stand(AT_SHOULDERS),
    { x: 37, y: 75, lean: 20, hands: [51, 57], feet: FEET },
    ['barbell'],
    {
      labels: ['Top', 'Pause here'],
    },
  ),
  'Explosive Half Squat': pair(
    { x: 41, y: 62, lean: 22, hands: [46, 42], feet: FEET },
    { x: 50, y: 48, lean: 0, hands: [45, 28], feet: [51, 86, 49, 86], footAngle: 40 },
    ['barbell'],
    { labels: ['Half way down', 'Drive up fast'] },
  ),
  'Box Squat': down(stand(ON_BACK), squat([44, 57]), ['barbell', ['box', 18, 78, 24]]),
  'Front Squat and Goblet Squat': down(
    stand([58, 34]),
    { x: 37, y: 75, lean: 16, hands: [53, 58], feet: FEET },
    ['uprightDumbbellLow'],
  ),
  'Double-Dumbbell Squat': down(
    stand([54, 31]),
    { x: 37, y: 75, lean: 18, hands: [50, 56], feet: FEET },
    ['dumbbells'],
  ),
  'Air Squat': down(stand([54, 52]), squat([74, 54])),
  'Overhead Squat': down(stand(OVERHEAD), { x: 36, y: 74, lean: 20, hands: [47, 27], feet: FEET }, [
    'barbell',
  ]),
  'Leg Press': down(
    { x: 46, y: 74, lean: -55, hands: [48, 82], feet: [73, 47], footAngle: -45 },
    { x: 46, y: 74, lean: -55, hands: [48, 82], feet: [64, 57], footAngle: -45 },
    [['pad', 19, 66, 43, 83], ['line', 32, 78, 32, 91], 'sled'],
  ),
  'Hack Squat': down(
    { x: 47, y: 53, lean: -22, hands: [44, 38], feet: [62, 87], footAngle: -10 },
    { x: 38, y: 73, lean: -22, hands: [36, 58], feet: [62, 87], footAngle: -10 },
    [
      ['line', 24, 20, 53, 91],
      ['pad', 57, 91, 66, 86],
    ],
  ),
  'Split Squat': down(
    splitStance({ hipsAt: 55, hands: [51, 55] }),
    splitStance({ hipsAt: 70, hands: [51, 70] }),
    ['dumbbells'],
  ),
  'Rear-Foot-Elevated Split Squat': down(
    { x: 52, y: 56, lean: 4, hands: [54, 56], feet: [62, 90, 22, 70], footAngle: [0, 170] },
    { x: 46, y: 72, lean: 8, hands: [50, 72], feet: [62, 90, 22, 70], footAngle: [0, 170] },
    ['dumbbells', ['bench', 8, 28, 74]],
  ),
  'Walking Lunge': lunge(AT_HIPS, [51, 70]),
  'In-Place Lunge': lunge(AT_HIPS, [51, 70]),
  'Reverse Lunge': lunge(AT_HIPS, [51, 70]),
  'Rear Lunge': lunge(AT_HIPS, [51, 70]),
  'Barbell Walking Lunge': lunge(ON_BACK, [45, 50], ['barbell']),
  'Overhead Lunge Hold': hold(splitStance({ hipsAt: 62, hands: [51, 14] })),
  'Jumping Lunge': pair(
    splitStance({ hipsAt: 70, hands: [58, 68, 42, 68] }),
    { x: 50, y: 42, lean: 0, hands: [62, 40, 38, 40], feet: [60, 76, 40, 76], footAngle: 50 },
    [],
    { labels: ['Lunge', 'Jump and switch'] },
  ),
  'Lateral Squat': down(
    fromFront({ x: 50, y: 57, lean: 0, hands: [47, 42, 53, 42], feet: [28, 90, 72, 90] }),
    fromFront({ x: 36, y: 73, lean: 0, hands: [38, 58, 46, 58], feet: [28, 90, 74, 90] }),
  ),
  'Step-Up': pair(
    { x: 44, y: 53, lean: 6, hands: [48, 55], feet: [60, 70, 42, 90] },
    { x: 62, y: 32, lean: 0, hands: [64, 34], feet: [62, 70, 60, 70] },
    ['dumbbells', ['box', 52, 72, 26]],
  ),
  'Leg Extension': pair(
    { x: 40, y: 66, lean: -10, hands: [42, 72], feet: [60, 84] },
    { x: 40, y: 66, lean: -10, hands: [42, 72], feet: [77, 64], footAngle: -60 },
    [
      ['pad', 24, 40, 32, 70],
      ['bench', 30, 56, 72],
    ],
  ),
  'Hamstring Curl': pair(
    { x: 46, y: 64, lean: 90, hands: [66, 78], feet: [8, 64], footAngle: 90 },
    { x: 46, y: 64, lean: 90, hands: [66, 78], feet: [28, 44], footAngle: 180 },
    [['bench', 30, 82, 71]],
  ),
  'Nordic Hamstring Curl': down(
    kneel([54, 50]),
    { x: 57.6, y: 79, lean: 55, hands: [86, 88], feet: [23, 90], footAngle: 180 },
    [],
  ),
};
