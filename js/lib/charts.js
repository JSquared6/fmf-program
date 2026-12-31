import { esc } from './dom.js';
import { fmtNum, powerOfTen, safeNum } from './numbers.js';

/* The big charts, as SVG text: bars, a line, and one exercise's history. Colors and line styles come from the style sheet, by
   class name. Sizes are in the SVG's own units; the chart scales to the width of the screen. */

const NOTHING_LOGGED = '<p class="empty p0">Nothing logged in this range yet.</p>';
const LABEL_GAP = 6; // between the bottom edge and the text
const TICK_GAP = 5; // between a tick's text and its line
const TICK_DROP = 4; // moves a tick's text down, so its middle is on the line
const NAME_LIFT = 3; // the name of a reference line stands this much above it
const VALUE_LIFT = 9; // the newest value stands this much above its point

const FRAME = { width: 320, height: 176, left: 40, right: 10, top: 14, bottom: 26 };
const PLOT_WIDTH = FRAME.width - FRAME.left - FRAME.right;
const PLOT_HEIGHT = FRAME.height - FRAME.top - FRAME.bottom;
const RIGHT_EDGE = FRAME.width - FRAME.right;

const WIDEST_BAR = 26;
const THINNEST_BAR = 1.5;
const BAR_SHARE = 0.7; // of the room each bar has
const HEADROOM = 1.08; // so the highest bar doesn't touch the top
const PADDING = 0.15; // above and below a line, as a share of its height
const FLAT_LINE_PADDING = 0.02; // for a line without any height, as a share of its value
const LEAST_PADDING = 0.5;
const MOST_ROUNDED = 0.25; // the corner of a thin bar, as a part of its width
const CLOSE_TOGETHER = 4; // a range this small needs a decimal on its ticks

/** A coordinate as text, short enough to keep the SVG small. */
const at = number => number.toFixed(1);

/** The steps an axis may end on, times a power of ten. */
const ROUND_STEPS = [1, 2, 2.5, 5, 10];

/** The first round number at or above `value`, for the top of an axis. */
function roundTop(value) {
  if (!(value > 0)) return 1;
  const power = powerOfTen(Math.floor(Math.log10(value)));
  const step = ROUND_STEPS.find(candidate => value / power <= candidate);
  return (step ?? ROUND_STEPS[ROUND_STEPS.length - 1]) * power;
}

const THOUSAND = 1000;
const SHORTEN_FROM = 10 * THOUSAND;
const NO_DECIMALS_FROM = 100;

/** A tick of a bar chart: "12k", "1,250" or "2.5". */
function tickText(value) {
  if (value >= SHORTEN_FROM) return `${Math.round(value / THOUSAND)}k`;
  if (value >= NO_DECIMALS_FROM) return Math.round(value).toLocaleString('en-US');
  return String(+value.toFixed(2));
}

/** One line across the chart with its value on the left. */
const gridLine = (y, text) =>
  `<line x1="${FRAME.left}" x2="${RIGHT_EDGE}" y1="${at(y)}" y2="${at(y)}" class="grid"/><text x="${FRAME.left - TICK_GAP}" y="${at(y + TICK_DROP)}" text-anchor="end">${text}</text>`;

/** A dashed line at a goal or a limit. */
const referenceLine = y =>
  `<line x1="${FRAME.left}" x2="${RIGHT_EDGE}" y1="${at(y)}" y2="${at(y)}" class="ref"/>`;

/** The name at the right end of a reference line. */
const referenceName = (y, name) =>
  `<text x="${RIGHT_EDGE}" y="${at(y - NAME_LIFT)}" text-anchor="end" class="band-t">${esc(name)}</text>`;

/** The first, middle and last labels under a chart. */
function bottomLabels(points, xOf) {
  const last = points.length - 1;
  const y = FRAME.height - LABEL_GAP;
  /** One date under the chart. */
  const label = (index, x, anchor) =>
    `<text x="${at(x)}" y="${y}" text-anchor="${anchor}">${esc(points[index].label)}</text>`;
  if (last === 0) return label(0, xOf(0), 'middle');
  const middle = Math.floor(last / 2);
  return (
    label(0, FRAME.left, 'start') +
    (last > 1 ? label(middle, xOf(middle), 'middle') : '') +
    label(last, RIGHT_EDGE, 'end')
  );
}

/** The chart with its frame, and its description for screen readers. */
const chartFigure = (content, description) =>
  `<figure class="chart"><svg viewBox="0 0 ${FRAME.width} ${FRAME.height}" role="img" aria-label="${esc(description)}">${content}</svg></figure>`;

/** An SVG path through points. @param {{ x: number, y: number }[]} points */
export const pathThrough = points =>
  points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${at(x)},${at(y)}`).join('');

/**
 * @typedef {object} ChartOptions
 * @property {number} [ref] a goal or limit, drawn as a dashed line
 * @property {string} [refLabel]
 * @property {string} [unit] with a space in front
 * @property {number} [dp] decimals
 * @property {string} [what] what the bars are, "weeks", for screen readers
 * @property {boolean} [plain] no marks on the line
 */

/**
 * A bar chart. The axis starts at 0.
 * @param {{ v: number|null, label: string, hi?: boolean }[]} points v: null for no bar; hi: drawn brighter
 * @param {ChartOptions} [options]
 */
export function barChart(points, options = {}) {
  const { ref, refLabel, unit = '', dp: decimals = 0, what = 'bars' } = options;
  const values = points.map(point => safeNum(point.v)).filter(value => value != null);
  if (!values.length) return NOTHING_LOGGED;
  const top = roundTop(Math.max(...values, ref || 0) * HEADROOM);
  const room = PLOT_WIDTH / points.length;
  const width = Math.max(THINNEST_BAR, Math.min(WIDEST_BAR, room * BAR_SHARE));
  /** How far down a value is drawn. The axis starts at zero. */
  const yOf = value => FRAME.top + (1 - value / top) * PLOT_HEIGHT;
  /** The middle of a bar. */
  const xOf = index => FRAME.left + room * index + room / 2;

  const bars = points.map(({ v, label, hi: isBright }, i) => {
    const value = safeNum(v);
    if (value == null) return '';
    const height = Math.max(value > 0 ? THINNEST_BAR : 0, yOf(0) - yOf(value));
    const corner = Math.min(2, width * MOST_ROUNDED);
    return `<rect x="${at(xOf(i) - width / 2)}" y="${at(yOf(0) - height)}" width="${at(width)}" height="${at(height)}" rx="${at(corner)}" class="br${isBright ? ' hi' : ''}"><title>${esc(label)}: ${esc(fmtNum(value, decimals))}${esc(unit)}</title></rect>`;
  });
  const grid = [0, top / 2, top].map(value => gridLine(yOf(value), tickText(value)));
  const reference =
    ref == null
      ? ''
      : referenceLine(yOf(ref)) + (refLabel ? referenceName(yOf(ref), refLabel) : '');
  return chartFigure(
    grid.join('') + reference + bars.join('') + bottomLabels(points, xOf),
    `${values.length} of ${points.length} ${what} with data`,
  );
}

/** The lowest and highest value a line chart shows, with some room around the values. */
function paddedRange(values) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const padding =
    (high - low) * PADDING || Math.max(LEAST_PADDING, Math.abs(high) * FLAT_LINE_PADDING);
  return { low: low - padding, high: high + padding };
}

/**
 * A line chart. A point without a value is skipped: the line joins the ones on each side.
 * @param {{ v: number|null, label: string, raw?: number[] }[]} points raw: single measurements, drawn as faint dots
 * @param {ChartOptions} [options]
 */
export function trendChart(points, options = {}) {
  const { ref, refLabel = '', unit = '', dp: decimals = 0, plain: isPlain } = options;
  const known = points
    .map(({ v, label }, index) => ({ index, label, value: safeNum(v) }))
    .filter(({ value }) => value != null);
  if (!known.length) return NOTHING_LOGGED;
  const dots = points.flatMap(({ raw = [] }, index) =>
    raw.filter(value => safeNum(value) != null).map(value => ({ index, value })),
  );
  const shown = [...known, ...dots].map(({ value }) => value);
  const { low, high } = paddedRange(ref == null ? shown : [...shown, ref]);
  const lastIndex = points.length - 1;
  /** How far right a point is drawn. A single point goes in the middle. */
  const xOf = index =>
    lastIndex === 0 ? (FRAME.left + RIGHT_EDGE) / 2 : FRAME.left + (index * PLOT_WIDTH) / lastIndex;
  /** How far down a value is drawn. The axis runs from the lowest to the highest value. */
  const yOf = value => FRAME.top + (1 - (value - low) / (high - low)) * PLOT_HEIGHT;

  const tickDecimals = high - low < CLOSE_TOGETHER ? decimals || 1 : 0;
  const parts = [low, (low + high) / 2, high].map(value =>
    gridLine(yOf(value), esc(fmtNum(value, tickDecimals))),
  );
  if (ref != null) parts.push(referenceLine(yOf(ref)), referenceName(yOf(ref), refLabel));
  for (const { index, value } of dots)
    parts.push(`<circle cx="${at(xOf(index))}" cy="${at(yOf(value))}" r="2.2" class="faint"/>`);
  if (known.length > 1) {
    const path = pathThrough(known.map(({ index, value }) => ({ x: xOf(index), y: yOf(value) })));
    parts.push(`<path d="${path}" class="ln"/>`);
  }
  const last = known[known.length - 1];
  const lastText = fmtNum(last.value, decimals);
  const lastX = xOf(last.index);
  const lastY = yOf(last.value);
  if (!isPlain || known.length === 1)
    parts.push(
      `<circle cx="${at(lastX)}" cy="${at(lastY)}" r="4" class="pt"><title>${esc(last.label)}: ${esc(lastText)}${esc(unit)}</title></circle>`,
    );
  if (!isPlain)
    parts.push(
      `<text x="${at(Math.min(RIGHT_EDGE, lastX))}" y="${at(lastY - VALUE_LIFT)}" text-anchor="end" class="lab">${esc(lastText)}</text>`,
    );
  parts.push(bottomLabels(points, xOf));
  return chartFigure(parts.join(''), `${known.length} points, latest ${lastText}${unit}`);
}

const HISTORY = { width: 320, height: 160, left: 40, right: 12, top: 12, bottom: 26 };
const HISTORY_PADDING = 5; // for a history without any change
const LAST_DOT = 5;
const DOT = 4;

/**
 * One exercise's history: a dot for every day it was logged. The heading above the chart names it.
 * @param {{ y: number, label: string }[]} points
 * @param {string} unit
 */
export function historyChart(points, unit) {
  if (points.length < 2)
    return `<p class="empty">Log this on two different days to see a trend.</p>`;
  const { width, height, left, right, top, bottom } = HISTORY;
  const values = points.map(({ y }) => y);
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const padding = (highest - lowest) * PADDING || HISTORY_PADDING;
  const low = Math.max(0, lowest - padding);
  const high = highest + padding;
  const lastIndex = points.length - 1;
  const [first, last] = [points[0], points[lastIndex]];
  /** How far right a point is drawn. */
  const xOf = index => left + (index * (width - left - right)) / lastIndex;
  /** How far down a value is drawn. */
  const yOf = value => top + (1 - (value - low) / (high - low)) * (height - top - bottom);
  const grid = [low, (low + high) / 2, high].map(value => {
    const tick = Math.round(value);
    return `<line x1="${left}" x2="${width - right}" y1="${yOf(tick)}" y2="${yOf(tick)}" class="grid"/><text x="${left - LABEL_GAP}" y="${yOf(tick) + TICK_DROP}" text-anchor="end">${tick}</text>`;
  });
  const dots = points.map(
    ({ y, label }, i) =>
      `<circle cx="${xOf(i)}" cy="${yOf(y)}" r="${i === lastIndex ? LAST_DOT : DOT}" class="pt"><title>${esc(label)}: ${y} ${unit}</title></circle>`,
  );
  return `<figure class="chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${points.length} days, from ${first.y} to ${last.y} ${unit}">
    ${grid.join('')}
    <path d="${pathThrough(points.map(({ y }, i) => ({ x: xOf(i), y: yOf(y) })))}" class="ln"/>
    ${dots.join('')}
    <text x="${xOf(lastIndex)}" y="${yOf(last.y) - VALUE_LIFT}" text-anchor="end" class="lab">${last.y}</text>
    <text x="${left}" y="${height - LABEL_GAP}">${esc(first.label)}</text><text x="${width - right}" y="${height - LABEL_GAP}" text-anchor="end">${esc(last.label)}</text>
  </svg></figure>`;
}
