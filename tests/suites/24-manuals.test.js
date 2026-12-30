// 24. v1.18.0: More → Gym Manuals. Every cycle's PDF is listed, the file is really there, and offline taps explain themselves.
import { describe, test, expect, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { boot, sleep } from './harness.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
async function open({ online = true } = {}) {
  const app = await boot();
  apps.push(app);
  Object.defineProperty(app.w.navigator, 'onLine', { get: () => online, configurable: true });
  app.get('state.settings.welcomed = true');
  app.w.location.hash = '#more/manuals';
  await sleep(20);
  app.get('render()');
  await sleep(5);
  return app;
}
// Cache storage, the network and the hand-over, each holding real text so a mix-up shows.
function rig(app, { saved = {}, net = {}, full = false } = {}) {
  const store = new Map(Object.entries(saved)),
    got = [],
    given = [];
  const name = u => String(u).split('/').pop(),
    body = t => ({ status: 200, blob: async () => t, clone: () => body(t) });
  app.w.caches = {
    open: async c => ({
      match: async u =>
        c === 'fmf-manuals-v2' && store.has(name(u)) ? body(store.get(name(u))) : undefined,
      put: async (u, r) => {
        if (full) throw new Error('QuotaExceededError');
        store.set(name(u), await r.blob());
      },
    }),
  };
  app.w.fetch = async u => {
    got.push(name(u));
    const r = net[name(u)];
    if (r === undefined) throw new TypeError('Failed to fetch');
    return typeof r === 'number' ? { status: r } : body(r);
  };
  app.w.__give = (b, n) => given.push([n, b]);
  app.get('saveBlob = (b, n) => window.__give(b, n)');
  return { store, got, given, toast: () => app.w.document.querySelector('#toast').textContent };
}
const F1 = 'FMF-Manual-1-Hypertrophy.pdf';
const tap = (app, el) => {
  const ev = new app.w.MouseEvent('click', { bubbles: true, cancelable: true });
  el.dispatchEvent(ev);
  return ev;
};

describe('gym manuals', () => {
  test('More lists it, and it has On-Ramp and all seven cycles, named as the program names them', async () => {
    const app = await open();
    const more = app.get('viewMore()');
    expect(more.split('href="#more/manuals"')).toHaveLength(2); // one way in, beside the book
    expect(more).toMatch(
      /Book and Gym Manuals[^]*FMF-Program\.pdf[^]*FMF-Program\.epub[^]*href="#more\/manuals"/,
    );
    expect($$(app, '[data-manual]')).toHaveLength(8);
    expect(app.get('MANUALS.slice(1).map(m => m.name)')).toEqual(
      app.get('TY.cycles.map(c => c.name)'),
    );
    expect(app.get('MANUALS.every(m => !!trackOf(m.k))')).toBe(true);
  });

  test('each button downloads a real PDF, with the size and page count shown', async () => {
    const app = await open();
    for (const m of app.get('MANUALS')) {
      const buf = fs.readFileSync(path.join(ROOT, 'manuals', m.file));
      expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(Math.round(buf.length / 1024), m.file).toBe(m.kb);
      const count = Math.max(
        ...[...buf.toString('latin1').matchAll(/\/Count (\d+)/g)].map(x => +x[1]),
      );
      expect(count, m.file).toBe(m.pages);
      const a = $$(app, '[data-manual]')[m.n],
        size = m.kb < 1000 ? `${Math.round(m.kb / 10) * 10} KB` : `${(m.kb / 1024).toFixed(1)} MB`;
      expect(a.closest('.man').textContent).toContain(`${m.pages} pages · ${size}`);
      expect(a.getAttribute('href')).toBe('manuals/' + m.file);
      expect(a.getAttribute('download')).toBe(m.file);
    }
  });

  test('the service worker and the app agree on the cache, and the manuals stay out of the install', async () => {
    const app = await open(),
      sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    expect(sw.match(/const MANUALS = '([^']+)'/)[1]).toBe(app.get('MANUAL_CACHE'));
    expect(sw.match(/const ASSETS = \[[^\]]*\]/)[0]).not.toMatch(/manuals\//);
  });

  test('the first download is one request, handed over and kept. The next one needs no network', async () => {
    const app = await open(),
      r = rig(app, { net: { [F1]: 'one' } }),
      b = $$(app, '[data-manual]')[1];
    expect(tap(app, b).defaultPrevented).toBe(true);
    tap(app, b);
    await sleep(10); // the second tap is ignored
    expect([r.got, r.given, r.store.get(F1)]).toEqual([[F1], [[F1, 'one']], 'one']);
    expect(b.textContent).toBe('Download');
    tap(app, b);
    await sleep(10);
    expect([r.got.length, r.given.length]).toEqual([1, 2]);
  });

  test('offline: a saved manual is handed over, one never saved says how to get it', async () => {
    const app = await open({ online: false }),
      r = rig(app, { saved: { [F1]: 'one', 'FMF-Manual-2-Power.pdf': 'two' } });
    tap(app, $$(app, '[data-manual]')[1]);
    await sleep(10);
    expect(r.given).toEqual([[F1, 'one']]);
    tap(app, $$(app, '[data-manual]')[3]);
    await sleep(10);
    expect(r.given).toHaveLength(1);
    expect(r.toast()).toMatch(/first time you download it with a signal/);
  });

  test('a missing file or a dropped signal says so, and never saves an error page as a PDF', async () => {
    const app = await open(),
      r = rig(app, { net: { [F1]: 404 } });
    tap(app, $$(app, '[data-manual]')[1]);
    await sleep(10);
    expect(r.toast()).toMatch(/not available right now/);
    tap(app, $$(app, '[data-manual]')[2]);
    await sleep(10);
    expect(r.toast()).toMatch(/Check your signal/);
    expect([r.given.length, r.store.size]).toEqual([0, 0]);
  });

  test('a full phone still gets the download, and is told no copy was kept', async () => {
    const app = await open(),
      r = rig(app, { net: { [F1]: 'one' }, full: true });
    tap(app, $$(app, '[data-manual]')[1]);
    await sleep(10);
    expect(r.given).toEqual([[F1, 'one']]);
    expect(r.toast()).toMatch(/could not keep a copy/);
  });

  test('an iPhone home-screen app opens the share sheet instead', async () => {
    const app = await open(),
      r = rig(app, { net: { [F1]: 'one' } }),
      shared = [];
    app.get('iosApp = () => true');
    app.w.navigator.canShare = () => true;
    app.w.navigator.share = async x => {
      shared.push(x.files[0].name);
    };
    tap(app, $$(app, '[data-manual]')[1]);
    await sleep(10);
    expect([shared, r.given]).toEqual([[F1], []]);
  });
});
