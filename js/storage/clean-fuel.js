import { isDay } from '../lib/dates.js';
import { uid } from '../lib/objects.js';
import { inRange } from '../store/units.js';

// Calories are whole numbers, grams keep one decimal.
const roundFood = (n, k) => (k === 'cal' ? Math.round(n) : Math.round(n * 10) / 10);

/* Fuel days (v1.8.0). A meal is [cal, p, c, f]: each a number inside its limits, rounded as stored, or null.
   An empty meal is left out of the record. Extras keep a short name (30 characters). One record per day (the newest wins). */
const FUEL_SLOTS = ['b', 'l', 'n', 's'];

function cleanMeal(v) {
  if (!Array.isArray(v)) return null;
  const out = [0, 1, 2, 3].map(i => {
    const n = v[i];
    if (n === '' || n == null || typeof n === 'object' || typeof n === 'boolean') return null;
    const k = i ? 'macro' : 'cal';
    return isFinite(+n) && +n >= 0 && inRange(+n, k) ? roundFood(+n, k) : null;
  });
  return out.some(x => x != null) ? out : null;
}

export function cleanFuel(list) {
  const byDay = new Map();
  for (const r of list) {
    if (!r || typeof r !== 'object' || r.del === true || !isDay(r.date)) continue; // a deleted record never comes back
    const o = {};
    if (r.id != null) o.id = r.id;
    o.date = r.date; // no id yet: the next save gives it one
    for (const k of [...FUEL_SLOTS, 't']) {
      const m = cleanMeal(r[k]);
      if (m) o[k] = m;
    }
    if (Array.isArray(r.x)) {
      const x = r.x
        .filter(e => e && typeof e === 'object')
        .map(e => ({
          id: typeof e.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(e.id) ? e.id : uid(),
          name: typeof e.name === 'string' ? e.name.slice(0, 30) : '',
          v: cleanMeal(e.v),
        }))
        .filter(e => e.v)
        .slice(0, 100);
      if (x.length) o.x = x;
    }
    if ('u' in r) o.u = r.u; // last, the same place a save puts it, so a reload reads back the same record
    if (!o.x && ![...FUEL_SLOTS, 't'].some(k => o[k])) continue; // nothing left in the day: no empty record
    const was = byDay.get(o.date);
    if (!was || (+o.u || 0) >= (+was.u || 0)) byDay.set(o.date, o);
  }
  return [...byDay.values()];
}
