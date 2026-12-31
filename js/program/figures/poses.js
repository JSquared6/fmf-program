/* What the drawings of exercises are made of.

   A drawing is one to four poses side by side, with gear and labels. A pose lives in a box of 100 by 100: x goes from left to
   right, y from top to bottom, and the floor is at y = 90. Drawn from the side, the person faces right. You give the hips, how far
   the torso leans, and where the hands and feet are; draw-body.js finds the elbows and knees.

   To add a drawing: pick the file its movement belongs in (presses.js, trunk.js, ...), copy the closest entry, and change the
   numbers while you look at the movement's how-to sheet in the app. The name must be the title of its page. */

/**
 * @typedef {object} Pose
 * @property {number} x the hips
 * @property {number} y
 * @property {number} lean the torso, in degrees: 0 upright, 90 lying face down, -90 on the back
 * @property {number[]} hands [x, y], or [x, y, x, y] when the two hands are apart. The near hand comes first
 * @property {number[]} feet the same
 * @property {number|number[]} [footAngle] where the toes point: 0 to the right, 90 down. A list gives each foot its own
 * @property {number|number[]} [elbow] -1 (as usual) or 1: the side it bends to
 * @property {number|number[]} [knee] 1 (as usual) or -1
 * @property {number[]} [knees] where the knees are, [x, y, x, y], when draw-body.js can't work it out
 * @property {number[]} [elbowBehindHead] the near hand is behind the head, with its elbow here
 * @property {number} [arch] rounds the back up (above 0) or down
 * @property {number} [shrug] lifts the shoulders
 * @property {boolean} [isFront] drawn from the front
 * @property {boolean} [elbowsIn] from the front, both elbows point in
 * @property {boolean} [kneesIn] the same for the knees
 * @property {boolean} [kneeDrops] one knee points in
 * @property {boolean} [kneels] from the front, on the knees
 */
/**
 * @typedef {object} Drawing
 * @property {Pose[]} poses
 * @property {Gear[]} gear
 * @property {string[]} labels one under each pose
 * @property {boolean} [isFromAbove] lying down, seen from above: no floor line
 */
/** Gear is a name ("barbell": drawn at the hands) or a list with a place (["box", x, y, width]). See draw-gear.js.
 * @typedef {string|[string, ...number[]]} Gear */

/* ---------- One pose ---------- */

/** @param {number} x @param {number} y @param {number} lean @param {number[]} hands @param {number[]} feet @returns {Pose} */
export const fromSide = (x, y, lean, hands, feet, more) => ({ x, y, lean, hands, feet, ...more });

/** The same from the front: the person faces you. The first hand and foot are the ones on the left of the drawing. */
export const fromFront = (x, y, lean, hands, feet, more) => ({
  ...fromSide(x, y, lean, hands, feet, more),
  isFront: true,
});

export const FEET = [51, 90, 49, 90];
export const FEET_APART = [46, 90, 54, 90];
export const FEET_WIDE = [37, 90, 63, 90];

/* Where the hands hold a weight, standing */
export const AT_SHOULDERS = [55, 32];
export const ON_BACK = [45, 32];
export const OVERHEAD = [52, 4];
export const AT_HIPS = [52, 52];

/** Standing, from the side. */
export const stand = hands => fromSide(50, 52, 0, hands, FEET);
/** Standing, from the front. */
export const standFacing = (hands, more) => fromFront(50, 52, 0, hands, FEET_APART, more);
/** The bottom of a squat, from the side. */
export const squat = hands => fromSide(35, 74, 34, hands, FEET);
/** Bent over at the hips, back flat: the bottom of a deadlift, and most rows. */
export const hinge = hands => fromSide(37, 57, 78, hands, FEET);
/** On one knee, or in a lunge. @param {number} y of the hips */
export const splitStance = (y, hands) =>
  fromSide(50, y, 0, hands, [66, 90, 26, 86], { footAngle: [0, 60] });
/** Tall on both knees. */
export const kneel = hands => fromSide(50, 71, 0, hands, [31, 90], { footAngle: 180 });
/** On hands and knees. @param {Partial<Pose>} [pose] */
export const onFours = ({ hands = [63, 90], feet = [21, 90], ...more } = {}) =>
  fromSide(40, 71, 78, hands, feet, { footAngle: 180, ...more });
/** A plank on straight arms: the top of a push-up. */
export const plankHigh = (hands = [70, 90]) =>
  fromSide(47.5, 72.8, 73, hands, [11, 84], { footAngle: 80 });
/** The bottom of a push-up. */
export const plankLow = (hands = [70, 90]) =>
  fromSide(48, 82, 89, hands, [10, 84], { footAngle: 80 });
/** On one elbow and the side of the feet. */
export const sidePlank = more =>
  fromSide(51, 81, 78, [86, 89, 76, 53], [14, 87], { footAngle: -30, ...more });
/** On the back, on the floor. */
export const onBack = (hands, feet = [74, 90], more) => fromSide(56, 86, -90, hands, feet, more);
/** Lying down, seen from above. */
export const lyingFromAbove = (feet, more) => fromFront(50, 52, 0, [18, 31, 82, 31], feet, more);
/** Mid-stride, facing right. */
export const runner = more => ({
  ...fromSide(50, 50, 10, [70, 36, 38, 44], [66, 74, 28, 78], { footAngle: [10, 60] }),
  ...more,
});

/* On a bench: the pose, and the bench to go with it */
/** Lying on a flat bench (BENCH). */
export const onBench = (hands, more) => fromSide(58, 65, -90, hands, [72, 90], more);
export const BENCH = [['bench', 20, 66, 70]];
/** Sitting on a bench (SEAT). */
export const seated = hands => fromSide(46, 68, 0, hands, [62, 90]);
export const SEAT = [['bench', 34, 60, 73]];
/** Leaning back on an incline bench (INCLINE_BENCH). */
export const onIncline = hands => fromSide(52, 70, -45, hands, [70, 90]);
export const INCLINE_BENCH = [
  ['pad', 28, 53, 53, 78],
  ['line', 47, 76, 47, 91],
];
/** Lying with the chest on an incline bench (CHEST_DOWN_BENCH). */
export const chestDown = hands => fromSide(42, 62, 48, hands, [24, 90]);
export const CHEST_DOWN_BENCH = [
  ['pad', 47, 70, 70, 49],
  ['line', 60, 60, 60, 91],
];

/* On a pull-up bar */
const BAR_GRIP = [32, -6, 68, -6];
/** Hanging from the bar (PULL_UP_BAR), from the front. */
export const hang = more => ({
  ...fromFront(50, 41, 0, BAR_GRIP, [47, 79, 53, 79], { footAngle: 90 }),
  ...more,
});
/** Chin over the bar. */
export const pulledUp = more => ({
  ...fromFront(50, 24, 0, BAR_GRIP, [47, 61, 53, 61], { footAngle: 90 }),
  ...more,
});
export const PULL_UP_BAR = [
  ['line', 14, -6, 86, -6],
  ['line', 14, -6, 14, 91],
  ['line', 86, -6, 86, 91],
];

/* ---------- One drawing ---------- */

/** One pose to hold. @param {Pose} pose @param {Gear[]} [gear] @returns {Drawing} */
export const hold = (pose, gear = [], more = {}) => ({
  poses: [pose],
  gear,
  labels: ['Hold'],
  ...more,
});

/** Two poses: the start and the finish. @returns {Drawing} */
export const pair = (start, finish, gear = [], more = {}) => ({
  poses: [start, finish],
  gear,
  labels: ['Start', 'Finish'],
  ...more,
});

/** Two poses of a movement that goes down first. @returns {Drawing} */
export const down = (top, bottom, gear) => pair(top, bottom, gear, { labels: ['Top', 'Bottom'] });

/** Three or four poses. @param {{ labels: string[] }} more @returns {Drawing} */
export const steps = (poses, gear, more) => ({ poses, gear, ...more });

/** What to pass as `more` for someone lying down who is seen from above. @param {string[]} labels */
export const seenFromAbove = labels => ({ isFromAbove: true, labels });

/* ---------- Drawings that more movements share ---------- */

export const pushUp = down(plankHigh(), plankLow());

/** Standing, then down in a lunge. */
export const lunge = (topHands, bottomHands, gear) =>
  down(stand(topHands), splitStance(70, bottomHands), gear);

/** Legs up while hanging. @param {number[]} feet at the top @param {number} [hipsUp] the y of the hips at the top, when they rise */
export const legRaise = (feet, hipsUp) =>
  pair(
    fromSide(50, 41, 0, [52, -6], [51, 79], { footAngle: 70 }),
    fromSide(48, hipsUp || 40, hipsUp ? -30 : -14, [52, -6], feet),
    [
      ['dot', 52, -6],
      ['line', 52, -6, 52, -16],
    ],
  );

/** Two steps with a load in the hands. */
export const carry = (hands, gear) =>
  pair(
    fromSide(50, 52, 2, hands, [62, 89, 38, 88], { footAngle: [-10, 40] }),
    fromSide(50, 52, 2, hands, [40, 88, 60, 89], { footAngle: [40, -10] }),
    gear,
    { labels: ['Step', 'Step'] },
  );

export const sprint = pair(
  runner({ lean: 14 }),
  runner({
    lean: 14,
    hands: [38, 44, 70, 36],
    feet: [28, 78, 66, 74],
    footAngle: [60, 10],
  }),
  [],
  { labels: ['Stride', 'Stride'] },
);
