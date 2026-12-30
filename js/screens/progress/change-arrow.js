import { fmtNum, safeNum } from '../../lib/numbers.js';

const SMALLEST_SHOWN = 0.05; // rounds to 0.0

/**
 * A change with an arrow, green when it goes the right way: "▼ 1.2 lb".
 * @param {number} change
 * @param {string} unit with a space in front
 * @param {'up'|'down'} good the right way
 */
export function arrow(change, unit, good) {
  if (safeNum(change) == null) return '';
  const size = `${fmtNum(Math.abs(change), 1)}${unit}`;
  if (Math.abs(change) < SMALLEST_SHOWN) return `<span class="chg ">= ${size}</span>`;
  const isDown = change < 0;
  const color = isDown === (good === 'down') ? 'good' : 'warn';
  return `<span class="chg ${color}">${isDown ? '▼' : '▲'} ${size}</span>`;
}
