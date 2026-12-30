/* FMF Program · Config, helpers, and storage (IndexedDB with a localStorage mirror). */
'use strict';

/* ======================= CONFIG ======================= */
// The book ships inside the app. Each file is saved on the phone the first time it's opened.
const BOOK_FILES = { pdf: 'book/FMF-Program.pdf', epub: 'book/FMF-Program.epub' };
// The companion app, on its own address. It opens in a new window and offers its own install steps there.
const CALORIE_APP = 'https://jsquared6.github.io/calorie-counter/';
const APP_VERSION = '1.31.0';
const SCHEMA_VERSION = 6; // bump when the saved data shape changes, and add a step to MIGRATIONS
/* ======================= HELPERS ======================= */
const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k); // own keys only: never "__proto__" or "toString"
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const r5 = n => Math.round(n / 5) * 5;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Anything that isn't a sane number of seconds (NaN, Infinity, or more than ~115 days) shows a dash, never "NaN:NaN" or "1e+22:00".
const mmss = s => {
  if (s == null || !isFinite(s) || Math.abs(s) > 1e7) return '—';
  s = Math.max(0, Math.round(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
function parseTime(v, bareSeconds) {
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
// A real calendar day (YYYY-MM-DD), no more than a year ahead. Every saved date must pass this.
function isDay(s) {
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
const formDay = v => {
  v = String(v || '').trim();
  return !v ? today() : isDay(v) ? v : null;
};
const fmtDate = d => {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const [y, m, dd] = d.split('-');
  return new Date(+y, +m - 1, +dd).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};
// Bar widths come from data attributes and are applied through the CSSOM, so the CSP needs no inline styles.
// Only 0–100 is accepted as a width.
function paint(root = document) {
  root.querySelectorAll('[data-pct]').forEach(el => {
    const n = +el.dataset.pct;
    el.style.width = (isFinite(n) ? Math.max(0, Math.min(100, n)) : 0) + '%';
  });
  root.querySelectorAll('[data-left]').forEach(el => {
    const n = +el.dataset.left;
    el.style.left = (isFinite(n) ? Math.max(0, Math.min(100, n)) : 0) + '%';
  });
  root.querySelectorAll('[data-cols]').forEach(el => {
    const n = +el.dataset.cols;
    if (Number.isInteger(n) && n > 0 && n < 10) el.style.setProperty('--cols', n);
  });
}
// Big screens scale the page up (CSS zoom). Browsers differ on whether measured positions include that scale,
// so measure it: how many screen pixels one CSS pixel of a fixed element really takes. 1 almost everywhere.
function cssScale() {
  const p = document.createElement('div');
  p.className = 'scale-probe';
  document.body.appendChild(p);
  const k = p.getBoundingClientRect().left / 100;
  p.remove();
  return k > 0 && isFinite(k) ? k : 1;
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
function confirmTap(btn, label, fn) {
  if (btn.dataset.armed) {
    delete btn.dataset.armed;
    fn();
    return;
  }
  const old = btn.textContent;
  btn.dataset.armed = '1';
  btn.textContent = label;
  setTimeout(() => {
    if (btn.isConnected && btn.dataset.armed) {
      delete btn.dataset.armed;
      btn.textContent = old;
    }
  }, 3000);
}
/* ======================= STORAGE (IndexedDB, localStorage fallback) ======================= */
const DB = {
  db: null,
  // IndexedDB can be missing or blocked (private browsing, locked-down profiles). The app then runs on the localStorage mirror.
  open() {
    return new Promise(res => {
      const done = () => res();
      const guard = setTimeout(done, 2500); // never hang start-up on a stuck open
      try {
        if (!window.indexedDB) {
          clearTimeout(guard);
          return done();
        }
        const rq = indexedDB.open('fmf-program', 1);
        rq.onupgradeneeded = () => {
          try {
            rq.result.createObjectStore('kv');
          } catch (e) {}
        };
        rq.onsuccess = () => {
          clearTimeout(guard);
          DB.db = rq.result;
          DB.db.onversionchange = () => {
            try {
              DB.db.close();
            } catch (e) {}
            DB.db = null;
          };
          done();
        };
        rq.onerror = rq.onblocked = () => {
          clearTimeout(guard);
          DB.db = null;
          done();
        };
      } catch (e) {
        clearTimeout(guard);
        done();
      }
    });
  },
  // Reads IndexedDB and the localStorage mirror and returns whichever copy was saved last.
  get(k) {
    let ls = null;
    try {
      ls = JSON.parse(localStorage.getItem('fmf-' + k));
    } catch (e) {
      ls = null;
    }
    return new Promise(res => {
      if (!DB.db) {
        res(ls);
        return;
      }
      const pick = idb =>
        res(!idb ? ls : !ls ? idb : (ls._saved || 0) > (idb._saved || 0) ? ls : idb);
      try {
        const rq = DB.db.transaction('kv').objectStore('kv').get(k);
        rq.onsuccess = () => pick(rq.result ?? null);
        rq.onerror = () => pick(null);
      } catch (e) {
        pick(null);
      }
    });
  },
  // Writes both copies. Each write is all-or-nothing (a localStorage item or one IndexedDB transaction), so a failed
  // write leaves the last good copy in place instead of half-written data. Resolves true once at least one store holds it.
  // Trouble is reported to saveTrouble(), which tells the user in plain words and offers a backup.
  set(k, v) {
    let lsOk = true,
      lsErr = null,
      json = '';
    try {
      json = JSON.stringify(v);
      localStorage.setItem('fmf-' + k, json);
    } catch (e) {
      lsOk = false;
      lsErr = e;
    }
    if (!DB.db) {
      saveTrouble(lsOk, lsErr, null);
      return Promise.resolve(lsOk);
    }
    return new Promise(res => {
      let settled = false;
      const end = (ok, err) => {
        if (settled) return;
        settled = true;
        saveTrouble(ok, lsErr, err);
        res(ok);
      };
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(json || JSON.stringify(v)), k);
        tx.oncomplete = () => end(true, null);
        tx.onerror = tx.onabort = () => end(lsOk, tx.error || new Error('write failed'));
      } catch (e) {
        end(lsOk, e);
      }
    });
  },
  // A spare copy under its own key: IndexedDB first (it has the room), localStorage if that's all there is. Resolves true if stored.
  keep(k, v) {
    return new Promise(res => {
      const ls = () => {
        try {
          localStorage.setItem('fmf-' + k, JSON.stringify(v));
          res(true);
        } catch (e) {
          res(false);
        }
      };
      if (!DB.db) return ls();
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(JSON.stringify(v)), k);
        tx.oncomplete = () => res(true);
        tx.onerror = tx.onabort = ls;
      } catch (e) {
        ls();
      }
    });
  },
  drop(k) {
    try {
      localStorage.removeItem('fmf-' + k);
    } catch (e) {}
    try {
      if (DB.db) DB.db.transaction('kv', 'readwrite').objectStore('kv').delete(k);
    } catch (e) {}
  },
  // One save (v1.7.0): `meta` plus the month chunks that changed, in one IndexedDB transaction (all or nothing).
  // puts are [key, value, json], chunks first and `meta` last, so a copy of `meta` never names a chunk that isn't there yet.
  // localStorage keeps a spare copy of the keys in `mirror` (every key when IndexedDB is missing). drops are deleted from both;
  // lsDrops (old months in the spare copy) only once IndexedDB has the save. If IndexedDB fails, the other keys go to
  // localStorage too, when there's room. Resolves true once one store holds the whole save.
  write(puts, mirror, drops, lsDrops) {
    let lsOk = true,
      lsErr = null;
    const lsPut = k => {
      const p = puts.find(x => x[0] === k);
      try {
        localStorage.setItem('fmf-' + k, p[2]);
        return true;
      } catch (e) {
        lsErr = lsErr || e;
        return false;
      }
    };
    const lsDel = ks => {
      for (const k of ks) {
        try {
          localStorage.removeItem('fmf-' + k);
        } catch (e) {}
      }
    };
    // chunks first, meta last (as puts are ordered)
    for (const [k] of puts) if (mirror.has(k) && !lsPut(k)) lsOk = false;
    lsDel(drops);
    const lsAll = () => lsOk && puts.every(([k]) => mirror.has(k));
    if (!DB.db) {
      saveTrouble(lsAll(), lsErr, null);
      return Promise.resolve(lsAll());
    }
    return new Promise(res => {
      let settled = false;
      const end = (ok, err) => {
        if (settled) return;
        settled = true;
        saveTrouble(ok, lsErr, err);
        res(ok);
      };
      const fallback = err => {
        // IndexedDB failed: the rest of the save goes to localStorage, then meta again (last)
        let ok = lsOk;
        for (const [k] of puts) if (!mirror.has(k) && !lsPut(k)) ok = false;
        if (ok && !lsPut('meta')) ok = false;
        end(ok, err);
      };
      try {
        const tx = DB.db.transaction('kv', 'readwrite'),
          st = tx.objectStore('kv');
        for (const [k, , json] of puts) st.put(JSON.parse(json), k);
        for (const k of drops) st.delete(k);
        tx.oncomplete = () => {
          lsDel(lsDrops);
          end(true, null);
        };
        tx.onerror = tx.onabort = () => fallback(tx.error || new Error('write failed'));
      } catch (e) {
        fallback(e);
      }
    });
  },
};
// The phone (or the browser's share for this site) is out of space. Browsers name this differently.
const isQuota = e =>
  !!e &&
  (e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014);
// After every save: nothing stored → an urgent warning; stored, but IndexedDB is out of space → an early warning;
// all fine → clear any warning. (A full localStorage alone isn't a warning: it's a small spare copy, and IndexedDB holds the data.)
function saveTrouble(saved, lsErr, idbErr) {
  if (typeof SaveWarn !== 'object') return;
  if (!saved) SaveWarn.show(isQuota(lsErr) || isQuota(idbErr) ? 'full' : 'failed');
  else if (isQuota(idbErr)) SaveWarn.show('low');
  else SaveWarn.ok();
}
const AFTER = {}; // per-view wiring, run after a view renders
// Progress metrics (v1.9.0), in their default order. Default focus: Bodyweight and Sessions.
const DASH_IDS = ['sessions', 'time', 'burn', 'bw', 'waist', 'prs', 'strength'];
const DASH_FOCUS = ['bw', 'sessions'],
  DASH_FOCUS_MAX = 4;
const DASH_RANGES = ['wk', '4w', '12w', 'cyc', 'yr', 'all'];
const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION,
  done: {},
  logs: {},
  notes: {},
  libDone: {},
  extra: [],
  tests: [],
  combine: [],
  fuel: [],
  body: [],
  routines: [],
  runs: [],
  cardio: [],
  // fuel (v1.8.0): meals. No screen shows them since v1.30.0 (food moved to the FMF Calorie Counter), but they stay saved and
  // go into every backup, so the settings that went with them (maint, protein, remindFuel, remindFuelHour, fuelTotal) stay too.
  // One record per day { id, u, date, b, l, n, s: [cal, p, c, f] per meal slot, x: [{ id, name, v }] extras, t: day total }
  // cardio (v1.8.0): runs and rucks logged from Quick log { id, u, date, kind: 'run' | 'ruck', mi, sec, pack (lb, rucks) }
  tombs: [], // deleted records: { id, del: true, u, k: kind, d: date }, kept 180 days (v1.7.0)
  goals: { squat: '', dead: '', hex: '', bench: '' },
  profile: { preferred: '', first: '', middle: '', last: '', birthday: '', gender: '', height: '' }, // height in inches (v1.8.0)   // optional, all on this phone
  settings: {
    bracket: 'M',
    theme: 'system',
    maint: '',
    protein: 'book',
    autoRest: true,
    keepAwake: true,
    units: 'lb',
    welcomed: false,
    installDismissed: '',
    tipShown: false,
    lastBackup: '',
    sample: false,
    guideSeen: false,
    start: '',
    from: '',
    tips: true,
    tipsSeen: {},
    assessDismissed: false,
    remindFuel: true,
    remindFuelHour: 19,
    remindWeigh: true,
    remindWeighDays: 7,
    nudged: {},
    entriesAtBackup: 0,
    sound: true,
    lastSeenVersion: '',
    toursSeen: {},
    splashSeen: false,
    fuelTotal: false, // v1.8.0: meals logged as one day total (no screen since v1.30.0)
    dash: { focus: [...DASH_FOCUS], order: [...DASH_IDS] }, // v1.9.0: Progress focus metrics (starred, at most 4) and tile order
    ui: { range: '4w', grp: {}, mus: '', eq: '' }, // v1.9.0: where people were: Progress range, Daily/Weekly/Monthly per chart, Exercise Guide filters
    feel: {}, // v1.24.0: "How do you feel today?" per session { id: { v: 'good' | 'worn' | 'sick', d: day } }
    est: {},
  }, // v1.17.0: a weight the user can lift for 5 reps, per lift (lb). Suggests loads until there is a tested 1RM
  timer: null, // { end: ms timestamp, total: s, label }
  bt: null, // workout timer (clock.js)
  cbDraft: null, // Combine scores in progress
  clock: { start: null, acc: 0 }, // Combine clock, survives a refresh
});
let S = BLANK();

/* Units. Everything is stored in pounds and inches, the book's units. The screen shows lb or kg. */
const KG = 0.45359237;
const isKg = () => S.settings.units === 'kg';
const U = () => (isKg() ? 'kg' : 'lb');
const LEN = () => (isKg() ? 'cm' : 'in');
const trimN = n => String(+(+n).toFixed(2));
const finN = x => (isFinite(x) ? trimN(x) : ''); // a number as text, or blank when it overflowed
const showW = lb =>
  lb === '' || lb == null || !isFinite(+lb) ? '' : finN(isKg() ? +lb * KG : +lb); // stored lb → shown
const fromW = v => (v === '' || v == null || !isFinite(+v) ? '' : finN(isKg() ? +v / KG : +v)); // shown → stored lb (never "Infinity")
const roundLoad = lb => (isKg() ? Math.round((lb * KG) / 2.5) * 2.5 : r5(lb)); // a worked-out load, plate-friendly
const atLeast = lb =>
  isKg() ? (Math.ceil((lb * KG) / 2.5 - 1e-6) * 2.5) / KG : Math.ceil(lb / 5 - 1e-6) * 5; // "at least" a load: the next plate-friendly one up
const fmtW = lb => `${showW(lb)} ${U()}`;
const fmtLoad = lb => `${trimN(roundLoad(lb))} ${U()}`;
const showLen = inch =>
  inch === '' || inch == null || !isFinite(+inch) ? '' : trimN(isKg() ? inch * 2.54 : inch);
const fromLen = v => (v === '' || v == null || !isFinite(+v) ? '' : isKg() ? +v / 2.54 : +v);
// Sensible limits, so a slip of the thumb (0.0001, 99999) can't become a record. Values are in lb / inches / seconds.
const LIMITS = {
  weight: [0, 2000],
  reps: [0, 1000],
  time: [0, 4 * 3600],
  bw: [50, 700],
  waist: [15, 80],
  cal: [0, 20000],
  macro: [0, 2000],
  height: [48, 96],
};
const inRange = (v, k) => v >= LIMITS[k][0] && v <= LIMITS[k][1];
const bookLoad = lb => (isKg() ? `${lb} lb (${Math.round(lb * KG)} kg)` : `${lb} lb`); // the book's fixed loads keep their pounds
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
// A short, stable number for a piece of text (FNV-1a, 32 bits).
function hashStr(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
// Record lists that carry an id and a last-changed time u.
const REC_ARRAYS = ['fuel', 'body', 'extra', 'runs', 'tests', 'combine', 'routines', 'cardio'];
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
const TOMB_KINDS = [...REC_ARRAYS, 'logs', 'done', 'notes'];
const TOMB_DAYS = 180;
// A saved schema number, read safely (a crafted file can put an object here that can't become a number).
const schemaOf = v => (typeof v === 'number' || typeof v === 'string' ? +v || 0 : 0);
function migrate(d) {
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
// Logged sets keep weight, reps and time only when they're real numbers inside the same limits as typing them in.
// Weights keep 2 decimals; reps and seconds are whole numbers (so nothing like "3e-323 reps" can ever show).
const SET_NORM = {
  weight: n => +n.toFixed(2) || 0,
  reps: n => Math.round(n) || 0,
  time: n => Math.round(n) || 0,
};
function cleanSet(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const ok = (v, k) =>
    v === '' || v == null
      ? v
      : isFinite(+v) && inRange(+v, k)
        ? typeof v === 'number'
          ? SET_NORM[k](v)
          : String(SET_NORM[k](+v))
        : '';
  const out = { ...x };
  if ('w' in out) out.w = ok(out.w, 'weight');
  if ('r' in out) out.r = ok(out.r, 'reps');
  if ('t' in out) out.t = ok(out.t, 'time');
  if ('id' in out && !/^[A-Za-z0-9_-]{1,64}$/.test(String(out.id))) delete out.id; // set rows get an id when first saved (v1.7.0)
  return out;
}
function hydrate(d) {
  const b = BLANK();
  if (!d || typeof d !== 'object' || Array.isArray(d)) return b;
  if (schemaOf(d.schemaVersion) > SCHEMA_VERSION)
    toast(
      'This backup came from a newer version of the app. Update the app, then import it again.',
    );
  // Drop keys that could tamper with object prototypes, at any depth, before anything reads the data.
  // Long strings are cut (names and labels to 200 characters, anything else to 5000), so one bad value can't stall the app.
  // toString / valueOf keys are dropped too: an object carrying them can't be turned into text or a number.
  d = migrate(
    JSON.parse(JSON.stringify(d), (k, v) =>
      k === '__proto__' ||
      k === 'constructor' ||
      k === 'prototype' ||
      k === 'toString' ||
      k === 'valueOf'
        ? undefined
        : typeof v === 'string'
          ? v.slice(0, k === 'name' || k === 'label' ? 200 : 5000)
          : v,
    ),
  );
  for (const k of Object.keys(b)) {
    const v = d[k],
      def = b[k];
    if (v === undefined) continue;
    if (Array.isArray(def))
      b[k] = Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : def;
    else if (def && typeof def === 'object')
      b[k] = v && typeof v === 'object' && !Array.isArray(v) ? Object.assign(def, v) : def;
    else if (def === null) b[k] = v && typeof v === 'object' ? v : null;
    else b[k] = v;
  }
  const fin = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  // Rest timer: a real end time, a sane length and a text label, or no timer at all.
  if (b.timer)
    b.timer =
      fin(b.timer.end, 1, 8.64e15) && fin(b.timer.total, 0, 1e7)
        ? {
            end: b.timer.end,
            total: b.timer.total,
            label: typeof b.timer.label === 'string' ? b.timer.label : 'Rest',
          }
        : null;
  b.bt = cleanBt(b.bt, fin);
  b.clock = {
    start: fin(b.clock && b.clock.start, 0, 8.64e15) ? b.clock.start : null,
    acc: fin(b.clock && b.clock.acc, 0, 8.64e15) ? b.clock.acc : 0,
  };
  if (b.cbDraft && (typeof b.cbDraft !== 'object' || Array.isArray(b.cbDraft))) b.cbDraft = null;
  b.schemaVersion = SCHEMA_VERSION;
  if (!['lb', 'kg'].includes(b.settings.units)) b.settings.units = 'lb';
  if (!['M', 'F'].includes(b.settings.bracket)) b.settings.bracket = 'M';
  if (!['system', 'dark', 'light'].includes(b.settings.theme)) b.settings.theme = 'system';
  b.settings.maint = numText(b.settings.maint, 'cal', n => Math.round(n));
  // v1.6.0 settings: guide, tips, assessment prompt, reminders
  const st = b.settings,
    bool = (v, d) => (typeof v === 'boolean' ? v : d);
  st.guideSeen = bool(st.guideSeen, false);
  st.tips = bool(st.tips, true);
  st.assessDismissed = bool(st.assessDismissed, false);
  st.remindFuel = bool(st.remindFuel, true);
  st.remindWeigh = bool(st.remindWeigh, true);
  st.sound = bool(st.sound, true);
  st.tipShown = bool(st.tipShown, false);
  if (!['', 'entry', 'onramp', 'pick', 'free'].includes(st.start)) st.start = '';
  if (!own(SESS, st.from)) st.from = '';
  st.remindFuelHour =
    Number.isInteger(st.remindFuelHour) && st.remindFuelHour >= 5 && st.remindFuelHour <= 23
      ? st.remindFuelHour
      : 19;
  st.remindWeighDays = [1, 3, 7, 14].includes(st.remindWeighDays) ? st.remindWeighDays : 7;
  st.entriesAtBackup =
    Number.isInteger(st.entriesAtBackup) && st.entriesAtBackup >= 0 ? st.entriesAtBackup : 0;
  // v1.7.0 settings: What's new, its one-time tours, and the full opening animation on first launch only
  st.splashSeen = bool(st.splashSeen, false);
  st.lastSeenVersion =
    typeof st.lastSeenVersion === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(st.lastSeenVersion)
      ? st.lastSeenVersion
      : '';
  {
    const o = st.toursSeen;
    st.toursSeen = {};
    if (o && typeof o === 'object' && !Array.isArray(o))
      for (const [x, v] of Object.entries(o))
        if (/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(x) && v === true) st.toursSeen[x] = true;
  }
  for (const k of ['tipsSeen', 'nudged']) {
    const o = st[k];
    st[k] = {};
    if (o && typeof o === 'object' && !Array.isArray(o))
      for (const [x, v] of Object.entries(o))
        if (/^[a-z]{1,20}$/.test(x) && (v === true || isDay(v))) st[k][x] = v;
  }
  // profile: short text only, a real birthday, gender M / F or blank
  for (const k of ['preferred', 'first', 'middle', 'last'])
    b.profile[k] = typeof b.profile[k] === 'string' ? b.profile[k].slice(0, 40) : '';
  if (!isDay(b.profile.birthday)) b.profile.birthday = '';
  if (!['M', 'F'].includes(b.profile.gender)) b.profile.gender = '';
  for (const g of ['squat', 'dead', 'hex', 'bench'])
    b.goals[g] = numText(b.goals[g], 'weight', trimN);
  const nn = v => (v === '' || v == null || !isFinite(+v) || +v < 0 ? null : +v);
  if (b.settings.lastBackup !== '' && !isDay(b.settings.lastBackup)) b.settings.lastBackup = '';
  for (const k of Object.keys(b.done))
    if (b.done[k] !== true && !isDay(b.done[k])) delete b.done[k];
  for (const k of Object.keys(b.notes)) if (typeof b.notes[k] !== 'string') delete b.notes[k];
  b.fuel = cleanFuel(b.fuel);
  b.cardio = b.cardio
    .filter(r => r.del !== true && isDay(r.date) && (r.kind === 'run' || r.kind === 'ruck'))
    .map(r => {
      const o = r.id != null ? { id: r.id } : {};
      Object.assign(o, {
        date: r.date,
        kind: r.kind,
        mi: fin(+r.mi, 0.1, 100) ? Math.round(+r.mi * 100) / 100 : null,
        sec: fin(+r.sec, 60, 24 * 3600) ? Math.round(+r.sec) : null,
      });
      if (r.kind === 'ruck') o.pack = fin(+r.pack, 1, 200) ? Math.round(+r.pack * 10) / 10 : null;
      if ('u' in r) o.u = r.u;
      return o;
    })
    .filter(r => r.mi && r.sec);
  b.profile.height = numText(b.profile.height, 'height', trimN);
  st.fuelTotal = bool(st.fuelTotal, false);
  st.feel = cleanFeel(st.feel);
  st.dash = cleanDash(st.dash);
  st.ui = cleanUi(st.ui);
  {
    const o = st.est;
    st.est = {};
    if (isObj(o)) for (const k of EST_LIFTS) if (fin(o[k], 5, 1000)) st.est[k] = o[k];
  }
  b.body = b.body
    .map(x => ({
      ...x,
      bw: nn(x.bw) && inRange(+x.bw, 'bw') ? +x.bw : null,
      waist: nn(x.waist) && inRange(+x.waist, 'waist') ? +x.waist : null,
    }))
    .filter(x => x.bw || x.waist);
  b.body = b.body.filter(x => isDay(x.date));
  b.tests = b.tests
    .filter(t => own(TESTS, t.type) && isDay(t.date))
    .map(t => ({ ...t, value: testValue(TESTS[t.type].unit, t.value) }))
    .filter(t => t.value != null);
  // Custom workouts: every field is text, as the editor saves it (sets 1–10), so no screen meets an object or a number.
  const txt = v =>
    typeof v === 'string'
      ? v
      : typeof v === 'number' && Math.abs(v) < 1e6
        ? String(+v.toFixed(2))
        : ''; // never "5e-324" or "1e+21"
  b.routines = b.routines
    .filter(r => r.id && Array.isArray(r.items))
    .map(r => ({
      ...r,
      name: typeof r.name === 'string' && r.name ? r.name : 'Workout',
      notes: txt(r.notes),
      items: r.items
        .filter(i => i && typeof i === 'object' && typeof i.name === 'string' && i.name)
        .map(i => ({
          ...i,
          sets: String(Math.min(10, Math.max(1, parseInt(i.sets) || 3))),
          reps: txt(i.reps),
          rest: txt(i.rest),
          load: txt(i.load),
        })),
    }));
  b.runs = b.runs
    .filter(r => r.id && r.rid && isDay(r.date))
    .map(r => ('notes' in r ? { ...r, notes: txt(r.notes) } : r));
  // set arrays can have gaps (set 3 logged before set 2); keep the gaps as empty sets, never null
  for (const sid in b.logs) {
    const o = b.logs[sid];
    if (!o || typeof o !== 'object' || Array.isArray(o)) {
      delete b.logs[sid];
      continue;
    }
    if ('_date' in o && !isDay(o._date)) delete o._date;
    if ('_names' in o) {
      const n = o._names;
      if (!n || typeof n !== 'object' || Array.isArray(n)) o._names = {};
      else for (const k of Object.keys(n)) if (typeof n[k] !== 'string') delete n[k];
    }
    for (const k in o) {
      if (Array.isArray(o[k])) o[k] = Array.from(o[k], cleanSet);
      else if (!k.startsWith('_')) delete o[k];
    } // set lists are lists
    // v1.9.0: blocks marked done by hand, { A: true }. Block letters only.
    if ('_bd' in o) {
      const x = o._bd;
      o._bd = {};
      if (isObj(x))
        for (const k of Object.keys(x))
          if (/^[A-Z]{1,2}$/.test(k) && x[k] === true) o._bd[k] = true;
      if (!Object.keys(o._bd).length) delete o._bd;
    }
  }
  b.extra = b.extra
    .filter(e => typeof e.name === 'string' && e.name && Array.isArray(e.sets) && isDay(e.date))
    .map(e => ({ ...e, sets: e.sets.map(cleanSet) }));
  // a Combine total is recomputed from its scores, never trusted as saved
  b.combine = b.combine
    .filter(c => isDay(c.date))
    .map(c => ({
      ...c,
      tot:
        c.fields && typeof c.fields === 'object' && !Array.isArray(c.fields)
          ? cbScore(c.fields, ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket).tot
          : 0,
      br: ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket,
      fields: c.fields && typeof c.fields === 'object' && !Array.isArray(c.fields) ? c.fields : {},
    }));
  // Lists are capped (newest kept), so a giant file can't make every screen crawl.
  for (const k of [
    'extra',
    'tests',
    'combine',
    'fuel',
    'body',
    'routines',
    'runs',
    'cardio',
    'tombs',
  ])
    if (b[k].length > 20000) b[k] = b[k].slice(-20000);
  // Ids end up in links and attributes, so anything that isn't a plain token (as uid() makes) gets a fresh id.
  const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
  const okId = v => SAFE_ID.test(String(v)) && !(String(v) in Object.prototype); // never "constructor", "toString", …
  for (const k of ['extra', 'tests', 'combine', 'fuel', 'body', 'routines', 'cardio'])
    b[k].forEach(x => {
      if ('id' in x && !okId(x.id)) x.id = uid();
    });
  b.runs = b.runs.filter(r => okId(r.id) && okId(r.rid));
  // v1.7.0: a last-changed time is a real time or nothing. A deleted record lives only in tombs, never in a list the screens read.
  const okU = v => typeof v === 'number' && isFinite(v) && v >= 1 && v < 8.64e15;
  for (const k of REC_ARRAYS)
    b[k] = b[k]
      .filter(x => x.del !== true)
      .map(x => {
        if ('u' in x && !okU(x.u)) {
          const { u, ...r } = x;
          return r;
        }
        return x;
      });
  for (const o of Object.values(b.logs)) if ('_u' in o && !okU(o._u)) delete o._u;
  // Tombstones: one per record (the newest), dropped after 180 days.
  const cut = Date.now() - TOMB_DAYS * 864e5,
    tm = new Map();
  for (const t of b.tombs) {
    if (t.del !== true || !okU(t.u) || t.u < cut || !TOMB_KINDS.includes(t.k) || !okId(t.id))
      continue;
    const c = isDay(t.d)
      ? { id: String(t.id), del: true, u: t.u, k: t.k, d: t.d }
      : { id: String(t.id), del: true, u: t.u, k: t.k };
    const key = t.k + ' ' + c.id,
      was = tm.get(key);
    if (!was || was.u < c.u) tm.set(key, c);
  }
  b.tombs = [...tm.values()];
  return b;
}
// v1.9.0: Progress focus and order hold known metric ids only, each once. Unknown ids are dropped; missing ones go at the end.
function cleanDash(v) {
  const ids = a =>
    Array.isArray(a)
      ? [...new Set(a.filter(x => typeof x === 'string' && DASH_IDS.includes(x)))]
      : null;
  const o = isObj(v) ? v : {},
    f = ids(o.focus),
    ord = ids(o.order) || [];
  return {
    focus: f ? f.slice(0, DASH_FOCUS_MAX) : [...DASH_FOCUS],
    order: [...ord, ...DASH_IDS.filter(x => !ord.includes(x))],
  };
}
// v1.9.0: the Progress range, the Daily / Weekly / Monthly choice per chart, and the Exercise Guide filters.
const EST_LIFTS = ['squat', 'bench', 'dead', 'hex', 'ohp'];
function cleanUi(v) {
  const o = isObj(v) ? v : {},
    grp = {};
  if (isObj(o.grp))
    for (const k of Object.keys(o.grp))
      if (DASH_IDS.includes(k) && ['d', 'w', 'm'].includes(o.grp[k])) grp[k] = o.grp[k];
  const tag = x => (typeof x === 'string' && /^[A-Za-z -]{0,20}$/.test(x) ? x : '');
  const out = {
    range: DASH_RANGES.includes(o.range) ? o.range : '4w',
    grp,
    mus: tag(o.mus),
    eq: tag(o.eq),
  };
  // v1.17.0: the workout in progress { id, at: when Start was tapped, bk: the block left open }
  if (isObj(o.sess) && typeof o.sess.id === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(o.sess.id)) {
    out.sess = { id: o.sess.id };
    if (typeof o.sess.at === 'number' && o.sess.at > 0 && o.sess.at < 8.64e15)
      out.sess.at = o.sess.at;
    if (typeof o.sess.bk === 'string' && /^[A-Z]{1,2}$/.test(o.sess.bk)) out.sess.bk = o.sess.bk;
    if (Array.isArray(o.sess.rec))
      out.sess.rec = o.sess.rec.filter(x => typeof x === 'string' && x.length <= 80).slice(0, 60); // lifts and tests whose record banner was shown (v1.24.0)
  }
  return out;
}
// A typed number saved as text (maintenance calories, Strength Ladder goals): kept only inside its limits, else blank.
function numText(v, k, norm) {
  if (v === '' || v == null || typeof v === 'object' || typeof v === 'boolean') return '';
  const n = +String(v).trim();
  return String(v).trim() !== '' && isFinite(n) && inRange(n, k) ? String(norm(n)) : '';
}
// Calories are whole numbers, grams keep one decimal.
const roundFood = (n, k) => (k === 'cal' ? Math.round(n) : Math.round(n * 10) / 10);
/* Fuel days (v1.8.0). A meal is [cal, p, c, f]: each a number inside its limits, rounded as stored, or null.
   An empty meal is left out of the record. Extras keep a short name (30 characters). One record per day (the newest wins). */
const FUEL_SLOTS = ['b', 'l', 'n', 's'];
function cleanMeal(v) {
  if (!Array.isArray(v)) return null;
  const out = [0, 1, 2, 3].map(i => {
    const n = v[i];
    if (n === '' || n == null || typeof n === 'object' || typeof n === 'boolean') return null;
    const k = i ? 'macro' : 'cal';
    return isFinite(+n) && +n >= 0 && inRange(+n, k) ? roundFood(+n, k) : null;
  });
  return out.some(x => x != null) ? out : null;
}
function cleanFuel(list) {
  const byDay = new Map();
  for (const r of list) {
    if (!r || typeof r !== 'object' || r.del === true || !isDay(r.date)) continue; // a deleted record never comes back
    const o = {};
    if (r.id != null) o.id = r.id;
    o.date = r.date; // no id yet: the next save gives it one
    for (const k of [...FUEL_SLOTS, 't']) {
      const m = cleanMeal(r[k]);
      if (m) o[k] = m;
    }
    if (Array.isArray(r.x)) {
      const x = r.x
        .filter(e => e && typeof e === 'object')
        .map(e => ({
          id: typeof e.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(e.id) ? e.id : uid(),
          name: typeof e.name === 'string' ? e.name.slice(0, 30) : '',
          v: cleanMeal(e.v),
        }))
        .filter(e => e.v)
        .slice(0, 100);
      if (x.length) o.x = x;
    }
    if ('u' in r) o.u = r.u; // last, the same place a save puts it, so a reload reads back the same record
    if (!o.x && ![...FUEL_SLOTS, 't'].some(k => o[k])) continue; // nothing left in the day: no empty record
    const was = byDay.get(o.date);
    if (!was || (+o.u || 0) >= (+was.u || 0)) byDay.set(o.date, o);
  }
  return [...byDay.values()];
}
// A test result inside the same limits as the Log a Test form, rounded the same way; null when it can't be one.
const TEST_LIMITS = { lb: [1, 2000], time: [1, 4 * 3600], in: [12, 180], reps: [0, 2000] };
function testValue(unit, v) {
  if (v === '' || v == null || typeof v === 'object' || typeof v === 'boolean') return null;
  let n = +v;
  if (!isFinite(n)) return null;
  n = unit === 'reps' || unit === 'time' ? Math.round(n) : Math.round(n * 100) / 100;
  const lim = TEST_LIMITS[unit] || [0, 2000];
  return n >= lim[0] && n <= lim[1] && (n > 0 || unit === 'reps') ? n : null;
}
// The workout timer (clock.js) is rebuilt from its setup, never trusted as saved: bad numbers can't hang or crash it.
function cleanBt(bt, fin) {
  if (!bt || typeof bt !== 'object' || Array.isArray(bt)) return null;
  const cfg = cleanCfg(bt.cfg);
  if (!cfg) return null;
  const segs = buildSegs(cfg);
  if (!segs.length) return null;
  const i = Number.isInteger(bt.i) && bt.i >= 0 && bt.i <= segs.length ? bt.i : 0;
  // the hold names a set to fill in when the timer ends; it must point at a real session slot, never at __proto__
  const h = bt.hold,
    slot = v =>
      typeof v === 'string' &&
      v &&
      v.length <= 200 &&
      !['__proto__', 'constructor', 'prototype'].includes(v);
  const hold =
    h &&
    typeof h === 'object' &&
    slot(h.sid) &&
    slot(h.key) &&
    Number.isInteger(h.k) &&
    h.k >= 0 &&
    h.k < 100
      ? {
          sid: h.sid,
          key: h.key,
          k: h.k,
          name: typeof h.name === 'string' ? h.name : '',
          ...(h.chk === true ? { chk: true } : {}),
        }
      : null;
  return {
    label: typeof bt.label === 'string' ? bt.label : cfg.label || 'Timer',
    cfg,
    segs,
    i,
    segStart: fin(bt.segStart, 0, 8.64e15) ? bt.segStart : null,
    segAcc: fin(bt.segAcc, 0, 8.64e15) ? bt.segAcc : 0,
    startedAt: fin(bt.startedAt, 0, 8.64e15) ? bt.startedAt : null,
    laps: Array.isArray(bt.laps)
      ? bt.laps.slice(0, segs.length).map(x => (fin(x, 0, 8.64e12) ? x : null))
      : [],
    done: bt.done === true || i >= segs.length,
    hold,
  };
}
// Ask the browser to keep this app's data even when the phone runs low on space (otherwise iOS and Android may clear
// a site's storage under pressure). Browsers grant it more readily, and Firefox only asks the user, after real use,
// so it's asked once per launch: after the first save that holds the user's own work (a set, a finished session,
// food, a test, a Combine score), and after an import. Never at launch with nothing done.
let persistAsked = false;
const hasOwnWork = () =>
  !S.settings.sample &&
  (Object.keys(S.done).length > 0 || (typeof entryCount === 'function' && entryCount() > 0));
async function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted()))
      await navigator.storage.persist();
  } catch (e) {}
}
async function storageStatus() {
  const out = { persisted: 'Unknown on this browser', use: 'Unknown on this browser' };
  try {
    if (navigator.storage && navigator.storage.persisted)
      out.persisted = (await navigator.storage.persisted())
        ? "Yes. The browser won't clear it to make room."
        : 'Not yet. Keep backing up.';
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      if (isFinite(e.quota) && e.quota > 0)
        out.use = `${e.quota > 2 ** 30 ? (e.quota / 2 ** 30).toFixed(1) + ' GB' : (e.quota / 1048576).toFixed(0) + ' MB'}${isFinite(e.usage) ? `, ${(e.usage / 1048576).toFixed(1)} MB used by the app and the book` : ''}`;
    }
  } catch (e) {}
  return out;
}
/* ======================= SAVED-DATA LAYOUT (v1.7.0) =======================
   One `meta` key (settings, profile, goals, tests, Combine scores, workouts, timers, and the list of months)
   plus one `m-YYYY-MM` chunk per month of dated records. A save writes `meta` and only the months that changed.
   The rest of the app only ever sees S, built exactly as before. */
const MONTH_KEY = /^m-\d{4}-\d{2}$/;
const CHUNK_ARRAYS = ['fuel', 'body', 'extra', 'runs', 'cardio']; // dated records: by their date
const OLD_CHUNK_ARRAYS = ['food']; // read from a v1.7 month, so the 1.8 migration can turn them into Fuel days
const CHUNK_MAPS = ['done', 'logs', 'notes']; // by session: the first logged set's day, or the day it was done
const monthOf = d =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? 'm-' + d.slice(0, 7) : null;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const badKey = k => k === '__proto__' || k === 'constructor' || k === 'prototype';
function dayOfSession(s, id) {
  const d = own(s.done, id) ? s.done[id] : null;
  if (typeof d === 'string') return d;
  const l = own(s.logs, id) ? s.logs[id] : null;
  return l && typeof l._date === 'string' ? l._date : null;
}
function splitState(s) {
  const meta = {},
    chunks = {},
    ch = m => chunks[m] || (chunks[m] = {});
  for (const k of Object.keys(s))
    if (
      !CHUNK_ARRAYS.includes(k) &&
      !OLD_CHUNK_ARRAYS.includes(k) &&
      !CHUNK_MAPS.includes(k) &&
      k !== 'tombs'
    )
      meta[k] = s[k];
  for (const k of CHUNK_ARRAYS) {
    meta[k] = [];
    for (const x of s[k] || []) {
      const m = monthOf(x && x.date);
      if (m) (ch(m)[k] || (ch(m)[k] = [])).push(x);
      else meta[k].push(x);
    }
  }
  for (const k of CHUNK_MAPS) {
    meta[k] = {};
    const src = s[k] || {};
    for (const id of Object.keys(src)) {
      if (badKey(id)) continue;
      const v = src[id],
        m = monthOf(
          k === 'done'
            ? v
            : k === 'logs'
              ? (v && v._date) || dayOfSession(s, id)
              : dayOfSession(s, id),
        );
      (m ? ch(m)[k] || (ch(m)[k] = {}) : meta[k])[id] = v;
    }
  }
  meta.tombs = [];
  for (const t of s.tombs || []) {
    const m = monthOf(t && t.d);
    if (m) (ch(m).tombs || (ch(m).tombs = [])).push(t);
    else meta.tombs.push(t);
  }
  meta.months = Object.keys(chunks).sort();
  return { meta, chunks };
}
// meta plus its chunks, back into one state (hydrate() checks it as always).
function joinState(meta, chunks) {
  const d = {};
  for (const k of Object.keys(meta)) if (!badKey(k) && k !== 'months') d[k] = meta[k];
  for (const k of [...CHUNK_ARRAYS, ...OLD_CHUNK_ARRAYS, 'tombs'])
    d[k] = Array.isArray(meta[k]) ? [...meta[k]] : [];
  for (const k of CHUNK_MAPS) {
    d[k] = {};
    if (isObj(meta[k]))
      for (const id of Object.keys(meta[k])) if (!badKey(id)) d[k][id] = meta[k][id];
  }
  for (const c of chunks) {
    if (!isObj(c)) continue;
    for (const k of [...CHUNK_ARRAYS, ...OLD_CHUNK_ARRAYS, 'tombs'])
      if (Array.isArray(c[k])) d[k].push(...c[k]);
    for (const k of CHUNK_MAPS)
      if (isObj(c[k])) for (const id of Object.keys(c[k])) if (!badKey(id)) d[k][id] = c[k][id];
  }
  return d;
}
const Store = { last: new Map(), size: new Map() }; // per key: the JSON last saved (chunks), and its size
// What's saved now: `meta` and every month it lists (each key the newer of IndexedDB and localStorage).
// null when nothing is saved in this layout yet. missing lists months that couldn't be read.
async function loadAll() {
  const meta = await DB.get('meta');
  if (!isObj(meta)) return null;
  const keys = (Array.isArray(meta.months) ? meta.months : []).filter(
    k => typeof k === 'string' && MONTH_KEY.test(k),
  );
  const got = await Promise.all(keys.map(k => DB.get(k)));
  return {
    data: joinState(meta, got.filter(isObj)),
    meta,
    raw: keys.map((k, i) => [k, got[i]]),
    missing: keys.filter((k, i) => !isObj(got[i])),
  };
}
// After a load, remember what's stored, so the next save writes only what changed.
function rememberStored(r) {
  Store.last.clear();
  Store.size.clear();
  if (!r) return;
  for (const [k, c] of r.raw)
    if (isObj(c)) {
      const { _saved, ...rest } = c;
      const j = JSON.stringify(rest);
      Store.last.set(k, j);
      Store.size.set(k, j.length);
    }
  Store.size.set('meta', JSON.stringify(r.meta).length);
}
const dataBytes = () => [...Store.size.values()].reduce((a, n) => a + n, 0);

/* ---------- last-changed times and tombstones (v1.7.0) ----------
   Each save compares every record with how it looked at the last save. A new or changed record gets u = now;
   a record that's gone leaves a tombstone { id, del: true, u, k, d } in S.tombs. No screen reads either. */
const Stamp = { of: null, seen: new Map() }; // the state it describes, and "kind id" → { j: the record's JSON without u, d: its day }
const sansU = (x, f) =>
  JSON.stringify(x, function (k, v) {
    return this === x && k === f ? undefined : v;
  });
const hasSet = x => x && (x.w || x.r || x.t || x.ok);
function stamp(s, now, fresh) {
  fresh = fresh || Stamp.of !== s; // a whole new state (import, erase, sample): no tombstones for what it replaced
  const seen = new Map();
  const see = (k, id, x, uf, d) => {
    const j = uf ? sansU(x, uf) : JSON.stringify(x),
      was = Stamp.seen.get(k + ' ' + id);
    if (uf && (!(x[uf] >= 1) || (!fresh && (!was || was.j !== j)))) x[uf] = now;
    seen.set(k + ' ' + id, { j, d: typeof d === 'string' ? d : '' });
  };
  for (const k of REC_ARRAYS)
    for (const x of s[k] || []) {
      if (!x.id) x.id = uid();
      see(k, x.id, x, 'u', x.date);
    }
  for (const id of Object.keys(s.logs || {})) {
    const o = s.logs[id];
    if (!isObj(o)) continue;
    for (const a of Object.values(o))
      if (Array.isArray(a)) for (const x of a) if (hasSet(x) && !x.id) x.id = uid(); // set rows get an id when first saved
    see('logs', id, o, '_u', o._date || dayOfSession(s, id));
  }
  for (const id of Object.keys(s.done || {}))
    see('done', id, s.done[id], null, typeof s.done[id] === 'string' ? s.done[id] : null);
  for (const id of Object.keys(s.notes || {}))
    see('notes', id, s.notes[id], null, dayOfSession(s, id));
  if (!fresh)
    for (const [key, w] of Stamp.seen)
      if (!seen.has(key)) {
        const sp = key.indexOf(' '),
          t = { id: key.slice(sp + 1), del: true, u: now, k: key.slice(0, sp) };
        if (isDay(w.d)) t.d = w.d;
        s.tombs.push(t);
      }
  if (s.tombs && s.tombs.length) s.tombs = s.tombs.filter(t => !seen.has(t.k + ' ' + t.id)); // a record that came back needs no tombstone
  Stamp.of = s;
  Stamp.seen = seen;
}
const stampBase = s => stamp(s, Date.now(), true);

// Two states into one (v1.7.0): the "Merge" import, and a month this phone couldn't read while the old copy still exists.
// Records with the same id keep the newer u, and a tombstone wins when it's newer. Check marks and notes come from both,
// the newer side winning where both have one. Settings, profile, goals and timers stay as they are on this phone (a).
// Both states must come from hydrate(). The result goes through hydrate() again before use.
function mergeState(a, b, bTime, aTime) {
  aTime = +aTime || +a._saved || 0;
  bTime = +bTime || 0;
  const out = { ...a },
    tomb = new Map();
  for (const t of [...a.tombs, ...b.tombs]) {
    const key = t.k + ' ' + t.id,
      w = tomb.get(key);
    if (!w || w.u < t.u) tomb.set(key, t);
  }
  const gone = (k, id, u) => {
    const t = tomb.get(k + ' ' + id);
    return !!t && t.u >= (+u || 0);
  };
  for (const k of REC_ARRAYS) {
    const m = new Map(),
      loose = [];
    for (const x of [...a[k], ...b[k]]) {
      if (!x.id) {
        loose.push(x);
        continue;
      }
      const w = m.get(x.id);
      if (!w || (+x.u || 0) > (+w.u || 0)) m.set(x.id, x);
    }
    out[k] = [...m.values()].filter(x => !gone(k, x.id, x.u)).concat(loose);
  }
  out.logs = {};
  for (const [src, side] of [
    [a.logs, 0],
    [b.logs, 1],
  ])
    for (const id of Object.keys(src)) {
      if (badKey(id)) continue;
      const x = src[id],
        w = own(out.logs, id) ? out.logs[id] : null;
      if (!w || (side && (+x._u || 0) > (+w._u || 0))) out.logs[id] = x;
    }
  for (const id of Object.keys(out.logs))
    if (gone('logs', id, out.logs[id]._u)) delete out.logs[id];
  for (const k of ['done', 'notes']) {
    out[k] = {};
    const first = bTime > aTime ? [a, aTime] : [b, bTime],
      then = bTime > aTime ? [b, bTime] : [a, aTime]; // the newer side goes last and wins
    for (const [st, t] of [first, then])
      for (const id of Object.keys(st[k]))
        if (!badKey(id) && !gone(k, id, t)) out[k][id] = st[k][id];
  }
  if (isObj(a.settings) && isObj(b.settings))
    out.settings = {
      ...a.settings,
      est: { ...b.settings.est, ...a.settings.est },
      feel: { ...b.settings.feel, ...a.settings.feel },
    }; // this phone's settings, plus 5-rep weights and "how do you feel" answers it doesn't have
  out.libDone = {};
  for (const st of [a, b])
    for (const id of Object.keys(st.libDone))
      if (!badKey(id) && Array.isArray(st.libDone[id]))
        out.libDone[id] = [
          ...new Set([...(own(out.libDone, id) ? out.libDone[id] : []), ...st.libDone[id]]),
        ];
  const live = new Set();
  for (const k of REC_ARRAYS) for (const x of out[k]) live.add(k + ' ' + x.id);
  for (const k of ['logs', 'done', 'notes'])
    for (const id of Object.keys(out[k])) live.add(k + ' ' + id);
  out.tombs = [...tomb.values()].filter(t => !live.has(t.k + ' ' + t.id));
  return out;
}

let saveT;
// False until start() (js/main.js) has read the saved data. Until then S is only the blank starting state, and saving it
// would write an empty log over the real one: a file that failed to load, or the app closed while still opening (v1.14.1).
let dataRead = false;
// Writes are batched for 150 ms, and flushed at once when the app is hidden or closed, so nothing typed is lost.
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(flush, 150);
}
function flush() {
  if (!dataRead) return Promise.resolve(false);
  clearTimeout(saveT);
  saveT = null;
  const t = (S._saved = Date.now());
  if (!persistAsked && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) {
    try {
      if (hasOwnWork()) askPersist();
    } catch (e) {}
  }
  stamp(S, t);
  const { meta, chunks } = splitState(S),
    puts = [],
    drops = [];
  for (const m of meta.months) {
    const j = JSON.stringify(chunks[m]);
    Store.size.set(m, j.length);
    if (Store.last.get(m) !== j) {
      Store.last.set(m, j);
      puts.push([m, chunks[m], j.slice(0, -1) + ',"_saved":' + t + '}']);
    }
  }
  for (const k of [...Store.last.keys()])
    if (!own(chunks, k)) {
      drops.push(k);
      Store.last.delete(k);
      Store.size.delete(k);
    }
  const mj = JSON.stringify(meta);
  Store.size.set('meta', mj.length);
  puts.push(['meta', meta, mj]);
  // the spare copy in localStorage: `meta` plus this month and last month (everything when there's no IndexedDB)
  const d = new Date(),
    cur = 'm-' + today().slice(0, 7);
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  const prev = `m-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const mirror = new Set(DB.db ? ['meta', cur, prev] : puts.map(p => p[0])),
    lsDrops = [];
  if (DB.db)
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^fmf-m-/.test(k) && !mirror.has(k.slice(4))) lsDrops.push(k.slice(4));
      }
    } catch (e) {}
  const p = DB.write(puts, mirror, drops, lsDrops);
  p.then(ok => {
    if (!ok) {
      for (const [k] of puts) Store.last.delete(k);
      return;
    } // not stored: write those months again next time
    if (DB.bc)
      try {
        DB.bc.postMessage('saved');
      } catch (e) {}
  });
  return p;
}
// First launch on v1.7.0: write the new layout, read every key back, and only then delete the old single copy (`state`).
async function moveToChunks() {
  Store.last.clear();
  if (!(await flush())) return false;
  const back = await loadAll();
  if (!back || back.missing.length || !(back.meta._saved >= S._saved - 60e3)) return false;
  for (const [k, c] of back.raw) {
    const { _saved, ...rest } = c;
    if (Store.last.has(k) && JSON.stringify(rest) !== Store.last.get(k)) return false;
  }
  DB.drop('state');
  return true;
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
});
