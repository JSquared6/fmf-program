import { mmss } from '../lib/time.js';

/* ---------- the engine: a list of segments, timed from stored timestamps ---------- */
// A timer setup, checked: a known mode, durations of 0 s to 24 h, 1–999 rounds (at most 20 sets, ~8,000 segments).
// Text from a custom workout ("EMOM 999999999") or a damaged backup can't freeze the phone building segments.
// Idempotent and keeps key order, so a saved timer reads back exactly as it was.
const CFG_SECS = ['secs', 'cap', 'every', 'work', 'rest', 'between'],
  CFG_COUNT = ['rounds', 'sets', 'reps'];

export function cleanCfg(c) {
  if (!c || typeof c !== 'object' || !['down', 'up', 'every', 'int', 'laps'].includes(c.mode))
    return null;
  const out = {},
    num = v => typeof v === 'number' && isFinite(v);
  for (const k of Object.keys(c)) {
    const v = c[k];
    if (k === 'mode') out.mode = v;
    else if (k === 'label') {
      if (typeof v === 'string') out.label = v;
    } else if (CFG_SECS.includes(k))
      out[k] =
        v == null && k === 'cap' ? null : num(v) ? Math.min(86400, Math.max(0, Math.round(v))) : 0;
    else if (CFG_COUNT.includes(k))
      out[k] = num(v) ? Math.min(k === 'sets' ? 20 : 999, Math.max(1, Math.round(v))) : 1;
  }
  if (out.sets && (out.rounds || 1) * out.sets > 4000)
    out.sets = Math.max(1, Math.floor(4000 / (out.rounds || 1)));
  return out;
}

export function buildSegs(c) {
  const s = [];
  c = cleanCfg(c);
  if (!c) return s;
  if (c.mode === 'down') s.push({ k: 'work', d: c.secs || 0, n: 'Go' });
  else if (c.mode === 'up') s.push({ k: 'up', d: null, n: 'Go', cap: c.cap || null });
  else if (c.mode === 'every')
    for (let i = 0; i < c.rounds; i++)
      s.push({ k: 'work', d: c.every || 0, n: `Round ${i + 1} of ${c.rounds}` });
  else if (c.mode === 'int') {
    const sets = c.sets || 1;
    for (let j = 0; j < sets; j++) {
      for (let i = 0; i < c.rounds; i++) {
        s.push({
          k: 'work',
          d: c.work || 0,
          n: `${sets > 1 ? `Set ${j + 1} · ` : ''}Work ${i + 1} of ${c.rounds}`,
        });
        if (c.rest && i < c.rounds - 1) s.push({ k: 'rest', d: c.rest, n: 'Rest' });
      }
      if (j < sets - 1) s.push({ k: 'rest', d: c.between || 60, n: `Rest before set ${j + 2}` });
    }
  } else if (c.mode === 'laps')
    for (let i = 0; i < c.reps; i++) {
      s.push({ k: 'up', d: null, n: `Rep ${i + 1} of ${c.reps}` });
      if (c.rest && i < c.reps - 1) s.push({ k: 'rest', d: c.rest, n: 'Rest' });
    }
  return s;
}

export function cfgSummary(c) {
  if (c.mode === 'down')
    return `Counts down ${mmss(c.secs)}${c.sides > 1 ? ` · ${c.sides} sides` : ''}`;
  if (c.mode === 'up') return `Stopwatch${c.cap ? ` · beeps at the ${mmss(c.cap)} cap` : ''}`;
  if (c.mode === 'every')
    return `A new round every ${mmss(c.every)}, ${c.rounds} rounds (${mmss(c.every * c.rounds)} total). Beeps at each round.`;
  if (c.mode === 'int')
    return `${c.sets > 1 ? c.sets + ' sets of ' : ''}${c.rounds} × ${mmss(c.work)} work${c.rest ? ` / ${mmss(c.rest)} rest` : ''}${c.sets > 1 ? `, ${mmss(c.between)} between sets` : ''}`;
  if (c.mode === 'laps')
    return `${c.reps} reps. Tap Finish rep at the line to log the time${c.rest ? `, then ${mmss(c.rest)} rest counts down` : ''}.`;
  return '';
}
