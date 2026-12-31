import {
  AT_SHOULDERS,
  BENCH,
  down,
  FEET,
  FEET_APART,
  fromFront,
  fromSide,
  INCLINE_BENCH,
  onBench,
  onIncline,
  OVERHEAD,
  pair,
  plankHigh,
  plankLow,
  pushUp,
  SEAT,
  seated,
  seenFromAbove,
  squat,
  stand,
  standFacing,
  steps,
} from './poses.js';
/** Drawings of presses. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const PRESSES = {
  'Bench Press': down(onBench([35, 41]), onBench([38, 58]), ['barbell', ...BENCH]),
  'Close-Grip Bench Press': down(onBench([35, 41]), onBench([42, 58]), ['barbell', ...BENCH]),
  'Dumbbell Bench Press': down(onBench([35, 41]), onBench([38, 59]), ['dumbbells', ...BENCH]),
  'JM Press': down(onBench([35, 41]), onBench([28, 54], { elbow: -1 }), ['barbell', ...BENCH]),
  'Incline Bench Press': down(onIncline([38, 30]), onIncline([43, 49]), [
    'barbell',
    ...INCLINE_BENCH,
  ]),
  'Incline Dumbbell Press': down(onIncline([38, 30]), onIncline([43, 49]), [
    'dumbbells',
    ...INCLINE_BENCH,
  ]),
  'Dumbbell Fly': pair(
    fromFront(50, 52, 0, [44, 36, 56, 36], FEET_APART),
    fromFront(50, 52, 0, [20, 32, 80, 32], FEET_APART),
    ['dumbbells', ['benchFromAbove', 34, 12, 32, 46]],
    seenFromAbove(['Over your chest', 'Open wide']),
  ),
  'Overhead Press': pair(stand(AT_SHOULDERS), stand(OVERHEAD), ['barbell']),
  'Push Press': steps(
    [stand(AT_SHOULDERS), fromSide(46, 57, 0, [52, 37], FEET), stand(OVERHEAD)],
    ['barbell'],
    {
      labels: ['Start', 'Dip', 'Drive up'],
    },
  ),
  'Press and Push Press': pair(stand(AT_SHOULDERS), stand(OVERHEAD), ['kettlebells']),
  'Arnold Press': pair(seated([54, 46]), seated([48, 21]), ['dumbbells', ...SEAT], {
    labels: ['Palms to you', 'Turn and press'],
  }),
  'Seated Dumbbell Shoulder Press': pair(seated([51, 42]), seated([48, 21]), [
    'dumbbells',
    ...SEAT,
    ['pad', 38, 46, 38, 70],
  ]),
  'Dumbbell Lateral Raise': pair(standFacing([40, 52, 60, 52]), standFacing([19, 32, 81, 32]), [
    'dumbbells',
  ]),
  'Upright Row': pair(standFacing([44, 52, 56, 52]), standFacing([43, 36, 57, 36]), [
    'barFromFront',
  ]),
  Shrug: pair(
    standFacing([40, 52, 60, 52]),
    fromFront(50, 52, 0, [39, 47, 61, 47], FEET_APART, { shrug: 5 }),
    ['dumbbells'],
  ),
  'Push-Up': pushUp,
  'Weighted Push-Up': pushUp,
  'Hand-Release Push-Up': pair(
    fromSide(47, 86, 90, [68, 82], [10, 87], { footAngle: 80 }),
    plankHigh(),
    [],
    {
      labels: ['Lift your hands', 'Push up'],
    },
  ),
  'Clapping Push-Up': pair(
    plankLow(),
    fromSide(48, 68, 68, [80, 74], [14, 84], { footAngle: 80 }),
    [],
    {
      labels: ['Start', 'Push off and clap'],
    },
  ),
  'Push-Up on Handles': pushUp,
  'Deficit Push-Up': pushUp,
  'Incline Push-Up': down(
    fromSide(40, 65, 55, [70, 70], [14, 88], { footAngle: 60 }),
    fromSide(44, 71, 62, [70, 70], [14, 88], { footAngle: 60 }),
    [['box', 60, 72, 26]],
  ),
  Dip: down(
    fromFront(50, 38, 0, [36, 36, 64, 36], [47, 75.8, 53, 75.8], { footAngle: 90 }),
    fromFront(50, 53, 0, [36, 36, 64, 36], [47, 87, 53, 87], { footAngle: 90 }),
    [
      ['line', 36, 37, 36, 91],
      ['line', 64, 37, 64, 91],
    ],
  ),
  'Weighted Dip': down(
    fromFront(50, 38, 0, [36, 36, 64, 36], [47, 75.8, 53, 75.8], { footAngle: 90 }),
    fromFront(50, 53, 0, [36, 36, 64, 36], [47, 87, 53, 87], { footAngle: 90 }),
    [['line', 36, 37, 36, 91], ['line', 64, 37, 64, 91], 'weightBelt'],
  ),
  'Bench Dip': down(
    fromSide(47, 65, -4, [40, 65], [80, 88], { footAngle: -50 }),
    fromSide(48, 80, -4, [40, 65], [80, 88], { footAngle: -50 }),
    [['bench', 18, 42, 68]],
  ),
  'Scotty Bob': pair(plankLow([70, 86]), plankHigh([56, 72, 70, 86]), ['dumbbells'], {
    labels: ['Push-up', 'Row each side'],
  }),
  'Man Makers': steps(
    [plankLow([70, 86]), plankHigh([56, 72, 70, 86]), stand(OVERHEAD)],
    ['dumbbells'],
    {
      labels: ['Push-up', 'Row', 'Press'],
    },
  ),
  Burpee: steps(
    [squat([60, 88]), plankLow(), fromSide(50, 42, 0, [51, 18], [50, 79], { footAngle: 60 })],
    [],
    {
      labels: ['Hands down', 'Chest down', 'Jump'],
    },
  ),
};
