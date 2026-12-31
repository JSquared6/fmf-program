import { isDay } from '../lib/dates.js';
import { uid } from '../lib/objects.js';
import { inRange } from '../store/units.js';
import { isIdText } from './checks.js';

// Meals (v1.8.0). No screen shows them since v1.30.0, but they stay in the saved data and in every backup.
// A day is { id, u, date, b, l, n, s, x, t }: breakfast, lunch, dinner, snacks, extras, or one total for the day.
// A meal is [calories, protein, carbs, fat]: each a number inside its limits, or null.
const DAY_PARTS = ['b', 'l', 'n', 's', 't'];
const MEAL_LIMITS = ['cal', 'macro', 'macro', 'macro'];
const LONGEST_NAME = 30;
const MOST_EXTRAS = 100;
const TENTHS = 10;

/** Calories are whole numbers, grams keep one decimal. */
const roundFood = (number, limit) =>
  limit === 'cal' ? Math.round(number) : Math.round(number * TENTHS) / TENTHS;

/** A number from an old meal, or null when it can't be one. */
function cleanFoodNumber(value, limit) {
  if (value === '' || value == null || typeof value === 'object' || typeof value === 'boolean')
    return null;
  const number = +value;
  return isFinite(number) && number >= 0 && inRange(number, limit)
    ? roundFood(number, limit)
    : null;
}

/** An old meal with its damaged numbers taken out, or null when none is left. */
function cleanMeal(saved) {
  if (!Array.isArray(saved)) return null;
  const meal = MEAL_LIMITS.map((limit, i) => cleanFoodNumber(saved[i], limit));
  return meal.some(number => number != null) ? meal : null;
}

/** Named extras of a day, each with real numbers in it. */
const cleanExtras = saved =>
  saved
    .filter(extra => extra && typeof extra === 'object')
    .map(extra => ({
      id: typeof extra.id === 'string' && isIdText(extra.id) ? extra.id : uid(),
      name: typeof extra.name === 'string' ? extra.name.slice(0, LONGEST_NAME) : '',
      v: cleanMeal(extra.v),
    }))
    .filter(extra => extra.v)
    .slice(0, MOST_EXTRAS);

/** One day, or null when nothing real is left in it. Fields go in the order a save writes them. */
function cleanFuelDay(saved) {
  const day = {};
  if (saved.id != null) day.id = saved.id; // a day without an id gets one at the next save
  day.date = saved.date;
  for (const part of DAY_PARTS) {
    const meal = cleanMeal(saved[part]);
    if (meal) day[part] = meal;
  }
  const extras = Array.isArray(saved.x) ? cleanExtras(saved.x) : [];
  if (extras.length) day.x = extras;
  if ('u' in saved) day.u = saved.u;
  return day.x || DAY_PARTS.some(part => day[part]) ? day : null;
}

/** The saved meal days, checked: one per date, the newest wins. A deleted day never comes back. */
export function cleanFuel(savedDays) {
  const byDate = new Map();
  for (const saved of savedDays) {
    if (!saved || typeof saved !== 'object' || saved.del === true || !isDay(saved.date)) continue;
    const day = cleanFuelDay(saved);
    if (!day) continue;
    const earlier = byDate.get(day.date);
    if (!earlier || (+day.u || 0) >= (+earlier.u || 0)) byDate.set(day.date, day);
  }
  return [...byDate.values()];
}
