export const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k); // own keys only: never "__proto__" or "toString"

export const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

export const badKey = k => k === '__proto__' || k === 'constructor' || k === 'prototype';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// A short, stable number for a piece of text (FNV-1a, 32 bits).
export function hashStr(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
