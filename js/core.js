/* FMF Program · Config, helpers, and storage (IndexedDB with a localStorage mirror). */
'use strict';

/* ======================= CONFIG ======================= */
// The book ships inside the app. Each file is saved on the phone the first time it's opened.
const BOOK_FILES = { pdf: 'book/FMF-Program.pdf', epub: 'book/FMF-Program.epub' };
const APP_VERSION = '1.5.2';
const SCHEMA_VERSION = 2;   // bump when the saved data shape changes, and add a step to MIGRATIONS
/* ======================= HELPERS ======================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r5 = n => Math.round(n / 5) * 5;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const mmss = s => { if (s == null || isNaN(s)) return '—'; s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function parseTime(v, bareSeconds) {
  v = String(v || '').trim(); if (!v) return null;
  let m = v.match(/^(\d{1,3})[:.](\d{1,2})$/); if (m) return +m[1] * 60 + +m[2];
  m = v.match(/^\d{3,4}$/); if (m) { const n = v.padStart(4, '0'); return +n.slice(0, 2) * 60 + +n.slice(2); }
  m = v.match(/^\d{1,2}$/); if (m) return bareSeconds ? +v : +v * 60;
  return NaN;
}
const fmtDate = d => { if (!d) return ''; const [y, m, dd] = d.split('-'); return new Date(+y, +m - 1, +dd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }
function confirmTap(btn, label, fn) {
  if (btn.dataset.armed) { delete btn.dataset.armed; fn(); return; }
  const old = btn.textContent; btn.dataset.armed = '1'; btn.textContent = label;
  setTimeout(() => { if (btn.isConnected && btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = old; } }, 3000);
}
/* ======================= STORAGE (IndexedDB, localStorage fallback) ======================= */
const DB = {
  db: null,
  failed: false,
  // IndexedDB can be missing or blocked (private browsing, locked-down profiles). The app then runs on the localStorage mirror.
  open() {
    return new Promise(res => {
      const done = () => res(); const guard = setTimeout(done, 2500);   // never hang start-up on a stuck open
      try {
        if (!window.indexedDB) { clearTimeout(guard); return done(); }
        const rq = indexedDB.open('fmf-program', 1);
        rq.onupgradeneeded = () => { try { rq.result.createObjectStore('kv'); } catch (e) { } };
        rq.onsuccess = () => { clearTimeout(guard); DB.db = rq.result; DB.db.onversionchange = () => { try { DB.db.close(); } catch (e) { } DB.db = null; }; done(); };
        rq.onerror = rq.onblocked = () => { clearTimeout(guard); DB.db = null; done(); };
      } catch (e) { clearTimeout(guard); done(); }
    });
  },
  // Reads IndexedDB and the localStorage mirror and returns whichever copy was saved last.
  get(k) {
    let ls = null; try { ls = JSON.parse(localStorage.getItem('fmf-' + k)); } catch (e) { ls = null; }
    return new Promise(res => {
      if (!DB.db) { res(ls); return; }
      const pick = idb => res(!idb ? ls : !ls ? idb : ((ls._saved || 0) > (idb._saved || 0) ? ls : idb));
      try {
        const rq = DB.db.transaction('kv').objectStore('kv').get(k);
        rq.onsuccess = () => pick(rq.result ?? null); rq.onerror = () => pick(null);
      } catch (e) { pick(null); }
    });
  },
  // Writes both copies. If neither one sticks, the user is told once to export a backup.
  // Resolves true once at least one store holds the data.
  set(k, v) {
    let lsOk = true, json = '';
    try { json = JSON.stringify(v); localStorage.setItem('fmf-' + k, json); } catch (e) { lsOk = false; }
    const fail = () => { if (!lsOk && !DB.failed) { DB.failed = true; toast("Can't save on this phone right now. Export a backup in Settings."); } };
    if (!DB.db) { fail(); return Promise.resolve(lsOk); }
    return new Promise(res => {
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(json || JSON.stringify(v)), k);
        tx.oncomplete = () => res(true);
        tx.onerror = tx.onabort = () => { fail(); res(lsOk); };
      } catch (e) { fail(); res(lsOk); }
    });
  },
  // A spare copy under its own key: IndexedDB first (it has the room), localStorage if that's all there is. Resolves true if stored.
  keep(k, v) {
    return new Promise(res => {
      const ls = () => { try { localStorage.setItem('fmf-' + k, JSON.stringify(v)); res(true); } catch (e) { res(false); } };
      if (!DB.db) return ls();
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(JSON.stringify(v)), k);
        tx.oncomplete = () => res(true);
        tx.onerror = tx.onabort = ls;
      } catch (e) { ls(); }
    });
  },
  drop(k) {
    try { localStorage.removeItem('fmf-' + k); } catch (e) { }
    try { if (DB.db) DB.db.transaction('kv', 'readwrite').objectStore('kv').delete(k); } catch (e) { }
  },
};
const AFTER = {};   // per-view wiring, run after a view renders
const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION, done: {}, logs: {}, notes: {}, libDone: {}, extra: [], tests: [], combine: [], food: [], body: [], routines: [], runs: [],
  goals: { squat: '', hex: '', bench: '' },
  settings: { bracket: 'M', theme: 'system', maint: '', protein: 'book', autoRest: true, keepAwake: true, units: 'lb', welcomed: false, installDismissed: '', lastBackup: '', sample: false },
  timer: null,      // { end: ms timestamp, total: s, label }
  bt: null,         // workout timer (clock.js)
  cbDraft: null,    // Combine scores in progress
  clock: { start: null, acc: 0 },  // Combine clock, survives a refresh
});
let S = BLANK();

/* Units. Everything is stored in pounds and inches, the book's units. The screen shows lb or kg. */
const KG = 0.45359237;
const isKg = () => S.settings.units === 'kg';
const U = () => isKg() ? 'kg' : 'lb';
const LEN = () => isKg() ? 'cm' : 'in';
const trimN = n => String(+(+n).toFixed(2));
const showW = lb => (lb === '' || lb == null || isNaN(+lb)) ? '' : trimN(isKg() ? +lb * KG : +lb);     // stored lb → shown
const fromW = v => (v === '' || v == null || isNaN(+v)) ? '' : trimN(isKg() ? +v / KG : +v);          // shown → stored lb
const roundLoad = lb => isKg() ? Math.round(lb * KG / 2.5) * 2.5 : r5(lb);                         // a worked-out load, plate-friendly
const fmtW = lb => `${showW(lb)} ${U()}`;
const fmtLoad = lb => `${trimN(roundLoad(lb))} ${U()}`;
const showLen = inch => (inch === '' || inch == null) ? '' : trimN(isKg() ? inch * 2.54 : inch);
const fromLen = v => (v === '' || v == null || isNaN(+v)) ? '' : (isKg() ? +v / 2.54 : +v);
// Sensible limits, so a slip of the thumb (0.0001, 99999) can't become a record. Values are in lb / inches / seconds.
const LIMITS = { weight: [0, 2000], reps: [0, 1000], time: [0, 4 * 3600], bw: [50, 700], waist: [15, 80], cal: [0, 20000], macro: [0, 2000] };
const inRange = (v, k) => v >= LIMITS[k][0] && v <= LIMITS[k][1];
const bookLoad = lb => isKg() ? `${lb} lb (${Math.round(lb * KG)} kg)` : `${lb} lb`;   // the book's fixed loads keep their pounds
// Merge saved or imported data over a blank state. Anything of the wrong type falls back to the default,
// so a damaged backup or an old save can't crash the app.
// Each step upgrades saved data by one version. Steps only add or reshape fields; they never drop logs, tests, or PRs.
const MIGRATIONS = {
  // v1 (first release) → v2: adds units, the welcome flag, and backup tracking. Anyone with data skips the welcome screen.
  1: d => {
    d.settings = Object.assign({ units: 'lb' }, d.settings || {});
    const hasData = d.done && Object.keys(d.done).length || (d.tests || []).length || (d.logs && Object.keys(d.logs).length);
    if (hasData) d.settings.welcomed = true;
    delete d.v; d.schemaVersion = 2; return d;
  },
};
function migrate(d) {
  let v = +d.schemaVersion || +d.v || 1;
  while (v < SCHEMA_VERSION && MIGRATIONS[v]) { try { d = MIGRATIONS[v](d) || d; } catch (e) { } v++; d.schemaVersion = v; }
  return d;
}
// Logged sets keep weight, reps and time only when they're real numbers inside the same limits as typing them in.
function cleanSet(x) {
  if (!x || typeof x !== 'object') return {};
  const ok = (v, k) => (v === '' || v == null) ? v : (isFinite(+v) && inRange(+v, k)) ? (typeof v === 'number' ? v : String(+v)) : '';
  const out = { ...x };
  if ('w' in out) out.w = ok(out.w, 'weight');
  if ('r' in out) out.r = ok(out.r, 'reps');
  if ('t' in out) out.t = ok(out.t, 'time');
  return out;
}
function hydrate(d) {
  const b = BLANK(); if (!d || typeof d !== 'object' || Array.isArray(d)) return b;
  if ((+d.schemaVersion || 0) > SCHEMA_VERSION) toast('This backup came from a newer version of the app. Update the app, then import it again.');
  // Drop keys that could tamper with object prototypes, at any depth, before anything reads the data.
  // Long strings are cut (names and labels to 200 characters, anything else to 5000), so one bad value can't stall the app.
  d = migrate(JSON.parse(JSON.stringify(d), (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined
    : typeof v === 'string' ? v.slice(0, (k === 'name' || k === 'label') ? 200 : 5000) : v));
  for (const k of Object.keys(b)) {
    const v = d[k], def = b[k];
    if (v === undefined) continue;
    if (Array.isArray(def)) b[k] = Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : def;
    else if (def && typeof def === 'object') b[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? Object.assign(def, v) : def;
    else if (def === null) b[k] = (v && typeof v === 'object') ? v : null;
    else b[k] = v;
  }
  if (b.timer && !(b.timer.end > 0)) b.timer = null;
  if (b.bt && !(Array.isArray(b.bt.segs) && b.bt.segs.length && b.bt.cfg)) b.bt = null;
  if (!b.clock || typeof b.clock !== 'object') b.clock = { start: null, acc: 0 };
  b.schemaVersion = SCHEMA_VERSION;
  if (!['lb', 'kg'].includes(b.settings.units)) b.settings.units = 'lb';
  if (!['M', 'F'].includes(b.settings.bracket)) b.settings.bracket = 'M';
  if (!['system', 'dark', 'light'].includes(b.settings.theme)) b.settings.theme = 'system';
  // Dates are real calendar days (YYYY-MM-DD), no more than a year ahead.
  const maxDay = (() => { const t = new Date(); t.setFullYear(t.getFullYear() + 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; })();
  const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s && s <= maxDay;
  const nn = v => (v === '' || v == null || !isFinite(+v) || +v < 0) ? null : +v;
  b.food = b.food.filter(f => isDay(f.date)).map(f => ({ ...f, cal: nn(f.cal), p: nn(f.p), c: nn(f.c), f: nn(f.f) }));
  b.body = b.body.map(x => ({ ...x, bw: (nn(x.bw) && inRange(+x.bw, 'bw')) ? +x.bw : null, waist: (nn(x.waist) && inRange(+x.waist, 'waist')) ? +x.waist : null })).filter(x => x.bw || x.waist);
  b.body = b.body.filter(x => isDay(x.date));
  b.tests = b.tests.filter(t => Object.prototype.hasOwnProperty.call(TESTS, t.type) && isFinite(+t.value) && isDay(t.date));
  b.routines = b.routines.filter(r => r.id && Array.isArray(r.items)).map(r => ({ ...r, name: String(r.name || 'Workout'), items: r.items.filter(i => i && i.name) }));
  b.runs = b.runs.filter(r => r.id && r.rid && isDay(r.date));
  // set arrays can have gaps (set 3 logged before set 2); keep the gaps as empty sets, never null
  for (const sid in b.logs) { const o = b.logs[sid]; if (!o || typeof o !== 'object' || Array.isArray(o)) { delete b.logs[sid]; continue; } for (const k in o) if (Array.isArray(o[k])) o[k] = Array.from(o[k], cleanSet); }
  b.extra = b.extra.filter(e => e.name && Array.isArray(e.sets) && isDay(e.date)).map(e => ({ ...e, sets: e.sets.map(cleanSet) }));
  b.combine = b.combine.filter(c => isDay(c.date)).map(c => ({ ...c, br: ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket }));
  // Lists are capped (newest kept), so a giant file can't make every screen crawl.
  for (const k of ['extra', 'tests', 'combine', 'food', 'body', 'routines', 'runs']) if (b[k].length > 20000) b[k] = b[k].slice(-20000);
  // Ids end up in links and attributes, so anything that isn't a plain token (as uid() makes) gets a fresh id.
  const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
  for (const k of ['extra', 'tests', 'combine', 'food', 'body', 'routines']) b[k].forEach(x => { if ('id' in x && !SAFE_ID.test(String(x.id))) x.id = uid(); });
  b.runs = b.runs.filter(r => SAFE_ID.test(String(r.id)) && SAFE_ID.test(String(r.rid)));
  return b;
}
let saveT;
// Writes are batched for 150 ms, and flushed at once when the app is hidden or closed, so nothing typed is lost.
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 150); }
function flush() { clearTimeout(saveT); saveT = null; S._saved = Date.now(); return DB.set('state', S); }
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
