import { parseTime } from '../lib/time.js';
import { bookLoad } from '../store/units.js';

export const CB = {
  LB: { M: { dl: 225, kb: 53, bag: 60 }, F: { dl: 155, kb: 35, bag: 40 } },
  BANDS: {
    M: {
      run: [360, 396, 432, 468, 504, 540],
      dl: [30, 25, 20, 16, 12, 8],
      carry: [100, 130, 160, 190, 220, 250],
      pp: [28, 24, 20, 16, 12, 8],
      gu: [28, 24, 20, 16, 12, 8],
      pu: [25, 21, 17, 12, 8, 3],
    },
    F: {
      run: [450, 480, 510, 540, 570, 600],
      dl: [30, 25, 20, 16, 12, 8],
      carry: [125, 160, 195, 230, 265, 300],
      pp: [28, 24, 20, 16, 12, 8],
      gu: [28, 24, 20, 16, 12, 8],
      pu: [12, 10, 8, 5, 3, 1],
    },
  },
  TYPES: { run: 'time', dl: 'reps', carry: 'time', pp: 'reps', gu: 'reps', pu: 'reps' },
  BLOCKS: [
    { at: 0, len: 600, name: 'Warm-up', ev: 'General warm-up and practice reps' },
    { at: 600, len: 300, name: 'Block 1', ev: '800m run' },
    { at: 900, len: 300, name: 'Block 2', ev: 'Hex bar deadlift' },
    { at: 1200, len: 300, name: 'Block 3', ev: 'Carry medley' },
    { at: 1500, len: 300, name: 'Block 4', ev: 'Double-kettlebell push press' },
    { at: 1800, len: 300, name: 'Block 5', ev: 'Sandbag get-ups' },
    { at: 2100, len: 300, name: 'Block 6', ev: 'Pull-ups' },
    { at: 2400, len: 300, name: 'Block 7', ev: '800m run' },
  ],
};

function cbPoints(k, val, br) {
  if (val === null || val === undefined || val === '' || Number.isNaN(val)) return null;
  const t = CB.BANDS[br][k];
  for (let i = 0; i < 6; i++) if (CB.TYPES[k] === 'time' ? val < t[i] : val >= t[i]) return 6 - i;
  return 0;
}

export function cbScore(f, br) {
  const r1 = parseTime(f.r1),
    r2 = parseTime(f.r2);
  const n = v => (v === '' || v == null || isNaN(+v) ? null : Math.max(0, Math.floor(+v)));
  const vals = {
    run: r1 && r2 && !isNaN(r1) && !isNaN(r2) ? r1 + r2 : null,
    dl: n(f.dl),
    carry: parseTime(f.carry),
    pp: n(f.pp),
    gu: n(f.gu),
    pu: n(f.pu),
  };
  const p = {};
  let tot = 0;
  for (const k in CB.TYPES) {
    p[k] = cbPoints(k, vals[k], br);
    if (p[k]) tot += p[k];
  }
  return { p, tot, vals };
}

export function cbLoads(br) {
  const x = CB.LB[br];
  return { dl: bookLoad(x.dl), kb: bookLoad(x.kb), bag: bookLoad(x.bag) };
}
