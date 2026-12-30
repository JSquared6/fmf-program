// Anything that isn't a sane number of seconds (NaN, Infinity, or more than ~115 days) shows a dash, never "NaN:NaN" or "1e+22:00".
export const mmss = s => {
  if (s == null || !isFinite(s) || Math.abs(s) > 1e7) return '—';
  s = Math.max(0, Math.round(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function parseTime(v, bareSeconds) {
  v = String(v || '').trim();
  if (!v) return null;
  let m = v.match(/^(\d{1,3})[:.](\d{1,2})$/);
  if (m) return +m[1] * 60 + +m[2];
  m = v.match(/^\d{3,4}$/);
  if (m) {
    const n = v.padStart(4, '0');
    return +n.slice(0, 2) * 60 + +n.slice(2);
  }
  m = v.match(/^\d{1,2}$/);
  if (m) return bareSeconds ? +v : +v * 60;
  return NaN;
}

/* ---------- Log a run or ruck: distance and time (and the pack for a ruck), no GPS ---------- */
// "42:30", "1:05:00", "65" (minutes) → seconds, or null.
export function parseDur(v) {
  v = String(v || '').trim();
  if (!v) return null;
  let m = v.match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
  if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  m = v.match(/^(\d{1,3}):(\d{1,2})$/);
  if (m) return +m[1] * 60 + +m[2];
  m = v.match(/^\d{1,3}$/);
  if (m) return +v * 60;
  return null;
}
