import { SCHEMA_VERSION } from '../config.js';
import { hashStr } from '../lib/objects.js';

// The test days that gained the plank block in v1.8.0 (Entry Week Tuesday and every Transition and Final Week Tuesday).
const PLANK_DAYS = [
  'entry-0-1',
  'c1-7-1',
  'c2-4-1',
  'c3-7-1',
  'c4-11-1',
  'c5-4-1',
  'c6-6-1',
  'c7-5-1',
];

// Merge saved or imported data over a blank state. Anything of the wrong type falls back to the default,
// so a damaged backup or an old save can't crash the app.
// Each step upgrades saved data by one version. Steps only add or reshape fields; they never drop logs, tests, or PRs.
const MIGRATIONS = {
  // v1 (first release) → v2: adds units, the welcome flag, and backup tracking. Anyone with data skips the welcome screen.
  1: d => {
    d.settings = Object.assign({ units: 'lb' }, d.settings || {});
    const hasData =
      (d.done && Object.keys(d.done).length) ||
      (d.tests || []).length ||
      (d.logs && Object.keys(d.logs).length);
    if (hasData) d.settings.welcomed = true;
    delete d.v;
    d.schemaVersion = 2;
    return d;
  },
  // v2 → v3 (app 1.6.0): first-run guide, profile, tips and reminders. People already set up don't see the guide again.
  2: d => {
    d.settings = d.settings && typeof d.settings === 'object' ? d.settings : {};
    if (d.settings.welcomed) {
      d.settings.guideSeen = true;
      if (!d.settings.start) d.settings.start = 'free';
    }
    d.schemaVersion = 3;
    return d;
  },
  // v3 → v4 (app 1.7.0): every record gets a permanent id and a last-changed time u (ms). People already set up have seen
  // the opening animation, and come from 1.6.3 for the "What's new" list. (The move into month chunks happens in startup.)
  3: d => {
    const obj = v => v && typeof v === 'object' && !Array.isArray(v);
    d.settings = obj(d.settings) ? d.settings : {};
    if (d.settings.welcomed || d.settings.guideSeen) {
      if (!d.settings.lastSeenVersion) d.settings.lastSeenVersion = '1.6.3';
      d.settings.splashSeen = true;
    }
    const now = Date.now(),
      t = v => typeof v === 'number' && v >= 1 && v < 8.64e15;
    // A record without an id gets one made from its contents, so the same old record always gets the same id
    // (a backup imported twice, or merged with this phone, never doubles it). Identical records are told apart by count.
    for (const k of ['food', 'body', 'extra', 'runs', 'tests', 'combine', 'routines'])
      if (Array.isArray(d[k])) {
        const n = new Map();
        for (const x of d[k])
          if (obj(x)) {
            if (!x.id) {
              const j = JSON.stringify(x),
                c = (n.get(j) || 0) + 1;
              n.set(j, c);
              x.id = 'm' + hashStr(k + j).toString(36) + (c > 1 ? '-' + c : '');
            }
            if (!t(x.u)) x.u = t(x.ts) ? x.ts : now;
          }
      }
    if (obj(d.logs)) for (const o of Object.values(d.logs)) if (obj(o) && !t(o._u)) o._u = now;
    d.schemaVersion = 4;
    return d;
  },
  // v4 → v5 (app 1.8.0): the free-form food list becomes one Fuel record per day. Each old entry becomes a named extra
  // on its day (its label, or "Entry"), so every day's totals stay exactly the same. Built entry by entry: a bad entry is
  // skipped, never the whole list. The day's id comes from its date, so importing the same old backup twice never doubles it.
  4: d => {
    const days = new Map();
    for (const f of Array.isArray(d.food) ? d.food : []) {
      try {
        if (
          !f ||
          typeof f !== 'object' ||
          typeof f.date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(f.date)
        )
          continue;
        const v = ['cal', 'p', 'c', 'f'].map(k =>
          f[k] === '' || f[k] == null || !isFinite(+f[k]) ? null : +f[k],
        );
        if (v.every(x => x == null)) continue;
        let day = days.get(f.date);
        if (!day) {
          day = { id: 'fd' + f.date.replace(/-/g, ''), date: f.date, x: [] };
          days.set(f.date, day);
        }
        const u = typeof f.u === 'number' && isFinite(f.u) && f.u >= 1 ? f.u : null;
        if (u && !(day.u >= u)) day.u = u;
        const id =
          typeof f.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(f.id)
            ? f.id
            : 'm' + hashStr('food' + JSON.stringify(f)).toString(36);
        day.x.push({
          id,
          name:
            typeof f.label === 'string' && f.label.trim() ? f.label.trim().slice(0, 30) : 'Entry',
          v,
        });
      } catch (e) {}
    }
    const old = Array.isArray(d.fuel) ? d.fuel : [];
    d.fuel = [...old, ...[...days.values()].filter(x => !old.some(o => o && o.id === x.id))];
    delete d.food;
    // The book added a plank test after the sit-ups on 8 test days, so every block from D on moved down one letter.
    // Anything logged against those blocks moves with them.
    if (d.logs && typeof d.logs === 'object')
      for (const sid of PLANK_DAYS) {
        const o = Object.prototype.hasOwnProperty.call(d.logs, sid) ? d.logs[sid] : null;
        if (!o || typeof o !== 'object') continue;
        const mv = k => {
          const m = /^([D-Y])((:.*)?)$/.exec(k);
          return m ? String.fromCharCode(m[1].charCodeAt(0) + 1) + m[2] : k;
        };
        const nx = {};
        for (const k of Object.keys(o)) nx[k.startsWith('_') ? k : mv(k)] = o[k];
        if (o._names && typeof o._names === 'object') {
          nx._names = {};
          for (const k of Object.keys(o._names)) nx._names[mv(k)] = o._names[k];
        }
        d.logs[sid] = nx;
      }
    d.schemaVersion = 5;
    return d;
  },
  // v5 → v6 (app 1.9.0): Progress focus metrics and order (settings.dash), where people were (settings.ui), and blocks
  // marked done in a session (logs[id]._bd). All new, all optional: hydrate() fills the defaults.
  5: d => {
    d.schemaVersion = 6;
    return d;
  },
};

// A saved schema number, read safely (a crafted file can put an object here that can't become a number).
export const schemaOf = v => (typeof v === 'number' || typeof v === 'string' ? +v || 0 : 0);

export function migrate(d) {
  let v = +d.schemaVersion || +d.v || 1;
  while (v < SCHEMA_VERSION && MIGRATIONS[v]) {
    try {
      d = MIGRATIONS[v](d) || d;
    } catch (e) {}
    v++;
    d.schemaVersion = v;
  }
  return d;
}
