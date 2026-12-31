// Persistence, save-trouble warnings and the update banner (v1.6.0), against the real service worker.
// Every line should print PASS.  Run: node tests/suites/e2e-offline/harden.cjs
const path = require('path'),
  fs = require('fs'),
  http = require('http');
const { chromium } = require('../../playwright/browser');
const APP = process.env.APP || path.resolve(__dirname, '../../..');
const T = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
};
let swv = ''; // when set, sw.js is served as a "new version"
const srv = http
  .createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    let f = path.join(APP, u.slice(13) || 'index.html');
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    // like GitHub Pages: a missing file gets the site's 404.html, with status 404
    if (!fs.existsSync(f)) {
      r.writeHead(404, { 'content-type': 'text/html' });
      return r.end(
        fs.existsSync(path.join(APP, '404.html'))
          ? fs.readFileSync(path.join(APP, '404.html'))
          : '',
      );
    }
    let body = fs.readFileSync(f);
    if (u.endsWith('/sw.js') && swv)
      body = Buffer.from(body.toString().replace(/'fmf-v[0-9.]+'/, `'fmf-v${swv}'`));
    r.writeHead(200, {
      'content-type': T[path.extname(f)] || 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    r.end(body);
  })
  .listen(0, '127.0.0.1', async () => {
    const base = `http://127.0.0.1:${srv.address().port}/fmf-program/`;
    const b = await chromium.launch({
      showTips: true,
      headless: true,
    });
    const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      acceptDownloads: true,
    });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 120)));
    await p.addInitScript(() => {
      localStorage.setItem('fmf-notip', '1');
      window.__persist = 0;
      if (navigator.storage) {
        const real = navigator.storage.persist.bind(navigator.storage);
        navigator.storage.persist = () => {
          window.__persist++;
          return real();
        };
      }
    });
    let failed = 0;
    const ok = (name, v) => {
      if (!v) failed++;
      console.log((v ? 'PASS ' : 'FAIL ') + name);
    };
    const vis = s =>
      p.evaluate(s => {
        const e = document.querySelector(s);
        return !!e && !e.hidden && e.getClientRects().length > 0;
      }, s);
    // ---- 0. a link to an address that doesn't exist, on a phone that has never opened the app (no service worker yet)
    {
      const c0 = await b.newContext({ viewport: { width: 390, height: 844 } });
      const p0 = await c0.newPage();
      const e0 = [];
      p0.on('pageerror', e => e0.push(e.message));
      p0.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && e0.push(m.text()));
      await p0.addInitScript(() => localStorage.setItem('fmf-notip', '1'));
      await p0.goto(base + 'train/old-link');
      await p0.waitForURL(base, { timeout: 10000 }).catch(() => {});
      await p0
        .waitForFunction(
          () => typeof state === 'object' && !!document.querySelector('#view').children.length,
          null,
          { timeout: 10000 },
        )
        .catch(() => {});
      ok(
        'first visit to a wrong address: 404.html sends it to the app, which opens',
        p0.url() === base &&
          (await p0.evaluate(() => typeof state === 'object')) &&
          e0.length === 0,
      );
      await c0.close();
    }

    await p.goto(base);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload();
    await p.waitForFunction(
      () =>
        !!navigator.serviceWorker.controller &&
        typeof state === 'object' &&
        !document.querySelector('#splash'),
    );
    await p.evaluate(() => {
      state.settings.welcomed = true;
      save();
    });
    await p.goto(base + '#train');

    // ---- 1. persistence: not at launch, not for a settings change, once after real work
    ok('persist not requested at launch', (await p.evaluate(() => window.__persist)) === 0);
    await p.goto(base + '#settings');
    await p.click('#tipsOn');
    await p.waitForTimeout(400);
    ok(
      'persist not requested for a settings change',
      (await p.evaluate(() => window.__persist)) === 0,
    );
    // v1.9.0: no Log button. Open the first block with sets (as a tap on its header does), then check a set.
    await p.goto(base + '#s/c1-0-0');
    await p.evaluate(() => {
      const b = document.querySelector('.blk:has(.set)');
      b.dataset.touched = '1';
      b.classList.add('open');
    });
    await p.click('.blk.open .set .chk:not(.on)');
    await p.waitForTimeout(400);
    ok(
      'persist requested after the first logged set',
      (await p.evaluate(() => window.__persist)) === 1,
    );
    await p.click('.blk.open .set .chk:not(.on)');
    await p.waitForTimeout(400);
    ok('…and only once per launch', (await p.evaluate(() => window.__persist)) === 1);
    await p.evaluate(() => Rest.stop(true));

    // ---- 2. save trouble
    const setFail = (ls, idb) =>
      p.evaluate(
        ([ls, idb]) => {
          window.__ls = window.__ls || Storage.prototype.setItem;
          window.__put = window.__put || IDBObjectStore.prototype.put;
          Storage.prototype.setItem = ls
            ? function () {
                throw new DOMException('full', 'QuotaExceededError');
              }
            : window.__ls;
          IDBObjectStore.prototype.put = idb
            ? function () {
                throw new DOMException('full', 'QuotaExceededError');
              }
            : window.__put;
        },
        [ls, idb],
      );
    const saveNow = () =>
      p.evaluate(() => {
        state.extra.push({
          id: uid(),
          name: 'Front Squat',
          date: today(),
          sets: [{ w: '95', r: '5' }],
        });
        return flush();
      });
    await p.goto(base + '#train');
    await setFail(true, false);
    await saveNow();
    await p.waitForTimeout(200);
    ok('full localStorage alone (IndexedDB has the data): no warning', !(await vis('#saveWarn')));
    await setFail(false, true);
    await saveNow();
    await p.waitForTimeout(200);
    ok(
      'IndexedDB out of space but saved in the spare copy: early "almost out of space" warning',
      (await vis('#saveWarn')) && /almost out of space/.test(await p.textContent('#saveWarnT')),
    );
    await setFail(true, true);
    await saveNow();
    await p.waitForTimeout(200);
    const txt = await p.textContent('#saveWarnT');
    ok(
      'nothing saved, out of space: urgent warning in plain words',
      (await vis('#saveWarn')) &&
        /out of space/.test(txt) &&
        (await p.evaluate(() => document.querySelector('#saveWarn').classList.contains('urgent'))),
    );
    console.log('      "' + txt + '"');
    const [dl] = await Promise.all([
      p.waitForEvent('download', { timeout: 5000 }).catch(() => null),
      p.click('#saveWarnGo'),
    ]);
    ok(
      '"Save a backup" exports a backup while storage is full',
      !!dl && /fmf-backup-.*\.json/.test(dl.suggestedFilename()),
    );
    await p.click('#saveWarnX');
    await saveNow();
    await p.waitForTimeout(200);
    ok('"Not now" hides it, and the same problem does not nag again', !(await vis('#saveWarn')));
    await setFail(false, false);
    await saveNow();
    await p.waitForTimeout(300);
    ok(
      'saving recovers: warning cleared, "Saving works again" toast',
      !(await vis('#saveWarn')) && /Saving works again/.test(await p.textContent('#toast')),
    );

    // ---- 2b. installed, online, a wrong address: the service worker opens the app instead of the host's 404 page
    {
      const rsp = await p.goto(base + 'workouts/typo');
      await p
        .waitForFunction(
          () => typeof state === 'object' && !document.querySelector('#splash'),
          null,
          {
            timeout: 10000,
          },
        )
        .catch(() => {});
      ok(
        'installed, online, wrong address: the app opens at its own address',
        p.url() === base &&
          rsp.status() !== 404 &&
          (await p.evaluate(() => typeof state === 'object')),
      );
    }

    // ---- 2c. Wake Lock in a real browser: one lock during a session, none after
    await p.goto(base + '#s/c1-0-0');
    await p.waitForTimeout(400);
    const wl1 = await p.evaluate(() => ({
      supported: Awake.supported(),
      wanted: Awake.wanted,
      held: !!(Awake.lock && !Awake.lock.released),
    }));
    await p.goto(base + '#train');
    await p.waitForTimeout(300);
    const wl2 = await p.evaluate(() => ({
      wanted: Awake.wanted,
      held: !!(Awake.lock && !Awake.lock.released),
    }));
    ok(
      `wake lock: wanted in a session (${wl1.supported ? (wl1.held ? 'held' : 'refused by this browser, quietly') : 'not supported here'}), released after`,
      wl1.wanted && !wl2.wanted && !wl2.held,
    );

    // ---- 2d. a gym manual downloads whole, is kept in its own cache, and downloads again with no signal
    const manual = async () => {
      const [d] = await Promise.all([
        p.waitForEvent('download', { timeout: 10000 }),
        p.click('[data-manual] >> nth=1'),
      ]);
      const f = await d.path();
      return fs
        .readFileSync(f)
        .equals(fs.readFileSync(path.join(APP, 'manuals', d.suggestedFilename())));
    };
    const where = () =>
      p.evaluate(async () => {
        const o = [];
        for (const k of await caches.keys())
          for (const r of await (await caches.open(k)).keys())
            if (r.url.includes('/manuals/')) o.push(k);
        return o.join();
      });
    await p.goto(base + '#more/manuals');
    await p.waitForTimeout(300);
    ok(
      'manual: the first download is the whole file, kept only in the manuals cache',
      (await manual()) && (await where()) === 'fmf-manuals-v2',
    );
    await ctx.setOffline(true);
    ok('manual: it downloads again offline', await manual());
    await ctx.setOffline(false);

    // ---- 3. update banner: publish a new service worker while a workout is open
    await p.goto(base + '#s/c1-0-0');
    await p.evaluate(() => {
      window.__noReload = 1;
    });
    swv = '1.6.0-next';
    await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await p.waitForFunction(
      async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
      null,
      { timeout: 15000 },
    );
    await p.waitForTimeout(2500);
    ok(
      'new version waiting during a session: banner hidden, page not reloaded',
      !(await vis('#updBanner')) && (await p.evaluate(() => window.__noReload === 1)),
    );
    await p.goto(base + '#train');
    await p.evaluate(() => {
      state.timer = { end: Date.now() + 60000, total: 60, label: 'Rest' };
      Rest.ensure();
    });
    await p.waitForTimeout(2500);
    ok('rest timer running on Train: banner still hidden', !(await vis('#updBanner')));
    await p.evaluate(() => Rest.stop(true));
    await p.waitForTimeout(2500);
    ok(
      'workout over: "Update ready · Tap to refresh" shows',
      (await vis('#updBanner')) && /Update ready/.test(await p.textContent('#updBanner')),
    );
    await p.click('#updX');
    await p.waitForTimeout(2500);
    ok('✕ dismisses it for this launch', !(await vis('#updBanner')));
    await p.reload();
    await p.waitForSelector('#updBanner:not([hidden])');
    ok('…and the next launch offers it again', true);
    await Promise.all([p.waitForEvent('load', { timeout: 15000 }), p.click('#updGo')]);
    await p.waitForFunction(() => typeof state === 'object');
    const now = await p.evaluate(async () => (await caches.keys()).join(','));
    ok(
      'tap applies it: page reloads on the new version, data kept',
      /fmf-v1\.6\.0-next/.test(now) && (await p.evaluate(() => state.extra.length > 0)),
    );
    await p.goto(base + '#more/manuals');
    await p.waitForTimeout(300);
    await ctx.setOffline(true);
    ok(
      'manual: still saved after the app updates',
      (await where()) === 'fmf-manuals-v2' && (await manual()),
    );
    await ctx.setOffline(false);
    // ---- 4. a launch where data.js never arrives must not save anything over the real log
    {
      const x = await b.newContext({ serviceWorkers: 'block' }),
        q = await x.newPage();
      await q.addInitScript(() => localStorage.setItem('fmf-notip', '1'));
      const n = () => q.evaluate(() => [state.body.length, Object.keys(state.logs).length].join());
      await q.goto(base);
      await q.waitForTimeout(500);
      await q.evaluate(() => {
        loadSample();
        return flush();
      });
      await q.reload();
      await q.waitForTimeout(500);
      const want = await n();
      await q.route('**/data.js', r => r.abort());
      await q.reload();
      await q.waitForTimeout(500);
      await q.unroute('**/data.js');
      await q.reload();
      await q.waitForTimeout(500);
      ok(
        'a launch without data.js leaves the log as it was',
        !/^0/.test(want) && (await n()) === want,
      );
      await x.close();
    }
    ok('no page errors', errs.length === 0);
    if (errs.length) console.log(errs);
    if (failed) process.exitCode = 1;
    await b.close();
    srv.close();
  });
