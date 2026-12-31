import { esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { ARMS } from './arms.js';
import { drawBody, round1 } from './draw-body.js';
import { drawGear, isHeld, isTall } from './draw-gear.js';
import { FLOOR_MOBILITY } from './floor-mobility.js';
import { HINGES } from './hinges.js';
import { JUMPS } from './jumps.js';
import { KETTLEBELL_AND_SANDBAG } from './kettlebell-and-sandbag.js';
import { OLYMPIC_LIFTS } from './olympic-lifts.js';
import { PRESSES } from './presses.js';
import { PULL_UPS_AND_ROWS } from './pull-ups-and-rows.js';
import { RUNNING } from './running.js';
import { SQUATS } from './squats.js';
import { STANDING_MOBILITY } from './standing-mobility.js';
import { TRUNK } from './trunk.js';
/* The drawing on an exercise's how-to sheet. */

/** Every drawing, by the title of its page. @type {Record<string, import('./poses.js').Drawing>} */
const DRAWINGS = {
  ...SQUATS,
  ...HINGES,
  ...PRESSES,
  ...OLYMPIC_LIFTS,
  ...JUMPS,
  ...KETTLEBELL_AND_SANDBAG,
  ...PULL_UPS_AND_ROWS,
  ...ARMS,
  ...TRUNK,
  ...RUNNING,
  ...FLOOR_MOBILITY,
  ...STANDING_MOBILITY,
};

/** The same movement under another title. */
const SAME_DRAWING = {
  'Clean-Lunge-Press': 'Clean-Lunge-Press (Dumbbell or Kettlebell)',
  'The Clean-Lunge-Press': 'Clean-Lunge-Press (Dumbbell or Kettlebell)',
  'The Clean & Squat': 'Clean & Squat (Dumbbell or Kettlebell)',
  'Sandbag Clean and Variations': 'Sandbag Clean',
  'A-Skip': 'A-Skips',
  'Vested Step-Up': 'Step-Up',
  'Standing Hip Hinge': 'Standing Hip Hinge Hold',
  'Pick Up and Carry': 'Bear-Hug Carry',
  'Chest-Focused Dip': 'Dip',
  'Triceps-Focused Dip': 'Dip',
};

/** The drawing for a movement, or null. Some movements share one. */
function drawingFor(title) {
  const name = own(SAME_DRAWING, title) ? SAME_DRAWING[title] : title;
  return own(DRAWINGS, name) ? DRAWINGS[name] : null;
}

/* The box around one pose */
const POSE_WIDTH = 112;
const POSE_LEFT = 6;
const HIGHEST = -18; // the most room above a pose
const ROW_BOTTOM = 111; // the floor and the label under it
const FLOOR_LINE = 93;
const HEADROOM = 2;
const WEIGHT_HEADROOM = 6;

/* Labels look the same size on every sheet, whatever the drawing is scaled to: it's shown about 330 pixels wide. */
const SHOWN_WIDTH = 330;
const LABEL_SIZE = 14;
const LARGEST_LABEL = 12;
const LABEL_SIZE_ALONE = 7.8;
const LABEL_SIZE_GRID = 9.2;
const LABEL_GAP = 2; // under the floor

const GRID = { poses: 4, columns: 2 }; // four poses go in a square

const POSE_MIDDLE = 50;
const FLOOR = '<path class="fg-floor" d="M-2 92.5H102"/>'; // a little wider than the pose

/** How large the label under a figure is, so it stays readable however many figures there are. */
function labelSize(count, width) {
  if (count === 1) return LABEL_SIZE_ALONE;
  if (count === GRID.poses) return LABEL_SIZE_GRID;
  return round1(Math.min(LARGEST_LABEL, (LABEL_SIZE * width) / SHOWN_WIDTH));
}

/** One pose with its gear, and how high it reaches. */
function drawPose(pose, gear) {
  const body = drawBody(pose);
  const { behind, front } = drawGear(gear, body);
  const top = body.top - (gear.length && isHeld(gear[0]) ? WEIGHT_HEADROOM : 0);
  return { svg: behind + body.svg + front, top };
}

/** The top of the drawing: the empty space above the tallest pose is cut off, but not a tall frame, post or cable. */
function topOf(poses, gear) {
  if (gear.some(isTall)) return HIGHEST;
  const highest = Math.min(...poses.map(pose => pose.top));
  return Math.max(HIGHEST, Math.floor(highest - HEADROOM));
}

/**
 * The drawing of an exercise, as HTML, or '' when there is none.
 * @param {string} title of its page
 */
export function figure(title) {
  const drawing = drawingFor(title);
  if (!drawing) return '';
  const { gear, labels, isFromAbove } = drawing;
  const poses = drawing.poses.map(pose => drawPose(pose, gear));
  const count = poses.length;
  const columns = count === GRID.poses ? GRID.columns : count;
  const width = columns * POSE_WIDTH;
  const top = topOf(poses, gear);
  const rowHeight = ROW_BOTTOM - top;
  const fontSize = labelSize(count, width);
  const floor = isFromAbove ? '' : FLOOR;
  const art = poses.map(({ svg }, i) => {
    const x = (i % columns) * POSE_WIDTH + POSE_LEFT;
    const y = Math.floor(i / columns) * rowHeight;
    return `<g transform="translate(${x} ${y})">${floor}${svg}<text x="${POSE_MIDDLE}" y="${FLOOR_LINE + fontSize + LABEL_GAP}" font-size="${fontSize}" text-anchor="middle">${esc(labels[i] || '')}</text></g>`;
  });
  const spoken = `Drawing of ${title}: ${labels.slice(0, count).join(', then ').toLowerCase()}`;
  const height = Math.ceil(count / columns) * rowHeight;
  return `<figure class="fig${count === 1 ? ' one' : ''}"><svg viewBox="0 ${top} ${width} ${height}" role="img" aria-label="${esc(spoken)}">${art.join('')}</svg></figure>`;
}
