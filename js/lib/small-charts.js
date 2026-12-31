import { pathThrough } from './charts.js';
import { esc } from './dom.js';
import { safeNum } from './numbers.js';

/* The small charts on the Progress tiles: no axes and no labels, because the tile says the number. */

const WIDTH = 120;
const HEIGHT = 44;
const MARGIN_X = 4;
const MARGIN_Y = 6;
const TOP_GAP = 4; // above the highest bar
const THINNEST_BAR = 1.5;
const BAR_SHARE = 0.66; // of the room each bar has

/** The frame of a small chart. It has no description: the number next to it says the same. */
const sparkSvg = content =>
  `<svg class="spark" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">${content}</svg>`;

/** A line with a dot on its newest value. Empty without values; a missing one is skipped. @param {(number|null)[]} values */
export function sparkLine(values) {
  const known = values
    .map((value, index) => ({ index, value: safeNum(value) }))
    .filter(({ value }) => value != null);
  if (!known.length) return '';
  const lastIndex = values.length - 1;
  const low = Math.min(...known.map(({ value }) => value));
  const high = Math.max(...known.map(({ value }) => value));
  const points = known.map(({ index, value }) => ({
    x: lastIndex === 0 ? WIDTH / 2 : MARGIN_X + (index * (WIDTH - 2 * MARGIN_X)) / lastIndex,
    y: MARGIN_Y + (1 - (value - low) / (high - low || 1)) * (HEIGHT - 2 * MARGIN_Y),
  }));
  const last = points[points.length - 1];
  const line = points.length > 1 ? `<path d="${pathThrough(points)}" class="ln"/>` : '';
  return sparkSvg(
    `${line}<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.5" class="pt"/>`,
  );
}

/** Bars from 0. Empty without values. @param {(number|null)[]} values */
export function sparkBars(values) {
  const numbers = values.map(safeNum);
  const known = numbers.filter(value => value != null);
  if (!known.length) return '';
  const top = Math.max(...known) || 1;
  const room = WIDTH / values.length;
  const width = Math.max(THINNEST_BAR, room * BAR_SHARE);
  const bars = numbers.map((value, i) => {
    if (value == null) return '';
    const y = HEIGHT - (value / top) * (HEIGHT - TOP_GAP);
    const x = room * i + (room - width) / 2;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${(HEIGHT - y).toFixed(1)}" class="br"/>`;
  });
  return sparkSvg(bars.join(''));
}

const RING_RADIUS = 26;
const FULL_PERCENT = 100;

/** A ring for "% done". @param {number} percent 0 to 100 @param {string} label for screen readers */
export function ring(percent, label) {
  const share = Math.max(0, Math.min(FULL_PERCENT, safeNum(percent) || 0));
  const around = 2 * Math.PI * RING_RADIUS;
  const filled = (around * share) / FULL_PERCENT;
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${esc(label)}"><circle cx="32" cy="32" r="${RING_RADIUS}" class="rg-bg"/><circle cx="32" cy="32" r="${RING_RADIUS}" class="rg" stroke-dasharray="${filled.toFixed(1)} ${around.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${Math.round(share)}%</text></svg>`;
}
