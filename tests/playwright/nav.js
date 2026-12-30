// v1.14.0 navigation in a real browser: Back (the ← button and the phone's own) always goes to the screen you were just on.
// Serve the app at http://localhost:8765/ first (python3 -m http.server 8765 from the repo root).
const { chromium } = require('playwright');
let bad = 0;
const ok = (n, c, x) => {
  if (!c) bad++;
  console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : '  ' + JSON.stringify(x)));
};
(async () => {
  const b = await chromium.launch(),
    c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }),
    p = await c.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    try {
      localStorage.setItem('fmf-notip', '1');
    } catch (e) {}
  });
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    loadSample();
    state.settings.tips = false;
    state.settings.splashSeen = true;
    save();
    return flush();
  });
  await p.goto('about:blank');
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(600);
  const at = () => p.evaluate(() => location.hash || '#train');
  const w = () => p.waitForTimeout(90);
  const tap = async s => {
    await p.locator(s).first().click();
    await w();
  };
  const tab = t => tap(`.tabbar [data-tab="${t}"]`);
  const back = async () => {
    await p.evaluate(() => history.back());
    await w();
    await w();
  };
  const is = async (n, h) => {
    const a = await at();
    ok(n, a === h, a);
  };
  const label = () => p.locator('#view [data-back]').first().textContent();

  await tap('#mapBtn');
  await tap('.sess >> nth=6');
  ok('opened a session from the map', /^#s\//.test(await at()));
  await tap('.s-strip .back');
  await is('session ← returns to Program map, not Train', '#map');
  await back();
  await is('phone back then returns to Train (no bounce to the session)', '#train');

  await tap('#startBtn');
  await tap('#sMenu');
  const s1 = await at();
  await back();
  ok(
    'phone back closes an open sheet',
    !(await p.evaluate(() => document.querySelector('#sheet').open)),
  );
  await is('and stays on the session', s1);
  await tap('#sMenu');
  await tap('#sheetBody a[href^="#s/"]:last-child');
  ok('skipped to another session', (await at()) !== s1 && /^#s\//.test(await at()));
  await back();
  await is('back from a skipped-to session goes to Train', '#train');

  await tab('more');
  await tap('a[href="#more/workouts"]');
  await tap('a[href="#lib/hotel"]');
  ok('label names the last screen', /Additional Workouts/.test(await label()), await label());
  await tap('#view .back');
  await tap('#view .back');
  await is('two ← taps reach More', '#more');
  await back();
  await is('then phone back reaches Train', '#train');

  await tab('more');
  await tab('progress');
  await tap('a[href="#combine"]');
  await tap('#view .back');
  await is('Combine has a ← button', '#progress');
  await tab('more');
  await is('tab', '#more');
  await back();
  await is('More, then back: Train', '#train');

  await tap('#quickBtn');
  await tap('[data-ql="combine"]');
  await is('＋ opens the Combine', '#combine');
  ok('named Train', /Train/.test(await label()), await label());
  await tap('#view .back');
  await is('and ← returns to Train', '#train');

  await tab('progress');
  await tap('.prog-menu a[href="#body"]');
  await is('Body opens from Progress', '#body');
  await tap('#view .back');
  await is('and ← returns there', '#progress');
  await back();
  await is('then Train', '#train');

  await tab('progress');
  await tap('a[href="#progress/tests"]');
  await p.reload();
  await p.waitForTimeout(500);
  await tap('#view .back');
  await is('a reload keeps the trail', '#progress');
  await back();
  await is('to the bottom', '#train');

  await p.goto('about:blank');
  await p.goto('http://localhost:8765/#progress/tests');
  await p.waitForTimeout(500);
  await tap('#view .back');
  await is('a direct link has Train behind it', '#train');

  // nothing behind Train: back still closes a sheet instead of leaving the app
  await p.goto('about:blank');
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(500);
  const open = () => p.evaluate(() => document.querySelector('#sheet').open);
  await tap('#quickBtn');
  ok('sheet open on Train', await open());
  await back();
  ok('back closes it', !(await open()));
  await is('and stays on Train', '#train');
  await tap('#quickBtn');
  await tap('[data-ql="combine"]');
  await is('opened from the sheet', '#combine');
  await back();
  await is('back to Train', '#train');
  await tab('progress');
  await p.evaluate(() => go('#progress/chart/bw'));
  await w();
  await p.evaluate(() => go('#combine'));
  await w();
  ok('a chart is named', /Bodyweight/.test(await label()), await label());

  await tab('more');
  await tap('a[href="#more/learn"]');
  await tap('a[href="#ex"]');
  await p.evaluate(() => {
    const x = document.querySelector('#view .back');
    x.click();
    x.click();
  });
  await w();
  await w();
  await is('a double tap on ← goes back once', '#more/learn');

  // every screen reached through random taps: Back always ends at Train, and never loops
  const hs = [
    '#map',
    '#body',
    '#progress',
    '#more',
    '#settings',
    '#my',
    '#lib/wod',
    '#lib/wod/0/0',
    '#ex',
    '#flows',
    '#combine',
    '#progress/runs',
    '#s/c1-0-0',
    '#s/c1-0-1',
    '#glossary',
  ];
  for (let r = 0; r < 12; r++) {
    for (let i = 0; i < 9; i++) {
      await p.evaluate(h => go(h), hs[(r * 7 + i * i * 5 + i) % hs.length]);
      await p.waitForTimeout(25);
    }
    let n = 0;
    while ((await at()) !== '#train' && n++ < 12) await back();
    if ((await at()) !== '#train' || n > 10) ok('random walk ' + r, false, n);
  }
  ok('random walks all lead back to Train', (await at()) === '#train');
  ok('no script errors', !errs.length, errs);
  await b.close();
  console.log(bad ? bad + ' failed' : 'all passed');
  process.exit(bad ? 1 : 0);
})();
