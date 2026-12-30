require('./notip');
// Speed budget (v1.7.0, UX review #10) on a throttled mid-range phone (Pixel 7 screen, 4x slower CPU), with a year of data:
// first open under 3 s, screen changes under 1 s, tap to visible response under 100 ms. Also: a later launch skips the splash.
// Serve the app first (python3 -m http.server 8765 in fmf-program), then: node speed.js
const { chromium, devices } = require('playwright');
const R = [];
const ok = (n, c, x = '') => R.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? ' · ' + x : ''}`);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // first open on a new phone: the full animation, then the welcome screen
  let t = Date.now();
  await p.goto('http://localhost:8765/');
  await p.waitForSelector('#view > *');
  const first = Date.now() - t;
  await p.waitForFunction(() => !document.querySelector('#splash'), null, { timeout: 8000 });
  const anim = Date.now() - t;
  // The app is built and ready under the animation; the animation itself is a fixed ~2.9 s on purpose (v1.6.3) and plays once.
  ok(
    'first open under 3 s (app ready under the opening animation)',
    first < 3000,
    `${first} ms, animation ends at ${anim} ms`,
  );
  // a year of data, then a later launch: no animation, straight to Train
  await p.evaluate(() => {
    const d = BLANK();
    d.settings.welcomed = true;
    d.settings.guideSeen = true;
    d.settings.splashSeen = true;
    d.settings.lastSeenVersion = APP_VERSION;
    const day = n => {
      const x = new Date();
      x.setDate(x.getDate() - 365 + n);
      return x.toISOString().slice(0, 10);
    };
    MAIN.forEach((id, n) => {
      d.done[id] = day(n);
      d.logs[id] = {
        _date: day(n),
        _names: { A: 'Bench Press' },
        A: Array.from({ length: 4 }, () => ({ w: '185', r: '5', ok: true })),
      };
    });
    for (let i = 0; i < 365; i++)
      for (let m = 0; m < 4; m++)
        d.food.push({
          id: 'f' + i + m,
          date: day(i),
          cal: 600,
          p: 40,
          c: 60,
          f: 20,
          label: 'Meal',
        });
    state = hydrate(d);
    return flush();
  });
  t = Date.now();
  await p.reload();
  await p.waitForSelector('#view .pickup, #view .cycles');
  const later = Date.now() - t;
  const splash = await p.evaluate(() => !!document.querySelector('#splash'));
  ok(
    'later launch opens to Train under 1 s, no opening animation',
    later < 1000 && !splash,
    `${later} ms`,
  );
  // screen changes (hash route to rendered screen)
  for (const h of [
    '#body',
    '#tests',
    '#combine',
    '#more',
    '#s/c1-0-0',
    '#settings',
    '#info/new',
    '#train',
  ]) {
    const ms = await p.evaluate(
      h =>
        new Promise(res => {
          const t0 = performance.now();
          location.hash = h;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => res(Math.round(performance.now() - t0))),
          );
        }),
      h,
    );
    ok(`screen change to ${h} under 1 s`, ms < 1000, `${ms} ms`);
  }
  // tap response: a set's check button in a session reacts on the next frame
  await p.evaluate(() => {
    location.hash = '#s/c1-0-0';
  });
  await p.waitForSelector('.set .chk', { state: 'attached' });
  const tap = await p.evaluate(
    () =>
      new Promise(res => {
        const b = document.querySelector('.set .chk');
        const t0 = performance.now();
        b.click();
        requestAnimationFrame(() =>
          res({
            ms: Math.round(performance.now() - t0),
            on: b.isConnected
              ? b.classList.contains('on')
              : document.querySelector('.set .chk').classList.contains('on'),
          }),
        );
      }),
  );
  ok("tap a set's check: visible response under 100 ms", tap.ms < 100 && tap.on, `${tap.ms} ms`);
  const tab = await p.evaluate(
    () =>
      new Promise(res => {
        const a = document.querySelector('.tabbar a[data-tab="progress"]');
        const t0 = performance.now();
        a.click();
        requestAnimationFrame(() =>
          requestAnimationFrame(() => res(Math.round(performance.now() - t0))),
        );
      }),
  );
  ok('tap a tab: new screen under 100 ms', tab < 100, `${tab} ms`);
  const sv = await p.evaluate(async () => {
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) {
      state.notes['speed'] = 'x' + i;
      await flush();
    }
    return Math.round((performance.now() - t0) / 10);
  });
  ok('a save with a year of data under 100 ms', sv < 100, `${sv} ms average`);
  ok('no script errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(R.join('\n'));
  process.exit(R.some(r => r.startsWith('FAIL')) ? 1 : 0);
})();
