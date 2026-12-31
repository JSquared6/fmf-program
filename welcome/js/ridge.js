import { shapesOf } from './drawing.js';
import { byId, svg } from './elements.js';
/* The picture at the top: hills, a sun, and figures training along a ridge. It's drawn to the size of the window, so the figures
   keep their shape. Positions are fractions of the width and height of the picture. */

/* Which figures fit, by the width of the window in pixels */
const SMALL_SCREEN = 700;
const LARGE_SCREEN = 900;
const FIGURES = {
  small: [
    ['hexUp', 0.16],
    ['runOne', 0.5],
    ['pull1', 0.84],
  ],
  medium: [
    ['squat1', 0.09],
    ['hexUp', 0.28],
    ['runOne', 0.47],
    ['carry1', 0.65],
    ['pull1', 0.86],
  ],
  large: [
    ['squat1', 0.07],
    ['hexUp', 0.205],
    ['runOne', 0.36],
    ['carry1', 0.51],
    ['runTwo', 0.645],
    ['pull1', 0.79],
    ['kbp1', 0.93],
  ],
};

/* The size of a figure: 1 is one pixel for each unit of the drawing */
const FIGURE_SCALE_SMALL = 1.05;
const LARGEST_FIGURE_SCALE = 1.75;
const HEIGHT_AT_SCALE_1 = 230;
/* Where a figure stands in its own drawing */
const FIGURE_CENTER = 50;
const FIGURE_FEET = 91;

const SUN = { x: 0.72, y: 0.4, radius: 0.17, largest: 64 };

/** The hills behind the ridge. wave: how close together; shift: where along the wave it starts. */
const FAR_HILLS = { y: 0.5, height: 0.07, wave: 0.0062, shift: 0.6, color: 'var(--far-1)' };
const NEAR_HILLS = { y: 0.64, height: 0.055, wave: 0.0085, shift: 2.2, color: 'var(--far-2)' };
const HILL_STEP = 12; // pixels between two points of the line

const RIDGE_STEP = 8;
/** The ridge climbs from left to right, with a long and a short wave on it (in pixels). */
const RIDGE = {
  y: 0.86,
  climb: 0.16,
  long: { height: 7, wave: 0.011, shift: 1 },
  short: { height: 3, wave: 0.031 },
};

/** The height of the ridge at `x`. */
function ridgeY(x, { width, height }) {
  const { y, climb, long, short } = RIDGE;
  const slope = height * y - (x / width) * height * climb;
  const waves =
    long.height * Math.sin(x * long.wave + long.shift) + short.height * Math.sin(x * short.wave);
  return slope + waves;
}

/** Three waves on top of each other, so the hills don't look regular. */
const WAVES = [
  { height: 1, speed: 1, turn: 1 },
  { height: 0.45, speed: 2.3, turn: 2 },
  { height: 0.2, speed: 5.1, turn: 1 },
];

/** A rough line, made of several waves. */
const roughWave = angle =>
  WAVES.reduce(
    (sum, { height, speed, turn }) =>
      sum + height * Math.sin(angle.along * speed + angle.shift * turn),
    0,
  );

/** A filled shape under a line. @param {(x: number) => number} yAt @param {number} step pixels between two points */
function landUnder(yAt, step, color, { width, height }) {
  const points = [];
  for (let x = 0; x <= width + step; x += step) points.push(`L${x} ${yAt(x).toFixed(1)}`);
  return svg('path', {
    d: `M0 ${height}${points.join('')}L${width + step} ${height}Z`,
    fill: color,
  });
}

/** One row of hills. */
function hills({ y, height: rise, wave, shift, color }, size) {
  /** How far down the top of the hill is at this place. */
  const yAt = x => size.height * y + size.height * rise * roughWave({ along: x * wave, shift });
  return landUnder(yAt, HILL_STEP, color, size);
}

/** The figures that fit this width. */
function figuresFor(width) {
  if (width < SMALL_SCREEN) return FIGURES.small;
  return width < LARGE_SCREEN ? FIGURES.medium : FIGURES.large;
}

/** @param {any[]} figure its name, and its place from 0 (left) to 1 (right) @param {{ width: number, height: number }} size */
function figureOnRidge([name, place], size) {
  const scale =
    size.width < SMALL_SCREEN
      ? FIGURE_SCALE_SMALL
      : Math.min(LARGEST_FIGURE_SCALE, size.height / HEIGHT_AT_SCALE_1);
  const x = size.width * place;
  const left = (x - FIGURE_CENTER * scale).toFixed(1);
  const top = (ridgeY(x, size) - FIGURE_FEET * scale).toFixed(1);
  return svg('g', { transform: `translate(${left} ${top}) scale(${scale})` }, shapesOf(name));
}

/** Draws the ridge at the top of the page, again at each new size. */
function drawRidge() {
  const box = byId('ridge');
  const size = { width: box.clientWidth, height: box.clientHeight };
  const { width, height } = size;
  if (!width || !height) return;
  const sun = svg('circle', {
    cx: width * SUN.x,
    cy: height * SUN.y,
    r: Math.min(SUN.largest, height * SUN.radius),
    fill: 'var(--sun)',
  });
  box.replaceChildren(
    svg(
      'svg',
      { viewBox: `0 0 ${width} ${height}` },
      sun,
      hills(FAR_HILLS, size),
      hills(NEAR_HILLS, size),
      figuresFor(width).map(figure => figureOnRidge(figure, size)),
      landUnder(x => ridgeY(x, size), RIDGE_STEP, 'var(--card)', size),
    ),
  );
}

/** Draws the ridge, and again whenever its size changes. */
export function startRidge() {
  new ResizeObserver(drawRidge).observe(byId('ridge'));
  drawRidge();
}
