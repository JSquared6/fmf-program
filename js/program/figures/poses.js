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

/* A pose is drawn from the side, unless it says isFront. */

/** A pose from the front: the person faces you. The first hand and foot are the ones on the left of the drawing. @param {Pose} pose @returns {Pose} */
export const fromFront = pose => ({ ...pose, isFront: true });

const FLOOR = 90;

/* Where the feet are */
export const FEET = [51, FLOOR, 49, FLOOR];
export const FEET_APART = [46, FLOOR, 54, FLOOR];
export const FEET_WIDE = [37, FLOOR, 63, FLOOR];

/* Where the hands hold a weight, standing */
export const AT_SHOULDERS = [55, 32];
export const ON_BACK = [45, 32];
export const OVERHEAD = [52, 4];
export const AT_HIPS = [52, 52];

/* Which way the feet point, when they aren't flat on the floor */
const TOES_BACK = { footAngle: 180 }; // on the knees
const ON_TOES = { footAngle: 80 };
const ON_BACK_TOES = { footAngle: [0, 60] }; // only the back foot
const FEET_ON_EDGE = { footAngle: -30 };
const FEET_HANG = { footAngle: 90 };

/** Where the hips are, and how far the torso leans, in the poses below. */
const HIPS = {
  standing: { x: 50, y: 52, lean: 0 },
  squatting: { x: 35, y: 74, lean: 34 },
  hinged: { x: 37, y: 57, lean: 78 },
  kneeling: { x: 50, y: 71, lean: 0 },
  onFours: { x: 40, y: 71, lean: 78 },
  highPlank: { x: 47.5, y: 72.8, lean: 73 },
  lowPlank: { x: 48, y: 82, lean: 89 },
  sidePlank: { x: 51, y: 81, lean: 78 },
  onBack: { x: 56, y: 86, lean: -90 },
  running: { x: 50, y: 50, lean: 10 },
  onBench: { x: 58, y: 65, lean: -90 },
  seated: { x: 46, y: 68, lean: 0 },
  onIncline: { x: 52, y: 70, lean: -45 },
  chestDown: { x: 42, y: 62, lean: 48 },
  hanging: { x: 50, y: 41, lean: 0 },
  pulledUp: { x: 50, y: 24, lean: 0 },
  carrying: { x: 50, y: 52, lean: 2 },
};

/** Where the feet are in those poses, when they aren't at FEET. */
const FEET_WHEN = {
  split: [66, FLOOR, 26, 86],
  kneeling: [31, FLOOR],
  onFours: [21, FLOOR],
  highPlank: [11, 84],
  lowPlank: [10, 84],
  sidePlank: [14, 87],
  onBack: [74, FLOOR],
  onBench: [72, FLOOR],
  seated: [62, FLOOR],
  onIncline: [70, FLOOR],
  chestDown: [24, FLOOR],
  hanging: [47, 79, 53, 79],
  pulledUp: [47, 61, 53, 61],
};

/** Where the hands are in those poses, when the drawing doesn't say. */
const HANDS_WHEN = {
  onFours: [63, FLOOR],
  plank: [70, FLOOR],
  sidePlank: [86, 89, 76, 53],
  lyingFromAbove: [18, 31, 82, 31],
};

/** Standing, from the side. */
export const stand = hands => ({ ...HIPS.standing, hands, feet: FEET });
/** Standing, from the front. */
export const standFacing = (hands, more) =>
  fromFront({ ...HIPS.standing, hands, feet: FEET_APART, ...more });
/** The bottom of a squat, from the side. */
export const squat = hands => ({ ...HIPS.squatting, hands, feet: FEET });
/** Bent over at the hips, back flat: the bottom of a deadlift, and most rows. */
export const hinge = hands => ({ ...HIPS.hinged, hands, feet: FEET });
/** On one knee, or in a lunge. @param {{ hipsAt: number, hands: number[] }} place hipsAt: the y of the hips */
export const splitStance = ({ hipsAt, hands }) => ({
  ...HIPS.standing,
  y: hipsAt,
  hands,
  feet: FEET_WHEN.split,
  ...ON_BACK_TOES,
});
/** Tall on both knees. */
export const kneel = hands => ({
  ...HIPS.kneeling,
  hands,
  feet: FEET_WHEN.kneeling,
  ...TOES_BACK,
});
/** On hands and knees. @param {Partial<Pose>} [changes] */
export const onFours = changes => ({
  ...HIPS.onFours,
  hands: HANDS_WHEN.onFours,
  feet: FEET_WHEN.onFours,
  ...TOES_BACK,
  ...changes,
});
/** A plank on straight arms: the top of a push-up. */
export const plankHigh = (hands = HANDS_WHEN.plank) => ({
  ...HIPS.highPlank,
  hands,
  feet: FEET_WHEN.highPlank,
  ...ON_TOES,
});
/** The bottom of a push-up. */
export const plankLow = (hands = HANDS_WHEN.plank) => ({
  ...HIPS.lowPlank,
  hands,
  feet: FEET_WHEN.lowPlank,
  ...ON_TOES,
});
/** On one elbow and the side of the feet. @param {Partial<Pose>} [changes] */
export const sidePlank = changes => ({
  ...HIPS.sidePlank,
  hands: HANDS_WHEN.sidePlank,
  feet: FEET_WHEN.sidePlank,
  ...FEET_ON_EDGE,
  ...changes,
});
/** On the back, on the floor. */
export const onBack = (hands, feet = FEET_WHEN.onBack, more = {}) => ({
  ...HIPS.onBack,
  hands,
  feet,
  ...more,
});
/** Lying down, seen from above. */
export const lyingFromAbove = (feet, more) =>
  fromFront({ ...HIPS.standing, hands: HANDS_WHEN.lyingFromAbove, feet, ...more });

/** The two halves of a stride. */
const STRIDE = {
  one: { hands: [70, 36, 38, 44], feet: [66, 74, 28, 78], footAngle: [10, 60] },
  other: { hands: [38, 44, 70, 36], feet: [28, 78, 66, 74], footAngle: [60, 10] },
};
/** Mid-stride, facing right. @param {Partial<Pose>} [changes] */
export const runner = changes => ({ ...HIPS.running, ...STRIDE.one, ...changes });

/* On a bench: the pose, and the bench to go with it */
/** Lying on a flat bench (BENCH). */
export const onBench = (hands, more = {}) => ({
  ...HIPS.onBench,
  hands,
  feet: FEET_WHEN.onBench,
  ...more,
});
export const BENCH = [['bench', 20, 66, 70]];
/** Sitting on a bench (SEAT). */
export const seated = hands => ({ ...HIPS.seated, hands, feet: FEET_WHEN.seated });
export const SEAT = [['bench', 34, 60, 73]];
/** Leaning back on an incline bench (INCLINE_BENCH). */
export const onIncline = hands => ({ ...HIPS.onIncline, hands, feet: FEET_WHEN.onIncline });
export const INCLINE_BENCH = [
  ['pad', 28, 53, 53, 78],
  ['line', 47, 76, 47, 91],
];
/** Lying with the chest on an incline bench (CHEST_DOWN_BENCH). */
export const chestDown = hands => ({ ...HIPS.chestDown, hands, feet: FEET_WHEN.chestDown });
export const CHEST_DOWN_BENCH = [
  ['pad', 47, 70, 70, 49],
  ['line', 60, 60, 60, 91],
];

/* On a pull-up bar */
const BAR_GRIP = [32, -6, 68, -6];
/** Hanging from the bar (PULL_UP_BAR), from the front. @param {Partial<Pose>} [changes] */
export const hang = changes =>
  fromFront({
    ...HIPS.hanging,
    hands: BAR_GRIP,
    feet: FEET_WHEN.hanging,
    ...FEET_HANG,
    ...changes,
  });
/** Chin over the bar. @param {Partial<Pose>} [changes] */
export const pulledUp = changes =>
  fromFront({
    ...HIPS.pulledUp,
    hands: BAR_GRIP,
    feet: FEET_WHEN.pulledUp,
    ...FEET_HANG,
    ...changes,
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

const LUNGE_HIPS = 70; // how far down the hips go

/** Standing, then down in a lunge. */
export const lunge = (topHands, bottomHands, gear) =>
  down(stand(topHands), splitStance({ hipsAt: LUNGE_HIPS, hands: bottomHands }), gear);

const HANDS_ON_BAR = [52, -6]; // the bar from its end
const BAR_ON_POST = [
  ['dot', ...HANDS_ON_BAR],
  ['line', ...HANDS_ON_BAR, 52, -16],
];
const LEG_RAISE = {
  start: { ...HIPS.hanging, feet: [51, 79], footAngle: 70 },
  legsUp: { x: 48, y: 40, lean: -14 },
  hipsUp: { x: 48, lean: -30 },
};

/** Legs up while hanging. @param {number[]} feet at the top @param {number} [hipsUp] the y of the hips at the top, when they rise */
export const legRaise = (feet, hipsUp) =>
  pair(
    { ...LEG_RAISE.start, hands: HANDS_ON_BAR },
    {
      ...(hipsUp ? { ...LEG_RAISE.hipsUp, y: hipsUp } : LEG_RAISE.legsUp),
      hands: HANDS_ON_BAR,
      feet,
    },
    BAR_ON_POST,
  );

/** The two steps of a walk. */
const STEP = {
  one: { feet: [62, 89, 38, 88], footAngle: [-10, 40] },
  other: { feet: [40, 88, 60, 89], footAngle: [40, -10] },
};

/** Two steps with a load in the hands. */
export const carry = (hands, gear) =>
  pair({ ...HIPS.carrying, hands, ...STEP.one }, { ...HIPS.carrying, hands, ...STEP.other }, gear, {
    labels: ['Step', 'Step'],
  });

const SPRINT_LEAN = 14;

export const sprint = pair(
  runner({ lean: SPRINT_LEAN }),
  runner({ lean: SPRINT_LEAN, ...STRIDE.other }),
  [],
  { labels: ['Stride', 'Stride'] },
);
