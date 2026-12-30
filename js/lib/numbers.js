export const r5 = n => Math.round(n / 5) * 5;

export const trimN = n => String(+(+n).toFixed(2));

export const finN = x => (isFinite(x) ? trimN(x) : ''); // a number as text, or blank when it overflowed

// One path for every computed number: a real, finite number, or null (shown as a dash).
export const safeNum = v => (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e12 ? v : null);

export const fmtNum = (v, dp = 0) => {
  v = safeNum(v);
  if (v == null) return '—';
  return dp
    ? (Math.round(v * 10 ** dp) / 10 ** dp).toFixed(dp)
    : Math.round(v).toLocaleString('en-US');
};

export const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
