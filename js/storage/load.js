import { isObj } from '../lib/objects.js';
import { DB } from './database.js';
import { MONTH_KEY, joinState } from './months.js';

/** What storage holds now, per key: the JSON last saved for each month, and the size of every entry in characters. */
export const Store = { last: new Map(), size: new Map() };

/**
 * Reads what's saved: `meta` and every month it lists (each the newer of the two copies).
 * @returns {Promise<{ data: object, meta: object, raw: [string, object][], missing: string[] } | null>} null when nothing is
 *   saved in this layout yet; `missing` lists the months that couldn't be read
 */
export async function loadAll() {
  const meta = await DB.get('meta');
  if (!isObj(meta)) return null;
  const listed = Array.isArray(meta.months) ? meta.months : [];
  const keys = listed.filter(key => typeof key === 'string' && MONTH_KEY.test(key));
  const chunks = await Promise.all(keys.map(key => DB.get(key)));
  return {
    data: joinState(meta, chunks.filter(isObj)),
    meta,
    raw: keys.map((key, i) => [key, chunks[i]]),
    missing: keys.filter((key, i) => !isObj(chunks[i])),
  };
}

/** A stored month as JSON, without the time it was saved. */
export function chunkJson(chunk) {
  const { _saved, ...content } = chunk;
  return JSON.stringify(content);
}

/** After a load, remembers what's stored, so the next save writes only what changed. */
export function rememberStored(loaded) {
  Store.last.clear();
  Store.size.clear();
  if (!loaded) return;
  for (const [key, chunk] of loaded.raw) {
    if (!isObj(chunk)) continue;
    const json = chunkJson(chunk);
    Store.last.set(key, json);
    Store.size.set(key, json.length);
  }
  Store.size.set('meta', JSON.stringify(loaded.meta).length);
}

/** The size of everything saved, in characters (about the same as bytes). */
export const dataBytes = () => [...Store.size.values()].reduce((total, size) => total + size, 0);
