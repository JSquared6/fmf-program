require('./notip');
const { chromium, devices } = require('playwright');
const SEED = {
  v: 1,
  done: {},
  logs: {},
  notes: {},
  libDone: {},
  extra: [],
  tests: [
    { id: 'a', ts: 1, type: 'squat', date: '2026-11-02', value: 315 },
    { id: 'b', ts: 2, type: 'bench', date: '2026-11-03', value: 245 },
    { id: 'c', ts: 3, type: 'hex', date: '2026-11-06', value: 405 },
    { id: 'd', ts: 4, type: 'two', date: '2026-11-04', value: 870 },
    { id: 'e', ts: 5, type: 'pushups', date: '2026-11-03', value: 62 },
    { id: 'f', ts: 6, type: 'situps', date: '2026-11-03', value: 70 },
    { id: 'g', ts: 7, type: 'pullups', date: '2026-11-03', value: 14 },
    { id: 'h', ts: 8, type: 'broad', date: '2026-11-06', value: 94 },
  ],
  combine: [
    {
      id: 'k',
      date: '2026-11-02',
      br: 'M',
      fields: {
        date: '2026-11-02',
        r1: '3:20',
        r2: '3:35',
        dl: '22',
        carry: '2:20',
        pp: '18',
        gu: '21',
        pu: '14',
      },
      tot: 21,
    },
  ],
  food: [],
  body: [{ id: 'z', date: '2026-11-30', bw: 185, waist: 34 }],
  goals: { squat: '335', hex: '425', bench: '260' },
  settings: { bracket: 'M', theme: 'system', maint: '2900', protein: 'book' },
};
const T = '2026-12-03';
SEED.food = [
  { id: 'f1', date: T, cal: 650, p: 45, c: 70, label: 'Breakfast' },
  { id: 'f2', date: T, cal: 820, p: 60, c: 85, label: 'Lunch' },
  { id: 'f3', date: '2026-12-02', cal: 2750, p: 190, c: 280, label: 'Day total' },
  { id: 'f4', date: '2026-12-01', cal: 2900, p: 205, c: 300, label: 'Day total' },
];
// first 7 sessions of the main program done
['entry-0-0', 'entry-0-1', 'entry-0-2', 'entry-0-3', 'entry-0-4', 'c1-0-0', 'c1-0-1'].forEach(
  id => (SEED.done[id] = '2026-11-2' + id.slice(-1)),
);
(async () => {
  const devs =
    process.argv[3] === 'all'
      ? [
          'FOLD',
          'iPhone SE',
          'iPhone 13',
          'iPhone 15 Pro Max',
          'Pixel 7',
          'Galaxy S9+',
          'iPhone 13 landscape',
          'Pixel 7 landscape',
          'iPad Mini',
        ]
      : [];
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: 'dark' });
  await ctx.addInitScript(s => {
    if (!localStorage.getItem('seeded')) {
      localStorage.setItem('fmf-state', s);
      localStorage.setItem('seeded', '1');
    }
  }, JSON.stringify(SEED));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  // force localStorage path: block indexedDB so the seed loads
  await p.addInitScript(() => {
    try {
      Object.defineProperty(window, 'indexedDB', { value: undefined });
    } catch (e) {}
  });
  const O = process.argv[2];
  const shot = async (n, full) => {
    await p.waitForTimeout(350);
    await p.screenshot({ path: `${O}/${n}.png`, fullPage: !!full });
  };
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(900);
  await shot('a-splash');
  await p.waitForTimeout(1700);
  await shot('b-home');
  await p.evaluate(() => window.scrollTo(0, 520));
  await shot('c-home-grid');
  await p.evaluate(() => (location.hash = '#s/c3-0-0'));
  await shot('d-session-strength');
  await p.evaluate(() => window.scrollTo(0, 700));
  await shot('e-session-ladder');
  await p.evaluate(() => (location.hash = '#s/c1-0-2'));
  await p.waitForTimeout(300);
  const tog = await p.$('.logbtn');
  if (tog) {
    await tog.click();
  }
  await p.evaluate(() => {
    const s = document.querySelector('.ex');
    s && s.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -70);
  });
  const inputs = await p.$$('.logwrap:not([hidden]) .set input');
  if (inputs.length > 3) {
    await inputs[0].fill('8');
    await inputs[1].fill('2');
  }
  await shot('f-session-logging');
  await p.evaluate(() => document.activeElement.blur());
  await p.waitForTimeout(150);
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.waitForTimeout(150);
  await p.click('#early');
  await p.click('#finishNow');
  await shot('g-complete-sheet');
  await p.keyboard.press('Escape');
  await p.evaluate(() => (location.hash = '#train'));
  await p.waitForTimeout(300);
  await p.evaluate(() => window.scrollTo(0, 480));
  await shot('h-home-checks');
  await p.evaluate(() => (location.hash = '#body'));
  await shot('i-body');
  await p.evaluate(() => (location.hash = '#combine'));
  await shot('j-combine');
  await p.evaluate(() => (location.hash = '#tests'));
  await shot('k-results');
  await p.evaluate(() => (location.hash = '#more'));
  await shot('l-more');
  await p.evaluate(() => (location.hash = '#lib/gut/0/1'));
  await shot('m-gutcheck');
  await p.evaluate(() => (location.hash = '#settings'));
  await shot('n-settings');
  await p.evaluate(() => (location.hash = '#s/onramp-4-0'));
  await shot('o-onramp');
  await p.evaluate(() => (location.hash = '#train'));
  await p.waitForTimeout(200);
  await p.click('#shareBtn');
  await shot('p-share');
  await p.keyboard.press('Escape');
  await p.evaluate(() => (location.hash = '#s/c1-0-0'));
  await p.waitForTimeout(300);
  const ex = await p.$('.ex-link');
  if (ex) await ex.click();
  await shot('q-howto');
  await p.keyboard.press('Escape');
  console.log(errs.join('\n') || 'no errors');
  // overflow sweep across devices and screens
  for (const d of devs) {
    const c2 = await b.newContext(
      d === 'FOLD'
        ? {
            viewport: { width: 280, height: 653 },
            deviceScaleFactor: 3,
            isMobile: true,
            hasTouch: true,
            colorScheme: 'dark',
          }
        : { ...devices[d], colorScheme: 'dark' },
    );
    await c2.addInitScript(s => {
      localStorage.setItem('fmf-state', s);
    }, JSON.stringify(SEED));
    const q = await c2.newPage();
    await q.addInitScript(() => {
      try {
        Object.defineProperty(window, 'indexedDB', { value: undefined });
      } catch (e) {}
    });
    await q.goto('http://localhost:8765/');
    await q.waitForTimeout(2600);
    const bad = [];
    for (const h of [
      '#train',
      '#s/c3-0-0',
      '#s/c1-0-2',
      '#s/onramp-4-0',
      '#body',
      '#combine',
      '#tests',
      '#more',
      '#lib/wod',
      '#lib/wod/4/0',
      '#settings',
      '#ex',
      '#glossary',
      '#info/tests',
    ]) {
      await q.evaluate(h => (location.hash = h), h);
      await q.waitForTimeout(200);
      const r = await q.evaluate(() => {
        const W = document.documentElement.clientWidth;
        const over = [...document.querySelectorAll('main *')]
          .filter(e => {
            const x = e.getBoundingClientRect();
            return x.width && x.right > W + 1 && !e.closest('.cycles,.tbl');
          })
          .slice(0, 3)
          .map(
            e =>
              (e.className || e.tagName) +
              ':' +
              Math.round(e.getBoundingClientRect().left) +
              '-' +
              Math.round(e.getBoundingClientRect().right) +
              '/' +
              W +
              ':' +
              (e.textContent || '').slice(0, 40),
          );
        const small = [...document.querySelectorAll('main button,main a.btn,.tabbar a')].filter(
          e => {
            const x = e.getBoundingClientRect();
            return x.width && x.height < 30;
          },
        ).length;
        return { sw: document.documentElement.scrollWidth > W, over, small };
      });
      if (r.sw || r.over.length) bad.push(`${h} overflow ${JSON.stringify(r.over)}`);
    }
    await q.screenshot({ path: `${O}/dev-${d.replace(/\W+/g, '_')}.png` });
    await q.evaluate(() => (location.hash = '#train'));
    await q.waitForTimeout(250);
    await q.screenshot({ path: `${O}/devhome-${d.replace(/\W+/g, '_')}.png` });
    console.log(d, bad.length ? bad.join(' | ') : 'OK');
    await c2.close();
  }
  await b.close();
})();
