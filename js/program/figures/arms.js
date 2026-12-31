import {
  BENCH,
  down,
  INCLINE_BENCH,
  onBench,
  onIncline,
  pair,
  SEAT,
  seated,
  stand,
  standFacing,
} from './poses.js';
/** Drawings of arms. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const ARMS = {
  'Barbell or EZ-Bar Curl': pair(stand([54, 52]), stand([59, 32]), ['ezBar']),
  'Hammer Curl': pair(stand([53, 52]), stand([59, 32]), ['uprightDumbbell']),
  'Smith Machine Curl': pair(stand([54, 52]), stand([57, 34]), [
    'barbell',
    ['line', 57, -10, 57, 91],
  ]),
  'Cable Curl': pair(
    { x: 42, y: 52, lean: 0, hands: [50, 51], feet: [44, 90] },
    { x: 42, y: 52, lean: 0, hands: [52, 32], feet: [44, 90] },
    [
      ['post', 86],
      ['cable', 86, 86],
    ],
  ),
  'Behind-the-Head Cable Curl': pair(
    { x: 54, y: 52, lean: 0, hands: [35, 14], feet: [56, 90], elbow: 1 },
    { x: 54, y: 52, lean: 0, hands: [49, 17], feet: [56, 90], elbow: 1 },
    [
      ['post', 14],
      ['cable', 14, -6],
    ],
  ),
  'Seated Dumbbell Curl': pair(seated([48, 68]), seated([55, 48]), ['dumbbells', ...SEAT]),
  'Incline Dumbbell Curl': pair(onIncline([34, 77]), onIncline([46, 60]), [
    'dumbbells',
    ...INCLINE_BENCH,
  ]),
  'Preacher Curl': pair(
    { x: 36, y: 66, lean: 14, hands: [60, 58], feet: [50, 90] },
    { x: 36, y: 66, lean: 14, hands: [52, 38], feet: [50, 90] },
    ['ezBar', ['pad', 47, 48, 62, 64], ['line', 55, 58, 55, 91], ['bench', 24, 44, 71]],
  ),
  'EZ-Bar Skull Crusher': down(onBench([35, 41]), onBench([22, 54]), ['ezBar', ...BENCH]),
  'Kettlebell Skull Crusher': down(onBench([35, 41]), onBench([22, 54]), ['kettlebell', ...BENCH]),
  'Overhead Cable Extension': pair(
    { x: 44, y: 54, lean: 18, hands: [38, 22], feet: [54, 90, 34, 88], elbow: -1 },
    { x: 44, y: 54, lean: 18, hands: [68, 14], feet: [54, 90, 34, 88] },
    [
      ['post', 12],
      ['cable', 12, 10],
    ],
  ),
  'Rope Pushdown': pair(
    { x: 44, y: 53, lean: 6, hands: [57, 36], feet: [46, 90] },
    { x: 44, y: 53, lean: 6, hands: [51, 53], feet: [46, 90] },
    [
      ['post', 78],
      ['cable', 66, -10],
      ['line', 66, -10, 78, -10],
    ],
  ),
  'Bar Pushdown': pair(
    { x: 44, y: 53, lean: 6, hands: [57, 36], feet: [46, 90] },
    { x: 44, y: 53, lean: 6, hands: [51, 53], feet: [46, 90] },
    [
      ['post', 78],
      ['cable', 66, -10],
      ['line', 66, -10, 78, -10],
    ],
  ),
  'Single-Arm Cable Extension': pair(
    { x: 44, y: 53, lean: 6, hands: [57, 36, 46, 53], feet: [46, 90] },
    { x: 44, y: 53, lean: 6, hands: [51, 53, 46, 53], feet: [46, 90] },
    [
      ['post', 78],
      ['cable', 66, -10],
      ['line', 66, -10, 78, -10],
    ],
  ),
  'Cross-Cable Extension': pair(
    standFacing([56, 26, 44, 26]),
    standFacing([30, 48, 70, 48]),
    ['crossedCables', ['line', 6, -10, 6, 91], ['line', 94, -10, 94, 91]],
    { labels: ['Hands cross', 'Down and out'] },
  ),
};
