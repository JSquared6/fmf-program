// 16. v1.10.0: More → Gym Manuals. Every cycle's PDF is listed, the file is really there, and offline taps explain themselves.
import { describe, test, expect, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { boot, sleep } from './harness.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
let apps = [];
afterEach(() => { apps.forEach(a => a.close()); apps = []; });
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
async function open({ online = true } = {}) {
  const app = await boot(); apps.push(app);
  Object.defineProperty(app.w.navigator, 'onLine', { get: () => online, configurable: true });
  app.get('S.settings.welcomed = true');
  app.w.location.hash = '#more/manuals'; await sleep(20); app.get('render()'); await sleep(5);
  return app;
}
const tap = (app, el) => { const ev = new app.w.MouseEvent('click', { bubbles: true, cancelable: true }); el.dispatchEvent(ev); return ev; };

describe('gym manuals', () => {
  test('More lists it, and it has On-Ramp and all seven cycles, named as the program names them', async () => {
    const app = await open();
    expect(app.get('viewMore()')).toContain('href="#more/manuals"');
    expect($$(app, '[data-manual]')).toHaveLength(8);
    expect(app.get('MANUALS.slice(1).map(m => m.name)')).toEqual(app.get('TY.cycles.map(c => c.name)'));
    expect(app.get('MANUALS.every(m => own(COLORS, m.k))')).toBe(true);
  });

  test('each button downloads a real PDF, with the size and page count shown', async () => {
    const app = await open();
    for (const m of app.get('MANUALS')) {
      const buf = fs.readFileSync(path.join(ROOT, 'manuals', m.file));
      expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(Math.round(buf.length / 1024), m.file).toBe(m.kb);
      const count = Math.max(...[...buf.toString('latin1').matchAll(/\/Count (\d+)/g)].map(x => +x[1]));
      expect(count, m.file).toBe(m.pages);
      const a = $$(app, '[data-manual]')[m.n];
      expect(a.getAttribute('href')).toBe('manuals/' + m.file);
      expect(a.getAttribute('download')).toBe(m.file);
    }
  });

  test('the service worker keeps the manuals out of the install and in their own cache', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    expect(sw.match(/const ASSETS = \[[^\]]*\]/)[0]).not.toMatch(/manuals\//);
    expect(sw).toMatch(/k !== MANUALS/);
  });

  test('with a signal the link works as a plain download, and the app saves its own copy', async () => {
    const app = await open();
    app.get('window.__got = []; window.fetch = u => (window.__got.push(u), Promise.resolve())');
    expect(tap(app, $$(app, '[data-manual]')[0]).defaultPrevented).toBe(false);
    expect(app.get('window.__got')[0]).toMatch(/manuals\/FMF-Manual-0-On-Ramp\.pdf$/);
  });

  test('offline: a manual never saved says so, a saved one downloads', async () => {
    const app = await open({ online: false });
    app.get('window.__opened = []; saveBlob = (b, name) => window.__opened.push(name)');
    app.w.caches = { match: () => Promise.resolve(undefined) };
    expect(tap(app, $$(app, '[data-manual]')[1]).defaultPrevented).toBe(true); await sleep(10);
    expect(app.get('window.__opened')).toEqual([]);
    expect(app.w.document.querySelector('#toast').textContent).toMatch(/first time you download it with a signal/);
    app.w.caches = { match: () => Promise.resolve({ blob: () => Promise.resolve({}) }) };
    tap(app, $$(app, '[data-manual]')[1]); await sleep(10);
    expect(app.get('window.__opened')).toEqual(['FMF-Manual-1-Hypertrophy.pdf']);
  });
});
