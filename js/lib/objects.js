/** True when `object` itself (not its prototype) has `key`: never "__proto__" or "toString". */
export const own = (object, key) =>
  object != null && Object.prototype.hasOwnProperty.call(object, key);

/** True for a plain object: not null, not a list. */
export const isObj = value => !!value && typeof value === 'object' && !Array.isArray(value);

/** True for keys that could tamper with every object if they came from a crafted backup file. */
export const badKey = key => key === '__proto__' || key === 'constructor' || key === 'prototype';

const BASE_36 = 36; // ids use the digits 0-9 and the letters a-z
const RANDOM_ID_CHARS = 4;

/** A new id for a record: the time plus four random characters, for example "m1x2y3z4ab12". */
export function uid() {
  const randomPart = Math.random()
    .toString(BASE_36)
    .slice(2, 2 + RANDOM_ID_CHARS);
  return Date.now().toString(BASE_36) + randomPart;
}

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** A short, stable number for a piece of text (the FNV-1a hash, 32 bits). */
export function hashStr(text) {
  let hash = FNV_OFFSET_BASIS;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}
