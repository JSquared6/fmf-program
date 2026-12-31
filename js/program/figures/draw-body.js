import { roundTo } from '../../lib/numbers.js';
/* Draws the person of a pose (poses.js) as SVG. The class names are styled in styles.css. */

/* Lengths of the body, in the units of a pose */
const UPPER_ARM = 12; // the forearm too
const THIGH = 19; // the shin too
const TORSO = 24;
const HEAD = 6;
const NECK = 10; // from the shoulders to the middle of the head
const HAND_BEHIND_HEAD = 9; // from the shoulders
const FOOT = 7;
const FOOT_FROM_FRONT = 5;
/* Half the width of the body, from the front */
const SHOULDERS = 8;
const HIPS = 4;
const KNEELING_SHIN = 2;

const LOWEST_JOINT = 89; // nothing goes through the floor, at 90
const LINE_WIDTH = 5;

const TOES_DOWN = 90;
const TOES_OUT = [160, 20]; // from the front

/** One decimal is enough for a drawing. */
export const round1 = number => roundTo(number, 1);

const HALF_CIRCLE = 180; // degrees

/** Degrees to radians, for Math.sin and Math.cos. */
const toRadians = degrees => (degrees * Math.PI) / HALF_CIRCLE;

/** Both sides from one value, or from a list of two. */
const bothSides = value => (Array.isArray(value) ? value : [value, value]);

/** The two points in [x, y, x, y], or twice the one in [x, y]. */
function twoPoints(numbers) {
  const near = numbers.slice(0, 2);
  return [near, numbers.length > 2 ? numbers.slice(2) : near];
}

const ALMOST_ZERO = 0.01; // so nothing is divided by 0

/**
 * Bends an arm or a leg of two bones of the same length, so it goes from `from` to `to`. Too far away, it stretches toward it.
 * @param {number[]} from
 * @param {number[]} to
 * @param {number} bone its length
 * @param {number} side 1 or -1: the side the joint bends to
 * @returns {number[][]} the three points: from, the joint, the end
 */
function limb(from, to, bone, side) {
  const [x, y] = from;
  let [dx, dy] = [to[0] - x, to[1] - y];
  let distance = Math.hypot(dx, dy) || ALMOST_ZERO;
  let end = to;
  const reach = 2 * bone;
  if (distance > reach) {
    end = [x + (dx / distance) * reach, y + (dy / distance) * reach];
    [dx, dy] = [end[0] - x, end[1] - y];
    distance = reach;
  }
  const half = distance / 2;
  const bend = Math.sqrt(Math.max(0, bone * bone - half * half)); // Pythagoras: how far out the joint is
  const joint = [
    (x + end[0]) / 2 + (side * bend * dy) / distance,
    (y + end[1]) / 2 - (side * bend * dx) / distance,
  ];
  return [from, joint, end];
}

const SAME_PLACE = 0.5;

/** The same from the front, where a joint points away from the middle, or in when `isInward`. @param {number} sideSign -1 or 1 */
function limbFromFront(from, to, bone, sideSign, isInward) {
  const one = limb(from, to, bone, 1);
  const other = limb(from, to, bone, -1);
  const outward = (one[1][0] - other[1][0]) * sideSign;
  const isOneOut =
    outward > SAME_PLACE || (Math.abs(outward) <= SAME_PLACE && one[1][1] > other[1][1]);
  return isOneOut === !isInward ? one : other;
}

/** A line through these points. */
const line = (points, className) =>
  `<polyline class="${className}" points="${points.map(point => point.map(round1).join(',')).join(' ')}"/>`;

/** Lifts a joint that would be drawn under the floor. It changes the joint itself. */
const keepAboveFloor = joint => {
  joint[1] = Math.min(joint[1], LOWEST_JOINT);
};

/** The parts of the body that don't move on their own. `along` is the direction of the torso, up. */
function frame({ x, y, lean, shrug = 0 }) {
  const angle = toRadians(lean);
  const along = [Math.sin(angle), -Math.cos(angle)];
  const shoulder = [x + along[0] * TORSO, y + along[1] * TORSO - shrug];
  /** A point beside another one, across the body. */
  const beside = (point, distance) => [
    point[0] + distance * Math.cos(angle),
    point[1] + distance * Math.sin(angle),
  ];
  /** A point this far from the shoulder, along the line of the trunk. */
  const above = distance => [shoulder[0] + along[0] * distance, shoulder[1] + along[1] * distance];
  return { along, hip: [x, y], shoulder, beside, head: above(NECK), above };
}

/** @typedef {import('./poses.js').Pose} Pose */

/** True for the near side, or the left one from the front. */
const isLeft = side => side === 0;

/** Which way a side goes: -1 is left, 1 is right. */
const signOf = side => (isLeft(side) ? -1 : 1);

/** One arm: shoulder, elbow, hand. @param {0|1} side 0 is the near one, or the left from the front */
function armOf(pose, { shoulder, beside, above }, side) {
  const { isFront, elbowBehindHead, elbow = -1, elbowsIn } = pose;
  const from = isFront ? beside(shoulder, signOf(side) * SHOULDERS) : shoulder;
  const hand = twoPoints(pose.hands)[side];
  let arm;
  if (elbowBehindHead && isLeft(side)) arm = [from, [...elbowBehindHead], above(HAND_BEHIND_HEAD)];
  else if (isFront) arm = limbFromFront(from, hand, UPPER_ARM, signOf(side), elbowsIn);
  else arm = limb(from, hand, UPPER_ARM, bothSides(elbow)[side]);
  keepAboveFloor(arm[1]);
  return arm;
}

/** Where the toes are. */
function toesOf({ isFront, footAngle = 0 }, foot, side) {
  const angle = bothSides(footAngle)[side];
  if (!isFront) {
    const direction = toRadians(angle);
    return [foot[0] + Math.cos(direction) * FOOT, foot[1] + Math.sin(direction) * FOOT];
  }
  return angle === TOES_DOWN
    ? [foot[0], foot[1] + FOOT_FROM_FRONT]
    : [foot[0] + Math.cos(toRadians(TOES_OUT[side])) * FOOT_FROM_FRONT, foot[1]];
}

/** One leg: hip, knee, ankle, toes. */
function legOf(pose, { hip, beside }, side) {
  const { isFront, kneels, knees, knee = 1, kneesIn, kneeDrops } = pose;
  const from = isFront ? beside(hip, signOf(side) * HIPS) : hip;
  if (kneels) return [from, [from[0] + signOf(side) * KNEELING_SHIN, LOWEST_JOINT]];
  const foot = twoPoints(pose.feet)[side];
  const pointsIn = kneesIn || (kneeDrops && !isLeft(side));
  let leg;
  if (knees) leg = [from, twoPoints(knees)[side], foot];
  else if (isFront) leg = limbFromFront(from, foot, THIGH, signOf(side), pointsIn);
  else leg = limb(from, foot, THIGH, bothSides(knee)[side]);
  keepAboveFloor(leg[1]);
  return [...leg, toesOf(pose, leg[2], side)];
}

/** From the front the torso is a shape; from the side a line, curved when the back is arched. @param {Pose} pose @param {object} parts from frame() */
function torsoSVG({ isFront, arch }, { along, hip, shoulder, beside }) {
  if (isFront) {
    const corners = [
      beside(shoulder, -SHOULDERS),
      beside(shoulder, SHOULDERS),
      beside(hip, HIPS),
      beside(hip, -HIPS),
    ];
    return `<polygon class="fg-t" points="${corners.map(point => point.map(round1).join(',')).join(' ')}"/>`;
  }
  if (!arch) return line([hip, shoulder], 'fg-b');
  const [middleX, middleY] = [(hip[0] + shoulder[0]) / 2, (hip[1] + shoulder[1]) / 2];
  // a curve goes half way to its control point, so that lies twice as far out
  const control = [middleX + along[1] * arch * 2, middleY - along[0] * arch * 2];
  return `<path class="fg-b" d="M${hip.map(round1)} Q${control.map(round1)} ${shoulder.map(round1)}"/>`;
}

/** @type {(0|1)[]} the near one and the far one, or left and right from the front */
const SIDES = [0, 1];

/** Room to leave above the parts of the body. */
const ABOVE_HEAD = 8;
const ABOVE_HIP = 6;

/**
 * Draws a pose.
 * @param {import('./poses.js').Pose} pose
 * @returns {{ svg: string, hands: number[][], feet: number[][], shoulder: number[], hip: number[], top: number }} `top` is the
 *   highest point of the drawing; the other places are for the gear
 */
export function drawBody(pose) {
  const parts = frame(pose);
  const { hip, shoulder, head } = parts;
  const arms = SIDES.map(side => armOf(pose, parts, side));
  const legs = SIDES.map(side => legOf(pose, parts, side));
  const farSide = pose.isFront ? 'fg-n' : 'fg-f';
  const svg = [
    line(legs[1], farSide),
    line(arms[1], farSide),
    line(legs[0], 'fg-n'),
    torsoSVG(pose, parts),
    `<circle class="fg-h" cx="${round1(head[0])}" cy="${round1(head[1])}" r="${HEAD}"/>`,
    line(arms[0], 'fg-o'), // an outline, so the near arm stands out from the body
    line(arms[0], 'fg-n'),
  ].join('');
  const top = Math.min(
    head[1] - ABOVE_HEAD,
    hip[1] - ABOVE_HIP,
    ...[...arms, ...legs].flat().map(([, y]) => y - LINE_WIDTH),
  );
  return { svg, hands: arms.map(arm => arm[2]), feet: legs.map(leg => leg[2]), shoulder, hip, top };
}
