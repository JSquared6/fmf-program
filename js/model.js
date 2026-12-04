/* FMF Program · The program as tracks, weeks, and sessions, plus the user's test numbers. */
'use strict';

/* ======================= PROGRAM MODEL ======================= */
const COLORS = { onramp: '#5D4037', entry: '#8C7A4B', c1: '#C62828', c2: '#E07A2F', c3: '#C9A227', c4: '#2E7D32', c5: '#00838F', c6: '#1565C0', c7: '#6A1B9A', gut: '#2B2B2B', hotel: '#AD1457', wod: '#283593' };
const SHORTDAY = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };
const TRACKS = [];
const SESS = {};      // id -> session
const MAIN = [];      // ordered ids: entry + cycles
function buildModel() {
  const add = (key, name, short, objective, weeks) => {
    const t = { key, name, short, objective, color: COLORS[key], weeks: [], ids: [] };
    let n = 0;
    weeks.forEach((w, wi) => {
      const wk = { label: w.label, type: w.type, running: w.running, notes: w.notes || [], weekend: w.weekend || [], ids: [] };
      (w.days || []).forEach((d, di) => {
        const id = `${key}-${wi}-${di}`; n++;
        SESS[id] = { id, track: key, wi, di, n, day: d, week: wk };
        wk.ids.push(id); t.ids.push(id);
      });
      t.weeks.push(wk);
    });
    TRACKS.push(t);
    if (key !== 'onramp') MAIN.push(...t.ids);
  };
  add('onramp', 'On-Ramp', 'Optional', TY.onramp.intro ? TY.onramp.intro.split('\n')[0] : 'An optional 8-week build before the Entry Week.', TY.onramp.weeks.map(w => ({ ...w, label: w.label })));
  add('entry', 'Entry Week', 'Start here', 'Test everything and learn the flows. Your numbers set every load that follows.', [{ ...TY.entry, label: 'Entry Week' }]);
  TY.cycles.forEach(c => add('c' + c.number, c.name, 'Cycle ' + c.number, c.objective, c.weeks));
}
const trackOf = k => TRACKS.find(t => t.key === k);
const isDone = id => !!S.done[id];
function nextMain() { return MAIN.find(id => !isDone(id)) || null; }
function pickup() {
  const or = trackOf('onramp');
  const orDone = or.ids.filter(isDone).length, mainDone = MAIN.filter(isDone).length;
  if (orDone && orDone < or.ids.length && !mainDone) return or.ids.find(id => !isDone(id));
  return nextMain();
}
function seqOf(id) { return SESS[id].track === 'onramp' ? trackOf('onramp').ids : MAIN; }
/* ======================= USER NUMBERS ======================= */
const TESTS = {
  squat: { label: 'Back Squat 1RM', unit: 'lb', kind: 'lift', tgt: { M: 1.5, F: 1.0 } },
  bench: { label: 'Bench Press 1RM', unit: 'lb', kind: 'lift', tgt: { M: 1.2, F: 0.7 } },
  hex: { label: 'Hex Bar Deadlift 1RM', unit: 'lb', kind: 'lift', tgt: { M: 2.0, F: 1.4 } },
  ohp: { label: 'Overhead Press 1RM', unit: 'lb', kind: 'lift' },
  two: { label: '2-Mile Run', unit: 'time', lower: true, tgtTxt: { M: 'Target 13:25 · minimum 19:45', F: 'Target 15:30 · minimum 25:23' }, tgtVal: { M: 805, F: 930 } },
  pushups: { label: '2-Min Push-Ups', unit: 'reps', tgtTxt: { M: 'Target 80–100 · minimum 40–50', F: 'Target 80–100 · minimum 40–50' }, tgtVal: { M: 80, F: 80 } },
  situps: { label: '2-Min Sit-Ups', unit: 'reps', tgtTxt: { M: 'Target 80–100 · minimum 50', F: 'Target 80–100 · minimum 50' }, tgtVal: { M: 80, F: 80 } },
  pullups: { label: 'Strict Pull-Ups', unit: 'reps', tgtTxt: { M: 'Target 15–20 · minimum 6–10', F: 'Target 15–20 · minimum 6–10' }, tgtVal: { M: 15, F: 15 } },
  run400: { label: '400m Run', unit: 'time', lower: true, tgtTxt: { M: 'Target 1:01 · solid 1:12', F: 'Target 1:08 · solid 1:20' }, tgtVal: { M: 61, F: 68 } },
  broad: { label: 'Broad Jump', unit: 'in', tgtTxt: { M: 'Target 8 ft 2 in · average 7 ft 3 in', F: 'Target 6 ft 6 in · average 5 ft 7 in' }, tgtVal: { M: 98, F: 78 } },
  snatch: { label: '10-Min Snatch Test', unit: 'reps', tgtTxt: { M: '150+ operator standard · 100–149 solid', F: '150+ operator standard · 100–149 solid' }, tgtVal: { M: 150, F: 150 } },
  ruck: { label: '4-Mile Ruck Test', unit: 'time', lower: true, tgtTxt: { M: 'Under 44:00 strong · about 52:00 solid', F: 'Under 44:00 strong · about 52:00 solid' }, tgtVal: { M: 2640, F: 2640 } },
};
const latest = type => S.tests.filter(t => t.type === type).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.ts - a.ts)[0];
const bw = () => { const b = [...S.body].filter(x => x.bw).sort((a, b) => b.date.localeCompare(a.date))[0]; return b ? +b.bw : null; };
const lastCombine = () => [...S.combine].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
function fmtVal(type, v) {
  const t = TESTS[type]; if (v == null || v === '') return '—';
  if (t.unit === 'time') return mmss(v);
  if (t.unit === 'in') return `${Math.floor(v / 12)} ft ${Math.round(v % 12)} in`;
  if (t.unit === 'lb') return fmtW(v);
  if (t.unit === 'in' && isKg()) return `${Math.round(v * 2.54)} cm`;
  return `${v}`;
}
function oneRM(lift) { const t = latest(lift); return t ? +t.value : null; }
function pullMax() {
  const c = lastCombine(); const a = c && c.fields && c.fields.pu !== '' ? +c.fields.pu : null;
  const t = latest('pullups'); const b = t ? +t.value : null;
  if (a == null) return b; if (b == null) return a;
  return (c.date || '') >= (t.date || '') ? a : b;
}
function paces() {
  const t = latest('two'); if (!t) return null;
  const cur = t.value / 2;
  return { cur, mile: cur - 15, m800: cur - 25, thrLo: cur + 15, thrHi: cur + 30 };
}
function combinePace() {
  const c = lastCombine(); if (!c) return null;
  const a = parseTime(c.fields.r1), b = parseTime(c.fields.r2);
  if (!a || !b || isNaN(a) || isNaN(b)) return null; return (a + b) / 2;
}
function ruckPace() { const t = latest('ruck'); if (!t) return null; return Math.max(660, t.value / 4 - 30); }
