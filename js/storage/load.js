import { isObj } from '../lib/objects.js';
import { DB } from './database.js';
import { MONTH_KEY, joinState } from './months.js';

export const Store = { last: new Map(), size: new Map() }; // per key: the JSON last saved (chunks), and its size

// What's saved now: `meta` and every month it lists (each key the newer of IndexedDB and localStorage).
// null when nothing is saved in this layout yet. missing lists months that couldn't be read.
export async function loadAll() {
  const meta = await DB.get('meta');
  if (!isObj(meta)) return null;
  const keys = (Array.isArray(meta.months) ? meta.months : []).filter(
    k => typeof k === 'string' && MONTH_KEY.test(k),
  );
  const got = await Promise.all(keys.map(k => DB.get(k)));
  return {
    data: joinState(meta, got.filter(isObj)),
    meta,
    raw: keys.map((k, i) => [k, got[i]]),
    missing: keys.filter((k, i) => !isObj(got[i])),
  };
}

// After a load, remember what's stored, so the next save writes only what changed.
export function rememberStored(r) {
  Store.last.clear();
  Store.size.clear();
  if (!r) return;
  for (const [k, c] of r.raw)
    if (isObj(c)) {
      const { _saved, ...rest } = c;
      const j = JSON.stringify(rest);
      Store.last.set(k, j);
      Store.size.set(k, j.length);
    }
  Store.size.set('meta', JSON.stringify(r.meta).length);
}

export const dataBytes = () => [...Store.size.values()].reduce((a, n) => a + n, 0);
