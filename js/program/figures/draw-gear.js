import { round1 } from './draw-body.js';
/* Draws the gear of a pose: what is in the hands, and the bench, box or cable around it. To add a kind of gear, add a function to
   IN_HANDS, IN_FRONT or BEHIND. */

const BELOW_FLOOR = 91; // posts and legs end on the floor line
const TOP_OF_FRAME = -14;

/** A place in the drawing is [x, y]. @param {number[][]} places two of them */
const middleOf = ([one, other]) => [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2];

/** @param {string} className @param {number[]} center @param {number} radius */
const circle = (className, [x, y], radius) =>
  `<circle class="${className}" cx="${round1(x)}" cy="${round1(y)}" r="${radius}"/>`;

/** @param {string} className @param {number[]} from @param {number[]} to */
const straight = (className, [x1, y1], [x2, y2]) =>
  `<path class="${className}" d="M${round1(x1)} ${round1(y1)}L${round1(x2)} ${round1(y2)}"/>`;

/** A bar or wheel seen from its end: a ring with a hub. */
const ringWithHub = (center, radius, hub) =>
  circle('fg-r', center, radius) + circle('fg-g', center, hub);

const DUMBBELL = { half: 5, end: 6, plate: 3.5 };

/** @param {number[]} place */
function dumbbellAt([x, y]) {
  const { half, end, plate } = DUMBBELL;
  return `<path class="fg-q" d="M${round1(x - half)} ${round1(y)}H${round1(x + half)}"/><path class="fg-w" d="M${round1(x - end)} ${round1(y - plate)}v${plate * 2}M${round1(x + end)} ${round1(y - plate)}v${plate * 2}"/>`;
}

/** @param {number[]} place */
function uprightDumbbellAt([x, y]) {
  const { half, end, plate } = DUMBBELL;
  return `<path class="fg-q" d="M${round1(x)} ${round1(y - half)}V${round1(y + half)}"/><path class="fg-w" d="M${round1(x - plate)} ${round1(y - end)}h${plate * 2}M${round1(x - plate)} ${round1(y + end)}h${plate * 2}"/>`;
}

const KETTLEBELL = { halfHandle: 3, handleBottom: 4, handleTop: -5, belly: 8, radius: 5 };

/** @param {number[]} hand */
function kettlebellAt([x, y]) {
  const { halfHandle, handleBottom, handleTop, belly, radius } = KETTLEBELL;
  const bottom = round1(y + handleBottom);
  return `<path class="fg-q" d="M${round1(x - halfHandle)} ${bottom}Q${round1(x)} ${round1(y + handleTop)} ${round1(x + halfHandle)} ${bottom}"/>${circle('fg-g', [x, y + belly], radius)}`;
}

/** @param {number[]} place @param {number} dx @param {number} dy */
const moved = ([x, y], dx, dy) => [x + dx, y + dy];

const isSamePoint = (one, other) => one[0] === other[0] && one[1] === other[1];

/** A bar from the front goes this far past the hands. */
const BAR_PAST_HANDS = 10;

/** @param {number[][]} hands */
function barFromFront([left, right]) {
  const slope = (left[1] - right[1]) / (right[0] - left[0]);
  return straight(
    'fg-q',
    moved(left, -BAR_PAST_HANDS, slope * BAR_PAST_HANDS),
    moved(right, BAR_PAST_HANDS, -slope * BAR_PAST_HANDS),
  );
}

/** An overhead kettlebell rests on the back of the arm, bottom up from the hand. */
const OVERHEAD_FROM = 8; // above the shoulder
const OVERHEAD_LIFT = 13;

function oneKettlebell({ hands: [near], shoulder }) {
  const isOverhead = near[1] < shoulder[1] - OVERHEAD_FROM;
  return kettlebellAt(isOverhead ? moved(near, 0, -OVERHEAD_LIFT) : near);
}

/** What is drawn at the hands, in front of the body. Each gets the drawn body: { hands, feet, shoulder, hip }. */
const IN_HANDS = {
  barbell: ({ hands: [near] }) => ringWithHub(near, 9.5, 2.5),
  ezBar: ({ hands: [near] }) => ringWithHub(near, 6, 2),
  plate: ({ hands }) => ringWithHub(middleOf(hands), 7, 2),
  wheel: ({ hands: [near] }) => circle('fg-r', near, 5.5),
  barFromFront: ({ hands }) => barFromFront(hands),
  bandBetweenHands: ({ hands: [near, far] }) => straight('fg-e', near, far),
  dumbbell: ({ hands: [near] }) => dumbbellAt(near),
  dumbbells: ({ hands: [near, far] }) =>
    dumbbellAt(near) + (isSamePoint(near, far) ? '' : dumbbellAt(far)),
  uprightDumbbell: ({ hands }) => uprightDumbbellAt(middleOf(hands)),
  uprightDumbbellLow: ({ hands }) => uprightDumbbellAt(moved(middleOf(hands), 0, 3)),
  kettlebell: oneKettlebell,
  kettlebells: ({ hands: [near] }) => kettlebellAt(near), // the far one is behind the body
  kettlebellInOtherHand: ({ hands: [, far] }) => kettlebellAt(far),
  kettlebellAboveHands: ({ hands }) => kettlebellAt(moved(middleOf(hands), 0, -6)),
  ball: ({ hands }) => circle('fg-g', moved(middleOf(hands), 3, 0), 7),
  sandbag: ({ hands }) => {
    const [x, y] = middleOf(hands);
    return `<rect class="fg-g" x="${round1(x - 10)}" y="${round1(y - 6)}" width="20" height="12" rx="5"/>`;
  },
  stick: ({ hands }) => circle('fg-g', middleOf(hands), 3),
  weightBelt: ({ hip: [x, y] }) =>
    `<path class="fg-c" d="M${round1(x)} ${round1(y + 2)}v12"/>${circle('fg-r', [x, y + 21], 7)}`,
};

/** What stands in front of the body, at a place of its own. */
const IN_FRONT = {
  dot: (_body, x, y) => circle('fg-g', [x, y], 3),
  cone: (_body, x) => `<path class="fg-g" d="M${x} 78l6 13h-12z"/>`,
};

const HANDS_APART = 4; // closer together, two kettlebells look like one

/** The foot plate of a leg press, square to the leg. */
const SLED = { pastFoot: 7, half: 12 };

function sled({ feet: [foot], hip }) {
  const [dx, dy] = [foot[0] - hip[0], foot[1] - hip[1]];
  const length = Math.hypot(dx, dy);
  const [alongX, alongY] = [dx / length, dy / length];
  const center = moved(foot, alongX * SLED.pastFoot, alongY * SLED.pastFoot);
  return straight(
    'fg-pad',
    moved(center, alongY * SLED.half, -alongX * SLED.half),
    moved(center, -alongY * SLED.half, alongX * SLED.half),
  );
}

const BENCH_LEG = 4; // in from the ends

/** What is behind the body. */
const BEHIND = {
  line: (_body, x1, y1, x2, y2) => straight('fg-p', [x1, y1], [x2, y2]),
  pad: (_body, x1, y1, x2, y2) => straight('fg-pad', [x1, y1], [x2, y2]),
  bench: (_body, left, right, y) =>
    `<path class="fg-pad" d="M${left} ${y}H${right}"/><path class="fg-p" d="M${left + BENCH_LEG} ${y}V${BELOW_FLOOR}M${right - BENCH_LEG} ${y}V${BELOW_FLOOR}"/>`,
  benchFromAbove: (_body, x, y, width, height) =>
    `<rect class="fg-box" x="${x}" y="${y}" width="${width}" height="${height}" rx="4"/>`,
  box: (_body, x, y, width) =>
    `<rect class="fg-box" x="${x}" y="${y}" width="${width}" height="${BELOW_FLOOR - y}" rx="1"/>`,
  post: (_body, x) => `<path class="fg-p" d="M${x} ${TOP_OF_FRAME}V${BELOW_FLOOR}"/>`,
  cable: ({ hands }, x, y) =>
    straight('fg-c', [x, y], middleOf(hands)) + circle('fg-g', [x, y], 2.5),
  band: ({ hands }, x, y) => straight('fg-e', [x, y], middleOf(hands)),
  crossedCables: ({ hands: [near, far] }) =>
    straight('fg-c', [94, -6], near) + straight('fg-c', [6, -6], far),
  kettlebells: ({ hands: [near, far] }) =>
    Math.hypot(far[0] - near[0], far[1] - near[1]) > HANDS_APART ? kettlebellAt(far) : '',
  sled,
};

/**
 * Draws the gear around a drawn body.
 * @param {import('./poses.js').Gear[]} gear
 * @param {object} body from drawBody()
 * @returns {{ behind: string, front: string }} what goes behind the body, and what in front of it
 */
export function drawGear(gear, body) {
  const draw = kinds =>
    gear
      .map(item => {
        const [name, ...place] = Array.isArray(item) ? item : [item];
        return kinds[name]?.(body, ...place) ?? '';
      })
      .join('');
  return { behind: draw(BEHIND), front: draw({ ...IN_HANDS, ...IN_FRONT }) };
}

const TALL = ['post', 'cable', 'crossedCables'];

/** Gear that reaches the top of the drawing, so nothing may be cut off there. */
export const isTall = item =>
  TALL.includes(item[0]) || TALL.includes(item) || (item[0] === 'line' && item[2] < 0);

/** A weight in the hands, which can stick out above them. */
export const isHeld = item =>
  /^(barbell|ball|dumbbell|kettlebell|sandbag|uprightDumbbell)/.test(item);
