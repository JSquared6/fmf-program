import { trimN } from '../../lib/numbers.js';
import { SECONDS_PER_MINUTE, parseTime } from '../../lib/time.js';
import { TESTS, testValue } from '../../program/standards.js';
import { CM_PER_INCH, fromW, isKg, showW, weightUnit } from '../../store/units.js';

/* A test result as the text of its boxes, and back. Times and feet take two boxes: number pads have no colon. */

const INCHES_PER_FOOT = 12;
const MOST_SECONDS = 59;

/** The boxes a test needs, by name. */
export function testParts(type) {
  const { unit } = TESTS[type];
  if (unit === 'time') return ['min', 'sec'];
  if (unit === 'in') return isKg() ? ['cm'] : ['ft', 'in'];
  return [unit === 'lb' ? weightUnit() : 'reps'];
}

/** A saved result as the text of its boxes. An estimated one-rep max shows the set of 3 it came from. */
export function testShown({ type, value, from3 }) {
  const { unit } = TESTS[type];
  const number = +value;
  if (unit === 'time') {
    const seconds = String(number % SECONDS_PER_MINUTE).padStart(2, '0');
    return [String(Math.floor(number / SECONDS_PER_MINUTE)), seconds];
  }
  if (unit === 'in')
    return isKg()
      ? [String(Math.round(number * CM_PER_INCH))]
      : [String(Math.floor(number / INCHES_PER_FOOT)), trimN(number % INCHES_PER_FOOT)];
  return [unit === 'lb' ? showW(+from3 > 0 ? from3 : number) : String(number)];
}

/** Minutes and seconds, or "13:05" typed in the first box. More than 59 seconds is a mistake. */
/** @param {string[]} texts @param {number[]} numbers */
function readTime(texts, [minutes, seconds]) {
  if (texts[0].includes(':')) return parseTime(texts[0]) ?? NaN;
  return minutes && seconds > MOST_SECONDS ? NaN : minutes * SECONDS_PER_MINUTE + seconds;
}

/** Feet and inches, or centimetres. 12 inches or more beside feet is a mistake. @param {number[]} numbers */
function readLength([first, inches]) {
  if (isKg()) return first / CM_PER_INCH;
  return inches >= INCHES_PER_FOOT && first ? NaN : first * INCHES_PER_FOOT + inches;
}

/** What is typed in a test's boxes, in the test's own unit: null when they are empty, NaN when it can't be a result. */
export function testRead(box) {
  const { unit } = TESTS[box.dataset.type];
  const inputs = [...box.querySelectorAll('[data-tp]')];
  const texts = inputs.map(input => input.value.trim().replace(',', '.'));
  if (texts.every(text => !text)) return null;
  const numbers = texts.map(text => {
    if (text === '') return 0;
    return /^\d+(\.\d+)?$/.test(text) ? +text : NaN;
  });
  let [value] = numbers;
  if (unit === 'time') value = readTime(texts, numbers);
  else if (unit === 'in') value = readLength(numbers);
  else if (unit === 'lb') value = +fromW(value);
  return testValue(unit, value) ?? NaN;
}
