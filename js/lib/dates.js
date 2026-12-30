export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// A real calendar day (YYYY-MM-DD), no more than a year ahead. Every saved date must pass this.
export function isDay(s) {
  if (
    typeof s !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
    isNaN(Date.parse(s)) ||
    new Date(s).toISOString().slice(0, 10) !== s
  )
    return false;
  const t = new Date();
  t.setFullYear(t.getFullYear() + 1);
  return (
    s <=
    `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
  );
}

// A date typed into a form: blank means today; anything that isn't a real day is refused (null).
export const formDay = v => {
  v = String(v || '').trim();
  return !v ? today() : isDay(v) ? v : null;
};

export const fmtDate = d => {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const [y, m, dd] = d.split('-');
  return new Date(+y, +m - 1, +dd).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const addDays = (d, n) => {
  const [y, m, dd] = d.split('-').map(Number),
    x = new Date(y, m - 1, dd + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export const dayNum = d => {
  const [y, m, dd] = d.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, dd) / 864e5);
};

export const dayGap = (a, b) => dayNum(b) - dayNum(a);

export const mondayOf = d => {
  const [y, m, dd] = d.split('-').map(Number),
    x = new Date(y, m - 1, dd);
  return addDays(d, -((x.getDay() + 6) % 7));
};

export const shortDay = d => {
  const [, m, dd] = d.split('-');
  return new Date(2000, +m - 1, +dd).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export const isWeekday = d => {
  const [y, m, dd] = d.split('-').map(Number),
    w = new Date(y, m - 1, dd).getDay();
  return w > 0 && w < 6;
};

export function* eachDay(from, to) {
  for (let d = from, i = 0; d <= to && i < 4000; d = addDays(d, 1), i++) yield d;
}

/* ---------- the reminder on Train: assessment, backup, weigh-in, most important first (in the app only: no server, no push) ---------- */
export const daysSince = d =>
  isDay(d) ? Math.floor((Date.now() - new Date(d + 'T00:00:00').getTime()) / 864e5) : Infinity;
