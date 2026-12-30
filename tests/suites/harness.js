// Boots the real, unmodified FMF Program scripts inside jsdom, with a fake IndexedDB.
// Nothing here changes app code; it only provides browser APIs jsdom lacks and helpers to drive import/export.
import { JSDOM } from 'jsdom';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { appScripts } from './app-scripts.js';

// FMF_APP points the harness at another copy of the app (tools/compare-behavior.mjs uses it to run an older version).
export const APP = process.env.FMF_APP || path.resolve(import.meta.dirname, '../..');
const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
const code = appScripts(APP, html);

export const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Start the app. Pass `idb` and `ls` (a plain object of localStorage contents) to simulate a reload of the same phone.
 * `before` runs before any app script loads; `early` runs after they load but before the saved data is read.
 */
export async function boot({ idb = new IDBFactory(), ls = {}, before = null, early = null } = {}) {
  const dom = new JSDOM(html, {
    url: 'https://jsquared6.github.io/fmf-program/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  // fmf-notip: the app's switch for automated tests (no "save it as an app" tip sheet popping up mid-test)
  for (const [k, v] of Object.entries({ 'fmf-notip': '1', ...ls })) w.localStorage.setItem(k, v);
  w.indexedDB = idb;
  w.IDBKeyRange = IDBKeyRange;
  // Reduced motion, so the opening animation never runs: start-up finishes (What's new check included) before a test begins.
  w.matchMedia = q => ({
    matches: /reduced-motion: reduce/.test(q),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  });
  w.scrollTo = () => {};
  // CSS.escape exists in every browser the app targets, but not in jsdom (CSSOM spec algorithm).
  if (!w.CSS) w.CSS = {};
  if (!w.CSS.escape)
    w.CSS.escape = v => {
      const s = String(v);
      let r = '';
      for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        if (c === 0) r += '\uFFFD';
        else if (
          (c >= 1 && c <= 31) ||
          c === 127 ||
          (i === 0 && c >= 48 && c <= 57) ||
          (i === 1 && c >= 48 && c <= 57 && s.charCodeAt(0) === 45)
        )
          r += '\\' + c.toString(16) + ' ';
        else if (i === 0 && c === 45 && s.length === 1) r += '\\' + s[i];
        else if (
          c >= 128 ||
          c === 45 ||
          c === 95 ||
          (c >= 48 && c <= 57) ||
          (c >= 65 && c <= 90) ||
          (c >= 97 && c <= 122)
        )
          r += s[i];
        else r += '\\' + s[i];
      }
      return r;
    };
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  // Export plumbing: record every object URL made and revoked, and every download click.
  const urls = { created: new Map(), revoked: [], clicks: [] };
  let n = 0;
  w.URL.createObjectURL = blob => {
    const u = `blob:https://jsquared6.github.io/${++n}`;
    urls.created.set(u, blob);
    return u;
  };
  w.URL.revokeObjectURL = u => urls.revoked.push(u);
  w.HTMLAnchorElement.prototype.click = function () {
    urls.clicks.push({ href: this.href, download: this.download });
  };
  const errors = [];
  w.addEventListener('error', e => errors.push(e.error || e.message));
  w.addEventListener('unhandledrejection', e => errors.push(e.reason));
  // Classic scripts in one realm share top-level const/let, exactly as <script> tags do in a browser.
  const ctx = dom.getInternalVMContext();
  if (before) before(w);
  for (const [name, src] of code) new vm.Script(src, { filename: name }).runInContext(ctx);
  if (early) early(w);
  // main.js starts the app asynchronously (open DB, read state, render)
  for (
    let i = 0;
    i < 50 &&
    !w.eval(
      'typeof state !== "undefined" && DB.db !== undefined && document.querySelector("#view").children.length',
    );
    i++
  )
    await sleep(20);
  const app = {
    dom,
    w,
    idb,
    urls,
    errors,
    get: expr => w.eval(expr),
    get state() {
      return w.eval('state');
    },
    toast: () => w.document.querySelector('#toast').textContent,
    /** Clean copy of the saved state for deep comparison (drops the save timestamp). */
    snapshot() {
      const s = JSON.parse(JSON.stringify(w.eval('state')));
      delete s._saved;
      return s;
    },
    /** Write the in-memory state to both stores now and wait for IndexedDB. */
    async flush() {
      w.eval('flush()');
      await sleep(60);
    },
    /** Contents of both stores (v1.7.0 layout: `meta` plus month chunks), each joined back into one state as JSON. null when empty. */
    async stored() {
      const join = (meta, chunks) =>
        meta ? JSON.stringify(w.eval('joinState')(meta, chunks)) : null;
      const lsGet = k => {
        try {
          return JSON.parse(w.localStorage.getItem('fmf-' + k));
        } catch (e) {
          return null;
        }
      };
      const lsMeta = lsGet('meta');
      const ls = join(lsMeta, ((lsMeta && lsMeta.months) || []).map(lsGet).filter(Boolean));
      const db = w.eval('DB.db');
      const get = k =>
        new Promise(res => {
          const rq = db.transaction('kv').objectStore('kv').get(k);
          rq.onsuccess = () => res(rq.result ?? null);
          rq.onerror = () => res(null);
        });
      let idb = null;
      if (db) {
        const meta = await get('meta');
        if (meta)
          idb = join(meta, (await Promise.all((meta.months || []).map(get))).filter(Boolean));
      }
      return { ls, idb };
    },
    /** The old single copy (`state`, before v1.7.0) in each store. */
    async legacy() {
      const db = w.eval('DB.db');
      const idb = db
        ? await new Promise(res => {
            const rq = db.transaction('kv').objectStore('kv').get('state');
            rq.onsuccess = () => res(rq.result ?? null);
            rq.onerror = () => res(null);
          })
        : null;
      return { ls: w.localStorage.getItem('fmf-state'), idb };
    },
    lsDump() {
      const o = {};
      for (let i = 0; i < w.localStorage.length; i++) {
        const k = w.localStorage.key(i);
        o[k] = w.localStorage.getItem(k);
      }
      return o;
    },
    /** Import a backup exactly as the Settings file picker does. Resolves after the reader, toast and save settle. */
    async importText(text, { name = 'fmf-backup.json', type = 'application/json' } = {}) {
      const file = text instanceof w.File ? text : new w.File([text], name, { type });
      const input = { files: [file], value: 'C:\\fakepath\\' + name };
      const before = this.toast();
      w.eval('importData')({ target: input });
      for (let i = 0; i < 100 && this.toast() === before; i++) await sleep(10);
      await sleep(250); // save() is batched for 150 ms
      return { toast: this.toast(), inputValue: input.value };
    },
    /** Visit every screen and return the rendered HTML of each, plus any errors raised while rendering. */
    async visitAll(extra = []) {
      const out = {};
      const ids = w.eval(
        '({ r: state.routines.map(r => r.id), s: Object.keys(SESS).slice(0, 6) })',
      );
      const routes = [
        '#train',
        '#body',
        '#combine',
        '#tests',
        '#progress',
        '#more',
        '#settings',
        '#my',
        '#glossary',
        '#flows',
        '#ex',
        '#info/tests',
        '#info/nutrition',
        '#info/subs',
        ...ids.r.flatMap(r => [
          `#my/run/${encodeURIComponent(r)}`,
          `#my/edit/${encodeURIComponent(r)}`,
        ]),
        ...ids.s.map(s => `#s/${s}`),
        ...extra,
      ];
      for (const r of routes) {
        w.location.hash = r;
        await sleep(5);
        try {
          w.eval('render()');
          out[r] = w.document.querySelector('#view').innerHTML;
        } catch (e) {
          out[r] = new Error(`${r}: ${e.message}`);
        }
      }
      return out;
    },
    close() {
      w.close();
    },
  };
  return app;
}

/** A realistic populated state, built by the app itself (the built-in sample plus one of every other kind,
 *  and meals from before v1.30.0, which stay in the data). */
export async function populated(opts) {
  const app = await boot(opts);
  app.get(`loadSample(); state.notes['entry-0-0'] = 'note'; state.extra.push({ id: uid(), date: today(), name: 'Extra lift', notes: 'n', sets: [{ w: '100', r: '5' }] });
    state.goals = { squat: '300', dead: '390', hex: '400', bench: '225' }; state.settings.maint = '2800';
    state.fuel.push({ id: uid(), date: addDays(today(), -1), b: [650, 45, 70, 18], l: [800, 55, 85, 25] }, { id: uid(), date: today(), b: [600, 40, 60, 20], x: [{ id: uid(), name: 'Shake', v: [160, 30, 6, 3] }] }); save();`);
  await app.flush();
  return app;
}
