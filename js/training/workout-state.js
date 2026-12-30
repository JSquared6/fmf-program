import { own } from '../lib/objects.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';

/* ---------- typed but not checked off (v1.32.0) ----------
   Only checked sets count as sets and records, so a number typed without its ✓ is asked about before the block or the workout ends.
   leftOut: the sets they said not to count, so they aren't asked about twice. Typing in one again takes it off the list. */
export const leftOut = new Set();

/** The barbell lifts already asked for a weight: each is asked once, and a second tap checks the set without one (v1.32.0). */
export const weightAsked = new Set();

// Earliest checked set in this session: when the workout started.
export function sessStart(id) {
  const o = own(state.logs, id) ? state.logs[id] : null;
  let t = 0;
  if (o)
    for (const k of Object.keys(o))
      if (!k.startsWith('_') && Array.isArray(o[k]))
        for (const x of o[k]) if (x && +x.at > 0 && (!t || +x.at < t)) t = +x.at;
  const u = state.settings.ui.sess; // Start tapped before the first set
  if (u && u.id === id && u.at && (!t || (u.at < t && t - u.at < 6 * 36e5))) t = u.at;
  return t;
}

/* ---------- the one big button (v1.17.0): Start workout → Next block → Finish workout ----------
   Where they are (the block left open, when they started) is kept in settings.ui.sess, so a reload or a trip to another tab comes back to it. */
export const sessUi = id => {
  const u = state.settings.ui.sess;
  return u && u.id === id ? u : null;
};

export const sessStarted = id => !!sessUi(id) || own(state.logs, id);

export function sessMark(id, bk) {
  const u =
    sessUi(id) || (state.settings.ui.sess = own(state.logs, id) ? { id } : { id, at: Date.now() });
  if (bk) u.bk = bk;
  else delete u.bk;
  save();
}

export const isOptional = b => /^Optional\b/.test((b && b.title) || '');

// A result belongs to one time through the program: after a reset it stays in the history, and the box is empty again.
export const letGo = ok => {
  for (const x of [...state.tests, ...state.combine])
    if (x.sid && ok(x.sid)) {
      delete x.sid;
      delete x.linked;
    }
};

// Undoing a finished session clears its block ticks and its clock. Checked sets and typed numbers stay in the log.
export function clearProgress(id) {
  const o = own(state.logs, id) ? state.logs[id] : null;
  if (o) {
    delete o._bd;
    if (!Object.keys(o).some(k => !k.startsWith('_'))) delete state.logs[id];
  }
  // a fresh start asks again
  for (const asked of [leftOut, weightAsked])
    asked.forEach(key => {
      if (key.startsWith(id + '|')) asked.delete(key);
    });
  letGo(x => x === id);
  delete state.settings.feel[id];
  if (sessUi(id)) delete state.settings.ui.sess;
}

export const clearAllDone = () => {
  leftOut.clear();
  weightAsked.clear();
  const u = state.settings.ui.sess;
  new Set([...Object.keys(state.done), ...(u ? [u.id] : [])]).forEach(clearProgress);
  letGo(() => true);
  state.done = {};
  state.settings.feel = {};
  state.settings.from = '';
};

export function lastTime(name, notSid, F = ['w', 'r']) {
  let best = null;
  // only the fields the movement still logs: an old carry's time doesn't show beside its weight
  const tracked = sets =>
    sets.filter(x => x && F.some(f => x[f])).map(x => Object.fromEntries(F.map(f => [f, x[f]])));
  Object.entries(state.logs).forEach(([sid, o]) => {
    if (sid === notSid || !o._names) return;
    Object.entries(o._names).forEach(([key, n]) => {
      if (n !== name) return;
      const sets = tracked(o[key] || []);
      if (sets.length && (!best || (o._date || '') > best.date))
        best = { date: o._date || '', sets };
    });
  });
  state.extra.forEach(e => {
    if (e.name !== name || !Array.isArray(e.sets)) return;
    const sets = tracked(e.sets);
    if (sets.length && (!best || e.date > best.date)) best = { date: e.date, sets };
  });
  return best;
}

// Volume and sets checked in one session's logs.
export function sessVolume(sid) {
  const o = own(state.logs, sid) ? state.logs[sid] : null;
  let vol = 0,
    sets = 0;
  if (o)
    for (const k of Object.keys(o))
      if (!k.startsWith('_') && Array.isArray(o[k]))
        for (const x of o[k])
          if (x && x.ok) {
            sets++;
            vol += Math.max(0, +x.w || 0) * Math.max(0, +x.r || 0);
          }
  return { vol: Math.round(vol), sets };
}
