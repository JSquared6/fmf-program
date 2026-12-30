// 11. v1.6.3: on an Android home-screen app, "Read the book (PDF)" hands the PDF to Chrome itself, because the
// in-app viewer that a new-window link opens ignores the links inside the PDF (the book's contents page).
// Everywhere else the link opens as before.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const $ = (app, s) => app.w.document.querySelector(s);
const click = (app, el) => {
  const ev = new app.w.MouseEvent('click', { bubbles: true, cancelable: true });
  el.dispatchEvent(ev);
  return ev;
};
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

async function train({ android, standalone, online = true }) {
  const app = keep(await boot());
  if (android)
    Object.defineProperty(app.w.navigator, 'userAgent', { get: () => ANDROID, configurable: true });
  app.w.matchMedia = q => ({
    matches: standalone && /standalone/.test(q),
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  Object.defineProperty(app.w.navigator, 'onLine', { get: () => online, configurable: true });
  app.get(
    `state.settings.welcomed = true; window.__went = []; openURL = u => window.__went.push(u)`,
  );
  app.w.open = (...args) => {
    app.w.__opened = args;
  };
  app.w.location.hash = '#more';
  await sleep(20); // v1.9.0: the book links live on More app.get('render()'); await sleep(5);
  return app;
}

describe('the book opens in Chrome on an Android home-screen app', () => {
  test('Android home-screen app: the PDF goes to Chrome, with the plain address as the fallback', async () => {
    const app = await train({ android: true, standalone: true });
    const ev = click(app, $(app, '.booklinks a[target="_blank"]'));
    expect(ev.defaultPrevented).toBe(true);
    const went = app.get('window.__went');
    expect(went.length).toBe(1);
    const pdf = new URL('book/FMF-Program.pdf', app.w.location.href).href;
    expect(went[0]).toBe(
      `intent://${new URL(pdf).host}${new URL(pdf).pathname}#Intent;scheme=${new URL(pdf).protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(pdf)};end`,
    );
  });

  test('Android in a Chrome tab, and any other phone or computer: the link opens as before', async () => {
    for (const env of [
      { android: true, standalone: false },
      { android: false, standalone: true },
      { android: false, standalone: false },
    ]) {
      const app = await train(env);
      const ev = click(app, $(app, '.booklinks a[target="_blank"]'));
      expect(ev.defaultPrevented, JSON.stringify(env)).toBe(false);
      expect(app.get('window.__went').length).toBe(0);
    }
  });

  test('the EPUB download is never sent to Chrome', async () => {
    const app = await train({ android: true, standalone: true });
    const ev = click(app, $(app, '.booklinks a[download]'));
    expect(ev.defaultPrevented).toBe(false);
    expect(app.get('window.__went').length).toBe(0);
  });

  test('offline, a book that was never saved shows the hint instead of going to Chrome', async () => {
    const app = await train({ android: true, standalone: true, online: false });
    app.w.caches = { match: () => Promise.resolve(undefined) };
    click(app, $(app, '.booklinks a[target="_blank"]'));
    await sleep(20);
    expect(app.get('window.__went').length).toBe(0);
    expect(app.w.document.body.textContent).toMatch(/saves to this phone the first time/);
  });

  test('offline, a saved book still goes to Chrome', async () => {
    const app = await train({ android: true, standalone: true, online: false });
    app.w.caches = { match: () => Promise.resolve({}) };
    click(app, $(app, '.booklinks a[target="_blank"]'));
    await sleep(20);
    expect(app.get('window.__went')[0]).toMatch(/^intent:\/\/.*FMF-Program\.pdf#Intent;/);
  });
});
