/* FMF Program · Config, helpers, and storage (IndexedDB with a localStorage mirror). */
'use strict';

/* ======================= CONFIG ======================= */
// The book ships inside the app. Each file is saved on the phone the first time it's opened.
const BOOK_FILES = { pdf: 'book/FMF-Program.pdf', epub: 'book/FMF-Program.epub' };
const APP_VERSION = '1.6.3';
const SCHEMA_VERSION = 3;   // bump when the saved data shape changes, and add a step to MIGRATIONS
/* ======================= HELPERS ======================= */
const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);   // own keys only: never "__proto__" or "toString"
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r5 = n => Math.round(n / 5) * 5;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Anything that isn't a sane number of seconds (NaN, Infinity, or more than ~115 days) shows a dash, never "NaN:NaN" or "1e+22:00".
const mmss = s => { if (s == null || !isFinite(s) || Math.abs(s) > 1e7) return '—'; s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function parseTime(v, bareSeconds) {
  v = String(v || '').trim(); if (!v) return null;
  let m = v.match(/^(\d{1,3})[:.](\d{1,2})$/); if (m) return +m[1] * 60 + +m[2];
  m = v.match(/^\d{3,4}$/); if (m) { const n = v.padStart(4, '0'); return +n.slice(0, 2) * 60 + +n.slice(2); }
  m = v.match(/^\d{1,2}$/); if (m) return bareSeconds ? +v : +v * 60;
  return NaN;
}
// A real calendar day (YYYY-MM-DD), no more than a year ahead. Every saved date must pass this.
function isDay(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) return false;
  const t = new Date(); t.setFullYear(t.getFullYear() + 1);
  return s <= `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}
// A date typed into a form: blank means today; anything that isn't a real day is refused (null).
const formDay = v => { v = String(v || '').trim(); return !v ? today() : isDay(v) ? v : null; };
const fmtDate = d => { if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return ''; const [y, m, dd] = d.split('-'); return new Date(+y, +m - 1, +dd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };
// Colors and bar widths come from data attributes and are applied through the CSSOM, so the CSP needs no inline styles.
// Only a hex color or a theme variable is accepted as a color, and only 0–100 as a width.
const SAFE_COLOR = /^(#[0-9A-Fa-f]{3,8}|var\(--[a-z-]+\))$/;
function paint(root = document) {
  root.querySelectorAll('[data-c]').forEach(el => { if (SAFE_COLOR.test(el.dataset.c)) el.style.setProperty('--c', el.dataset.c); });
  root.querySelectorAll('[data-pct]').forEach(el => { const n = +el.dataset.pct; el.style.width = (isFinite(n) ? Math.max(0, Math.min(100, n)) : 0) + '%'; });
  root.querySelectorAll('[data-cols]').forEach(el => { const n = +el.dataset.cols; if (Number.isInteger(n) && n > 0 && n < 10) el.style.setProperty('--cols', n); });
}
// Big screens scale the page up (CSS zoom). Browsers differ on whether measured positions include that scale,
// so measure it: how many screen pixels one CSS pixel of a fixed element really takes. 1 almost everywhere.
function cssScale() {
  const p = document.createElement('div'); p.className = 'scale-probe'; document.body.appendChild(p);
  const k = p.getBoundingClientRect().left / 100; p.remove();
  return k > 0 && isFinite(k) ? k : 1;
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }
function confirmTap(btn, label, fn) {
  if (btn.dataset.armed) { delete btn.dataset.armed; fn(); return; }
  const old = btn.textContent; btn.dataset.armed = '1'; btn.textContent = label;
  setTimeout(() => { if (btn.isConnected && btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = old; } }, 3000);
}
/* ======================= STORAGE (IndexedDB, localStorage fallback) ======================= */
const DB = {
  db: null,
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
  // Writes both copies. Each write is all-or-nothing (a localStorage item or one IndexedDB transaction), so a failed
  // write leaves the last good copy in place instead of half-written data. Resolves true once at least one store holds it.
  // Trouble is reported to saveTrouble(), which tells the user in plain words and offers a backup.
  set(k, v) {
    let lsOk = true, lsErr = null, json = '';
    try { json = JSON.stringify(v); localStorage.setItem('fmf-' + k, json); } catch (e) { lsOk = false; lsErr = e; }
    if (!DB.db) { saveTrouble(lsOk, lsErr, null); return Promise.resolve(lsOk); }
    return new Promise(res => {
      let settled = false;
      const end = (ok, err) => { if (settled) return; settled = true; saveTrouble(ok, lsErr, err); res(ok); };
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(json || JSON.stringify(v)), k);
        tx.oncomplete = () => end(true, null);
        tx.onerror = tx.onabort = () => end(lsOk, tx.error || new Error('write failed'));
      } catch (e) { end(lsOk, e); }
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
// The phone (or the browser's share for this site) is out of space. Browsers name this differently.
const isQuota = e => !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
// After every save: nothing stored → an urgent warning; stored, but IndexedDB is out of space → an early warning;
// all fine → clear any warning. (A full localStorage alone isn't a warning: it's a small spare copy, and IndexedDB holds the data.)
function saveTrouble(saved, lsErr, idbErr) {
  if (typeof SaveWarn !== 'object') return;
  if (!saved) SaveWarn.show(isQuota(lsErr) || isQuota(idbErr) ? 'full' : 'failed');
  else if (isQuota(idbErr)) SaveWarn.show('low');
  else SaveWarn.ok();
}
const AFTER = {};   // per-view wiring, run after a view renders
const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION, done: {}, logs: {}, notes: {}, libDone: {}, extra: [], tests: [], combine: [], food: [], body: [], routines: [], runs: [],
  goals: { squat: '', hex: '', bench: '' },
  profile: { preferred: '', first: '', middle: '', last: '', birthday: '', gender: '' },   // optional, all on this phone
  settings: { bracket: 'M', theme: 'system', maint: '', protein: 'book', autoRest: true, keepAwake: true, units: 'lb', welcomed: false, installDismissed: '', tipShown: false, lastBackup: '', sample: false,
    guideSeen: false, start: '', tips: true, tipsSeen: {}, assessDismissed: false, remindFuel: true, remindFuelHour: 19, remindWeigh: true, remindWeighDays: 7, nudged: {}, entriesAtBackup: 0, sound: true },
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
const finN = x => isFinite(x) ? trimN(x) : '';   // a number as text, or blank when it overflowed
const showW = lb => (lb === '' || lb == null || !isFinite(+lb)) ? '' : finN(isKg() ? +lb * KG : +lb);     // stored lb → shown
const fromW = v => (v === '' || v == null || !isFinite(+v)) ? '' : finN(isKg() ? +v / KG : +v);          // shown → stored lb (never "Infinity")
const roundLoad = lb => isKg() ? Math.round(lb * KG / 2.5) * 2.5 : r5(lb);                         // a worked-out load, plate-friendly
const fmtW = lb => `${showW(lb)} ${U()}`;
const fmtLoad = lb => `${trimN(roundLoad(lb))} ${U()}`;
const showLen = inch => (inch === '' || inch == null || !isFinite(+inch)) ? '' : trimN(isKg() ? inch * 2.54 : inch);
const fromLen = v => (v === '' || v == null || !isFinite(+v)) ? '' : (isKg() ? +v / 2.54 : +v);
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
  // v2 → v3 (app 1.6.0): first-run guide, profile, tips and reminders. People already set up don't see the guide again.
  2: d => {
    d.settings = d.settings && typeof d.settings === 'object' ? d.settings : {};
    if (d.settings.welcomed) { d.settings.guideSeen = true; if (!d.settings.start) d.settings.start = 'free'; }
    d.schemaVersion = 3; return d;
  },
};
// A saved schema number, read safely (a crafted file can put an object here that can't become a number).
const schemaOf = v => (typeof v === 'number' || typeof v === 'string') ? (+v || 0) : 0;
function migrate(d) {
  let v = +d.schemaVersion || +d.v || 1;
  while (v < SCHEMA_VERSION && MIGRATIONS[v]) { try { d = MIGRATIONS[v](d) || d; } catch (e) { } v++; d.schemaVersion = v; }
  return d;
}
// Logged sets keep weight, reps and time only when they're real numbers inside the same limits as typing them in.
// Weights keep 2 decimals; reps and seconds are whole numbers (so nothing like "3e-323 reps" can ever show).
const SET_NORM = { weight: n => +n.toFixed(2) || 0, reps: n => Math.round(n) || 0, time: n => Math.round(n) || 0 };
function cleanSet(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const ok = (v, k) => (v === '' || v == null) ? v : (isFinite(+v) && inRange(+v, k)) ? (typeof v === 'number' ? SET_NORM[k](v) : String(SET_NORM[k](+v))) : '';
  const out = { ...x };
  if ('w' in out) out.w = ok(out.w, 'weight');
  if ('r' in out) out.r = ok(out.r, 'reps');
  if ('t' in out) out.t = ok(out.t, 'time');
  return out;
}
function hydrate(d) {
  const b = BLANK(); if (!d || typeof d !== 'object' || Array.isArray(d)) return b;
  if (schemaOf(d.schemaVersion) > SCHEMA_VERSION) toast('This backup came from a newer version of the app. Update the app, then import it again.');
  // Drop keys that could tamper with object prototypes, at any depth, before anything reads the data.
  // Long strings are cut (names and labels to 200 characters, anything else to 5000), so one bad value can't stall the app.
  // toString / valueOf keys are dropped too: an object carrying them can't be turned into text or a number.
  d = migrate(JSON.parse(JSON.stringify(d), (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype' || k === 'toString' || k === 'valueOf') ? undefined
    : typeof v === 'string' ? v.slice(0, (k === 'name' || k === 'label') ? 200 : 5000) : v));
  for (const k of Object.keys(b)) {
    const v = d[k], def = b[k];
    if (v === undefined) continue;
    if (Array.isArray(def)) b[k] = Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : def;
    else if (def && typeof def === 'object') b[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? Object.assign(def, v) : def;
    else if (def === null) b[k] = (v && typeof v === 'object') ? v : null;
    else b[k] = v;
  }
  const fin = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
  // Rest timer: a real end time, a sane length and a text label, or no timer at all.
  if (b.timer) b.timer = (fin(b.timer.end, 1, 8.64e15) && fin(b.timer.total, 0, 1e7)) ? { end: b.timer.end, total: b.timer.total, label: typeof b.timer.label === 'string' ? b.timer.label : 'Rest' } : null;
  b.bt = cleanBt(b.bt, fin);
  b.clock = { start: fin(b.clock && b.clock.start, 0, 8.64e15) ? b.clock.start : null, acc: fin(b.clock && b.clock.acc, 0, 8.64e15) ? b.clock.acc : 0 };
  if (b.cbDraft && (typeof b.cbDraft !== 'object' || Array.isArray(b.cbDraft))) b.cbDraft = null;
  b.schemaVersion = SCHEMA_VERSION;
  if (!['lb', 'kg'].includes(b.settings.units)) b.settings.units = 'lb';
  if (!['M', 'F'].includes(b.settings.bracket)) b.settings.bracket = 'M';
  if (!['system', 'dark', 'light'].includes(b.settings.theme)) b.settings.theme = 'system';
  b.settings.maint = numText(b.settings.maint, 'cal', n => Math.round(n));
  // v1.6.0 settings: guide, tips, assessment prompt, reminders
  const st = b.settings, bool = (v, d) => typeof v === 'boolean' ? v : d;
  st.guideSeen = bool(st.guideSeen, false); st.tips = bool(st.tips, true); st.assessDismissed = bool(st.assessDismissed, false);
  st.remindFuel = bool(st.remindFuel, true); st.remindWeigh = bool(st.remindWeigh, true); st.sound = bool(st.sound, true); st.tipShown = bool(st.tipShown, false);
  if (!['', 'entry', 'onramp', 'pick', 'free'].includes(st.start)) st.start = '';
  st.remindFuelHour = Number.isInteger(st.remindFuelHour) && st.remindFuelHour >= 5 && st.remindFuelHour <= 23 ? st.remindFuelHour : 19;
  st.remindWeighDays = [1, 3, 7, 14].includes(st.remindWeighDays) ? st.remindWeighDays : 7;
  st.entriesAtBackup = Number.isInteger(st.entriesAtBackup) && st.entriesAtBackup >= 0 ? st.entriesAtBackup : 0;
  for (const k of ['tipsSeen', 'nudged']) { const o = st[k]; st[k] = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const [x, v] of Object.entries(o)) if (/^[a-z]{1,20}$/.test(x) && (v === true || isDay(v))) st[k][x] = v; }
  // profile: short text only, a real birthday, gender M / F or blank
  for (const k of ['preferred', 'first', 'middle', 'last']) b.profile[k] = typeof b.profile[k] === 'string' ? b.profile[k].slice(0, 40) : '';
  if (!isDay(b.profile.birthday)) b.profile.birthday = '';
  if (!['M', 'F'].includes(b.profile.gender)) b.profile.gender = '';
  for (const g of ['squat', 'hex', 'bench']) b.goals[g] = numText(b.goals[g], 'weight', trimN);
  const nn = v => (v === '' || v == null || !isFinite(+v) || +v < 0) ? null : +v;
  if (b.settings.lastBackup !== '' && !isDay(b.settings.lastBackup)) b.settings.lastBackup = '';
  for (const k of Object.keys(b.done)) if (b.done[k] !== true && !isDay(b.done[k])) delete b.done[k];
  for (const k of Object.keys(b.notes)) if (typeof b.notes[k] !== 'string') delete b.notes[k];
  const food = (v, k) => (nn(v) == null || !inRange(+v, k)) ? null : roundFood(+v, k);
  b.food = b.food.filter(f => isDay(f.date)).map(f => ({ ...f, cal: food(f.cal, 'cal'), p: food(f.p, 'macro'), c: food(f.c, 'macro'), f: food(f.f, 'macro'), label: typeof f.label === 'string' ? f.label : '' }));
  b.body = b.body.map(x => ({ ...x, bw: (nn(x.bw) && inRange(+x.bw, 'bw')) ? +x.bw : null, waist: (nn(x.waist) && inRange(+x.waist, 'waist')) ? +x.waist : null })).filter(x => x.bw || x.waist);
  b.body = b.body.filter(x => isDay(x.date));
  b.tests = b.tests.filter(t => own(TESTS, t.type) && isDay(t.date)).map(t => ({ ...t, value: testValue(TESTS[t.type].unit, t.value) })).filter(t => t.value != null);
  // Custom workouts: every field is text, as the editor saves it (sets 1–10), so no screen meets an object or a number.
  const txt = v => typeof v === 'string' ? v : (typeof v === 'number' && Math.abs(v) < 1e6) ? String(+v.toFixed(2)) : '';   // never "5e-324" or "1e+21"
  b.routines = b.routines.filter(r => r.id && Array.isArray(r.items)).map(r => ({ ...r, name: typeof r.name === 'string' && r.name ? r.name : 'Workout', notes: txt(r.notes),
    items: r.items.filter(i => i && typeof i === 'object' && typeof i.name === 'string' && i.name).map(i => ({ ...i, sets: String(Math.min(10, Math.max(1, parseInt(i.sets) || 3))), reps: txt(i.reps), rest: txt(i.rest), load: txt(i.load) })) }));
  b.runs = b.runs.filter(r => r.id && r.rid && isDay(r.date)).map(r => ('notes' in r ? { ...r, notes: txt(r.notes) } : r));
  // set arrays can have gaps (set 3 logged before set 2); keep the gaps as empty sets, never null
  for (const sid in b.logs) {
    const o = b.logs[sid]; if (!o || typeof o !== 'object' || Array.isArray(o)) { delete b.logs[sid]; continue; }
    if ('_date' in o && !isDay(o._date)) delete o._date;
    if ('_names' in o) { const n = o._names; if (!n || typeof n !== 'object' || Array.isArray(n)) o._names = {}; else for (const k of Object.keys(n)) if (typeof n[k] !== 'string') delete n[k]; }
    for (const k in o) { if (Array.isArray(o[k])) o[k] = Array.from(o[k], cleanSet); else if (!k.startsWith('_')) delete o[k]; }   // set lists are lists
  }
  b.extra = b.extra.filter(e => typeof e.name === 'string' && e.name && Array.isArray(e.sets) && isDay(e.date)).map(e => ({ ...e, sets: e.sets.map(cleanSet) }));
  // a Combine total is recomputed from its scores, never trusted as saved
  b.combine = b.combine.filter(c => isDay(c.date)).map(c => ({ ...c, tot: (c.fields && typeof c.fields === 'object' && !Array.isArray(c.fields)) ? cbScore(c.fields, ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket).tot : 0, br: ['M', 'F'].includes(c.br) ? c.br : b.settings.bracket, fields: (c.fields && typeof c.fields === 'object' && !Array.isArray(c.fields)) ? c.fields : {} }));
  // Lists are capped (newest kept), so a giant file can't make every screen crawl.
  for (const k of ['extra', 'tests', 'combine', 'food', 'body', 'routines', 'runs']) if (b[k].length > 20000) b[k] = b[k].slice(-20000);
  // Ids end up in links and attributes, so anything that isn't a plain token (as uid() makes) gets a fresh id.
  const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
  const okId = v => SAFE_ID.test(String(v)) && !(String(v) in Object.prototype);   // never "constructor", "toString", …
  for (const k of ['extra', 'tests', 'combine', 'food', 'body', 'routines']) b[k].forEach(x => { if ('id' in x && !okId(x.id)) x.id = uid(); });
  b.runs = b.runs.filter(r => okId(r.id) && okId(r.rid));
  return b;
}
// A typed number saved as text (maintenance calories, Strength Ladder goals): kept only inside its limits, else blank.
function numText(v, k, norm) { if (v === '' || v == null || typeof v === 'object' || typeof v === 'boolean') return ''; const n = +String(v).trim(); return (String(v).trim() !== '' && isFinite(n) && inRange(n, k)) ? String(norm(n)) : ''; }
// Calories are whole numbers, grams keep one decimal.
const roundFood = (n, k) => k === 'cal' ? Math.round(n) : Math.round(n * 10) / 10;
// A test result inside the same limits as the Log a Test form, rounded the same way; null when it can't be one.
const TEST_LIMITS = { lb: [1, 2000], time: [1, 4 * 3600], in: [12, 180], reps: [0, 2000] };
function testValue(unit, v) {
  if (v === '' || v == null || typeof v === 'object' || typeof v === 'boolean') return null;
  let n = +v; if (!isFinite(n)) return null;
  n = unit === 'reps' || unit === 'time' ? Math.round(n) : Math.round(n * 100) / 100;
  const lim = TEST_LIMITS[unit] || [0, 2000];
  return n >= lim[0] && n <= lim[1] && (n > 0 || unit === 'reps') ? n : null;
}
// The workout timer (clock.js) is rebuilt from its setup, never trusted as saved: bad numbers can't hang or crash it.
function cleanBt(bt, fin) {
  if (!bt || typeof bt !== 'object' || Array.isArray(bt)) return null;
  const cfg = cleanCfg(bt.cfg); if (!cfg) return null;
  const segs = buildSegs(cfg); if (!segs.length) return null;
  const i = Number.isInteger(bt.i) && bt.i >= 0 && bt.i <= segs.length ? bt.i : 0;
  // the hold names a set to fill in when the timer ends; it must point at a real session slot, never at __proto__
  const h = bt.hold, slot = v => typeof v === 'string' && v && v.length <= 200 && !['__proto__', 'constructor', 'prototype'].includes(v);
  const hold = h && typeof h === 'object' && slot(h.sid) && slot(h.key) && Number.isInteger(h.k) && h.k >= 0 && h.k < 100
    ? { sid: h.sid, key: h.key, k: h.k, name: typeof h.name === 'string' ? h.name : '' } : null;
  return {
    label: typeof bt.label === 'string' ? bt.label : (cfg.label || 'Timer'), cfg, segs, i,
    segStart: fin(bt.segStart, 0, 8.64e15) ? bt.segStart : null, segAcc: fin(bt.segAcc, 0, 8.64e15) ? bt.segAcc : 0,
    startedAt: fin(bt.startedAt, 0, 8.64e15) ? bt.startedAt : null,
    laps: Array.isArray(bt.laps) ? bt.laps.slice(0, segs.length).map(x => fin(x, 0, 8.64e12) ? x : null) : [],
    done: bt.done === true || i >= segs.length, hold,
  };
}
// Ask the browser to keep this app's data even when the phone runs low on space (otherwise iOS and Android may clear
// a site's storage under pressure). Browsers grant it more readily, and Firefox only asks the user, after real use,
// so it's asked once per launch: after the first save that holds the user's own work (a set, a finished session,
// food, a test, a Combine score), and after an import. Never at launch with nothing done.
let persistAsked = false;
const hasOwnWork = () => !S.settings.sample && (Object.keys(S.done).length > 0 || (typeof entryCount === 'function' && entryCount() > 0));
async function askPersist() {
  if (persistAsked) return; persistAsked = true;
  try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch (e) { }
}
async function storageStatus() {
  const out = { persisted: 'Unknown on this browser', use: 'Unknown on this browser' };
  try {
    if (navigator.storage && navigator.storage.persisted) out.persisted = (await navigator.storage.persisted()) ? "Yes. The browser won't clear it to make room." : 'Not yet. Keep backing up.';
    if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (isFinite(e.usage)) out.use = `${(e.usage / 1048576).toFixed(1)} MB${isFinite(e.quota) && e.quota ? ` of ${e.quota > 2 ** 30 ? (e.quota / 2 ** 30).toFixed(1) + ' GB' : (e.quota / 1048576).toFixed(0) + ' MB'} allowed` : ''}`; }
  } catch (e) { }
  return out;
}
let saveT;
// Writes are batched for 150 ms, and flushed at once when the app is hidden or closed, so nothing typed is lost.
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 150); }
function flush() {
  clearTimeout(saveT); saveT = null; S._saved = Date.now();
  if (!persistAsked && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) { try { if (hasOwnWork()) askPersist(); } catch (e) { } }
  const p = DB.set('state', S); p.then(ok => { if (ok && DB.bc) try { DB.bc.postMessage('saved'); } catch (e) { } });
  return p;
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
