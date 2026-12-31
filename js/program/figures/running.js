import { carry, fromSide, pair, runner, sprint } from './poses.js';
/** Drawings of running. poses.js says what the numbers mean. @type {Record<string, import('./poses.js').Drawing>} */
export const RUNNING = {
  'Farmer Carry': carry([51, 52, 49, 52], ['kettlebells']),
  'Suitcase Carry': carry([51, 52, 56, 46], ['kettlebell']),
  'Overhead Carry': carry([51, 4, 49, 4], ['kettlebells']),
  'Crosswalk Carry': carry([51, 4, 49, 52], ['kettlebells']),
  'Towel Kettlebell Carry': carry([51, 50, 49, 50], ['kettlebells']),
  'Acceleration Sprints': sprint,
  Strides: pair(
    runner({ lean: 6 }),
    runner({ lean: 6, hands: [38, 44, 70, 36], feet: [28, 78, 66, 74], footAngle: [60, 10] }),
    [],
    { labels: ['Smooth', 'And tall'] },
  ),
  'Standing Start Sprint': pair(
    fromSide(42, 58, 34, [66, 58, 42, 58], [58, 90, 28, 88], { footAngle: [0, 40] }),
    runner({ lean: 24 }),
    [],
    { labels: ['Ready', 'Go'] },
  ),
  'Prone Start Sprint': pair(
    fromSide(46, 87, 90, [68, 88], [9, 88], { footAngle: 170 }),
    runner({ lean: 28 }),
    [],
    { labels: ['Face down', 'Up and go'] },
  ),
  '300m Shuttle': pair(
    runner({ lean: 14 }),
    fromSide(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { footAngle: [0, 40] }),
    [['cone', 76]],
    { labels: ['Run', 'Touch and turn'] },
  ),
  'Suicide Sprint': pair(
    runner({ lean: 14 }),
    fromSide(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { footAngle: [0, 40] }),
    [['cone', 76]],
    { labels: ['Run', 'Touch and turn'] },
  ),
  '20-Yard Shuttle': pair(
    runner({ lean: 14 }),
    fromSide(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { footAngle: [0, 40] }),
    [['cone', 76]],
    { labels: ['Run', 'Touch and turn'] },
  ),
  '40-Foot Shuttle': pair(
    runner({ lean: 14 }),
    fromSide(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { footAngle: [0, 40] }),
    [['cone', 76]],
    { labels: ['Run', 'Touch and turn'] },
  ),
  'A-Skips': pair(
    fromSide(50, 50, 0, [62, 34, 42, 50], [52, 86, 60, 64], { footAngle: [40, 0] }),
    fromSide(50, 50, 0, [42, 50, 62, 34], [60, 64, 52, 86], { footAngle: [0, 40] }),
    [],
    { labels: ['Knee up', 'Switch'] },
  ),
  'High Knees': pair(
    fromSide(50, 50, 0, [62, 34, 42, 50], [52, 86, 60, 64], { footAngle: [40, 0] }),
    fromSide(50, 50, 0, [42, 50, 62, 34], [60, 64, 52, 86], { footAngle: [0, 40] }),
    [],
    { labels: ['Knee up', 'Switch'] },
  ),
  'Butt Kicks': pair(
    fromSide(50, 50, 4, [62, 36, 42, 50], [51, 87, 34, 62], { footAngle: [30, 200] }),
    fromSide(50, 50, 4, [42, 50, 62, 36], [34, 62, 51, 87], { footAngle: [200, 30] }),
    [],
    { labels: ['Heel up', 'Switch'] },
  ),
  'Leg Swings': pair(
    fromSide(50, 52, 0, [70, 36, 46, 50], [78, 76, 50, 90], { footAngle: [-30, 0] }),
    fromSide(50, 52, 4, [70, 36, 46, 50], [24, 78, 50, 90], { footAngle: [50, 0] }),
    [['line', 71, 36, 71, 91]],
    { labels: ['Forward', 'Back'] },
  ),
  'Foot March': pair(
    fromSide(50, 52, 0, [54, 52], [52, 90, 58, 72]),
    fromSide(50, 52, 0, [54, 52], [58, 72, 52, 90]),
    [],
    { labels: ['March', 'Switch'] },
  ),
};
