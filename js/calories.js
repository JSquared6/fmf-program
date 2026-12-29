/* FMF Program · Calories burned in training (v1.8.0). Worked out on screen from the logs, never saved.
   kcal = MET × bodyweight (kg) × hours, rounded to the nearest 10 and always shown as an estimate.
   MET values come from the 2024 Adult Compendium of Physical Activities (code beside each). Rucks use the Pandolf
   load-carriage equation. Shown per workout and per day only, never per exercise. */
'use strict';

const MET = {
  heavy: { met: 6.0, code: '02050' },     // resistance training, power lifting or body building, vigorous
  moderate: { met: 3.5, code: '02054' },  // resistance training, multiple exercises, 8-15 reps
  circuit: { met: 7.5, code: '02040' },   // circuit training incl. kettlebells, minimal rest, vigorous
  sprint: { met: 11.0, code: '02078' },   // shuttle running (sprints, shuttles, intervals: work time only)
  mobility: { met: 2.3, code: '02101' },  // stretching, mild (flows, warm-ups, cool-downs)
  jog: { met: 7.5, code: '12020' },       // jogging, general, self-selected pace (a run with no pace)
};
// Running by speed (mph), Compendium 2024: the row at or below the speed.
const RUN_MET = [[0, 6.0, '12010'], [4, 6.5, '12028'], [4.3, 7.8, '12029'], [5, 8.5, '12030'], [5.5, 9.0, '12045'], [6, 9.3, '12050'], [6.7, 10.5, '12060'],
  [7, 11.0, '12070'], [7.5, 11.8, '12080'], [8, 12.0, '12090'], [8.6, 12.5, '12100'], [9, 13.0, '12110'], [9.3, 14.8, '12115'], [10, 14.8, '12120'],
  [11, 16.8, '12130'], [12, 18.5, '12132'], [13, 19.8, '12134'], [14, 23.0, '12135']];
const runMet = mph => { let m = RUN_MET[0][1]; for (const [s, v] of RUN_MET) if (mph >= s) m = v; return m; };
const SPRINT_REP_S = 15;   // a checked sprint or shuttle rep with no time logged counts as 15 s of work

// What kind of effort a block is, from its type and title (program blocks, On-Ramp blocks and custom workout items).
const HEAVY_RE = /\b(squat|deadlift|bench|press|clean|snatch|jerk|hex bar|1rm|set of 3|strength check|ladder)\b/i;
function blockKind(b) {
  const t = String(b.title || b.name || ''), ty = b.type || '';
  if (/flow|mobility|stretch|warm-?up|cool-?down|prep|walk|strides/i.test(t) || ['mobility_flow', 'warm_up', 'cool_down'].includes(ty)) return 'mobility';
  if (/ruck/i.test(t)) return 'ruck';
  if (/sprint|shuttle|interval|repeat|800s|400s|\b(400|800)m\b/i.test(t)) return 'sprint';
  if (ty === 'run' || /\brun\b|jog/i.test(t)) return 'jog';
  if (ty === 'circuit' || /circuit|grind|gut check|emom|amrap|for time|clock sets|leg blaster|get-ups for time/i.test(t)) return 'circuit';
  if (ty === 'test') return /1rm/i.test(t) ? 'heavy' : null;   // timed tests and max-rep tests: too short to count
  if (HEAVY_RE.test(t)) return 'heavy';
  return 'moderate';
}
// Planned minutes written into a block, e.g. "Hip Flow (10 min)", "Easy Run · 30 min", or a run's distance_or_time.
function plannedMin(b) {
  for (const s of [b.title, b.distance_or_time, b.rounds]) { const m = /(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?\s*min\b/i.exec(String(s || '')); if (m) return +(m[2] || m[1]); }
  return null;
}
const restSec = r => { const m = /(\d+(?:\.\d+)?)\s*(s|sec|min|m)\b/i.exec(String(r || '')); if (!m) return 0; return Math.round(+m[1] * (/^m/i.test(m[2]) ? 60 : 1)); };

// Bodyweight (lb) from the latest weigh-in on or before a day, or null.
function bwOn(day) {
  let best = null;
  for (const x of S.body) if (x.bw && x.date <= day && (!best || x.date > best.date)) best = x;
  return best ? +best.bw : null;
}
// Seconds of work in one block of a logged session: first to last checked set plus the block's rest,
// else the minutes in its title. Sprints count work time only. null when there's nothing to go on.
function blockSeconds(log, key, b, kind) {
  const sets = [];
  if (log) for (const k of Object.keys(log)) if (!k.startsWith('_') && (k === key || k.startsWith(key + ':')) && Array.isArray(log[k])) for (const x of log[k]) if (x && x.ok) sets.push(x);
  if (kind === 'sprint' && sets.length) { const t = sets.reduce((a, x) => a + (+x.t > 0 ? +x.t : SPRINT_REP_S), 0); return t || null; }
  const at = sets.map(x => +x.at).filter(x => x > 0 && isFinite(x)).sort((a, c) => a - c);
  if (at.length >= 2) { const s = (at[at.length - 1] - at[0]) / 1000 + restSec(b.rest); if (s > 0 && s < 4 * 3600) return Math.round(s); }
  const pm = plannedMin(b); if (pm && kind !== 'sprint') return pm * 60;
  return null;
}
const burnKcal = (met, lb, sec) => met * lb * KG * sec / 3600;
// Pandolf (1977): watts for a walk carrying a load. W bodyweight kg, L load kg, V m/s, grade 0, terrain 1.1 (dirt road).
function pandolfKcal(lb, packLb, sec, mi) {
  const W = lb * KG, L = (packLb || 0) * KG, V = mi * 1609.344 / sec, n = 1.1;
  const watts = 1.5 * W + 2.0 * (W + L) * (L / W) ** 2 + n * (W + L) * (1.5 * V * V);
  let kcal = watts * sec / 4184;
  const met = kcal / (W * sec / 3600);   // a sanity clamp against the Compendium's loaded-marching range
  if (met < 4.0) kcal = 4.0 * W * sec / 3600; else if (met > 8.0) kcal = 8.0 * W * sec / 3600;
  return kcal;
}
// The blocks of a program session or a custom workout run, as { key, b }.
function burnBlocks(sid) {
  if (own(SESS, sid)) return dayFor(sid).blocks.map(b => ({ key: b.id || '', b }));
  if (sid.startsWith('u-')) {
    const run = S.runs.find(r => 'u-' + r.id === sid), r = run && routineById(run.rid);
    return r ? r.items.map((it, i) => ({ key: String.fromCharCode(65 + (i % 26)), b: { title: it.name, rest: it.rest } })) : [];
  }
  return [];
}
// One workout: { kcal, sec, blocks } (kcal rounded to 10), { need: 'bw' } with no weigh-in, or null with no times at all.
function workoutBurn(sid, day) {
  const log = own(S.logs, sid) ? S.logs[sid] : null;
  day = day || dayOfSession(S, sid) || today();
  let kcal = 0, sec = 0, n = 0;
  const lb = bwOn(day);
  for (const { key, b } of burnBlocks(sid)) {
    const kind = blockKind(b); if (!kind || (isOptional(b) && !(log && log._bd && log._bd[key]))) continue;   // an optional run counts when it is checked off
    const s = blockSeconds(log, key, b, kind); if (!s) continue;
    n++; sec += s;
    if (lb) kcal += kind === 'ruck' ? burnKcal(6.3, lb, s) : burnKcal(MET[kind].met, lb, s);
  }
  if (!n) return null;
  if (!lb) return { need: 'bw', sec };
  return { kcal: Math.round(kcal / 10) * 10, sec, blocks: n };
}
// A logged run or ruck (Quick log): { kcal } or { need: 'bw' }.
function cardioBurn(c) {
  const lb = bwOn(c.date); if (!lb) return { need: 'bw' };
  const kcal = c.kind === 'ruck' ? pandolfKcal(lb, c.pack, c.sec, c.mi) : burnKcal(runMet(c.mi / (c.sec / 3600)), lb, c.sec);
  return { kcal: Math.round(kcal / 10) * 10, sec: c.sec };
}
// Everything trained on one day: program sessions, custom workouts and logged runs or rucks.
// { kcal, n } when there's something to count, { need: 'bw' } when there's training but no weigh-in, null with no training.
function dayBurn(day) {
  const sids = new Set();
  for (const id of Object.keys(S.done)) if (S.done[id] === day && own(SESS, id)) sids.add(id);
  for (const id of Object.keys(S.logs)) if (dayOfSession(S, id) === day && (own(SESS, id) || id.startsWith('u-'))) sids.add(id);
  let kcal = 0, n = 0, need = false;
  for (const id of sids) { const w = workoutBurn(id, day); if (!w) continue; if (w.need) need = true; else { kcal += w.kcal; n++; } }
  for (const c of S.cardio) if (c.date === day) { const w = cardioBurn(c); if (w.need) need = true; else { kcal += w.kcal; n++; } }
  if (n) return { kcal, n };
  return need ? { need: 'bw' } : null;
}
const fmtKcal = n => `about ${Math.round(n).toLocaleString('en-US')} kcal`;
const fmtMin = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`;
// "About 540 kcal · 58 min, estimated", or the hint to add a weigh-in, or '' when there's nothing to estimate.
function burnLine(w) {
  if (!w) return '';
  if (w.need) return 'Add a weigh-in to see calories burned.';
  return `About ${Math.round(w.kcal).toLocaleString('en-US')} kcal${w.sec ? ` · ${fmtMin(w.sec)}` : ''}, estimated`;
}

// The planned length of a session before it's done: the minutes in a block's title, else rounds or sets × (work + rest).
const WORK_S = 40;   // one set of a lift or one exercise of a superset round, as planned
function blockPlanSec(b, kind) {
  const pm = plannedMin(b); if (pm) return pm * 60;
  const lm = (b.lines || []).reduce((a, l) => { const m = /(\d{1,3})\s*min\b/i.exec(l); return a + (m ? +m[1] : 0); }, 0); if (lm) return lm * 60;
  const dt = String(b.distance_or_time || ''), reps = /(\d+)\s*[×x]\s*/i.exec(dt), mm = /(\d+(?:\.\d+)?)\s*m\b/i.exec(dt), mi = /(\d+(?:\.\d+)?)\s*(?:mi|mile)/i.exec(dt);
  if (mm || mi) { const n = reps ? +reps[1] : 1, work = mm ? +mm[1] / 400 * 100 : +mi[1] * 540; return Math.round(n * work + (n - 1) * restSec(b.rest)); }
  const n = Math.max(1, parseInt(b.rounds || b.sets, 10) || 1), ex = Array.isArray(b.exercises) ? b.exercises.length : 1;
  return n * ((kind === 'sprint' ? SPRINT_REP_S : WORK_S) * ex + restSec(b.rest));
}
// { sec, kcal } for a program session as planned (kcal null without a weigh-in), or null for a session with nothing to count.
function plannedBurn(sid) {
  if (!own(SESS, sid)) return null;
  const lb = bwOn(today()); let sec = 0, kcal = 0;
  for (const b of dayFor(sid).blocks) {
    const kind = blockKind(b); if (!kind || isOptional(b)) continue;
    const s = blockPlanSec(b, kind); sec += s;
    if (lb) kcal += kind === 'ruck' ? burnKcal(6.3, lb, s) : burnKcal(MET[kind].met, lb, s);
  }
  if (!sec) return null;
  return { sec: Math.round(sec / 300) * 300 || 300, kcal: lb ? Math.round(kcal / 10) * 10 : null };
}
const planLine = p => p && p.sec >= 1200 && p.sec <= 7200 ? `About ${fmtMin(p.sec)}${p.kcal ? ` · ${fmtKcal(p.kcal)}, estimated` : ''}` : '';
