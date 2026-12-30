require('./notip');
const { chromium, devices } = require('playwright');
const T = '2026-12-03';
const S = {
  done: {},
  logs: {},
  notes: {},
  libDone: { 'gut-0-0': ['2026-11-12'] },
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
    { id: 'i', ts: 9, type: 'snatch', date: '2026-11-05', value: 118 },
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
  food: [
    { id: 'f1', date: T, cal: 650, p: 45, c: 70, label: 'Breakfast' },
    { id: 'f2', date: T, cal: 820, p: 60, c: 85, label: 'Lunch' },
    { id: 'f5', date: T, cal: 300, p: 40, c: 20, label: 'Shake' },
    { id: 'f3', date: '2026-12-02', cal: 2750, p: 190, c: 280, label: 'Day' },
    { id: 'f4', date: '2026-12-01', cal: 2900, p: 205, c: 300, label: 'Day' },
    { id: 'f6', date: '2026-11-30', cal: 2600, p: 175, c: 260, label: 'Day' },
  ],
  body: [
    { id: 'z', date: '2026-11-30', bw: 185, waist: 34 },
    { id: 'y', date: '2026-11-23', bw: 186.4, waist: 34.3 },
  ],
  goals: { squat: '335', hex: '425', bench: '260' },
  settings: { bracket: 'M', theme: 'system', maint: '2900', autoRest: true, keepAwake: true },
  routines: [
    {
      id: 'r1',
      name: 'Upper Pump',
      notes: 'Upper Flow first. Keep rest honest.',
      items: [
        { name: 'Bench Press', sets: '4', reps: '8', rest: '90 s', load: '75% of 1RM' },
        { name: 'Strict Pull-Up', sets: '4', reps: '8', rest: '60 s', load: '' },
        { name: 'Hammer Curl', sets: '3', reps: '12', rest: '45 s', load: '' },
      ],
    },
  ],
  runs: [],
  timer: null,
  cbDraft: null,
  clock: { start: null, acc: 0 },
};
[
  'entry-0-0',
  'entry-0-1',
  'entry-0-2',
  'entry-0-3',
  'entry-0-4',
  'c1-0-0',
  'c1-0-1',
  'c1-0-2',
  'c1-0-3',
  'c1-0-4',
  'c1-1-0',
  'c1-1-1',
].forEach((id, i) => (S.done[id] = `2026-11-${String(10 + i).padStart(2, '0')}`));
// bench history for a chart
[
  ['2026-10-06', 205, 5],
  ['2026-10-13', 210, 5],
  ['2026-10-20', 215, 5],
  ['2026-10-27', 215, 6],
  ['2026-11-03', 225, 5],
  ['2026-11-10', 230, 5],
  ['2026-11-17', 235, 4],
  ['2026-11-24', 235, 5],
].forEach(([d, w, r], i) => {
  S.logs['h' + i] = {
    _date: d,
    _names: { B: 'Bench Press' },
    B: [
      { w: String(w), r: String(r), ok: true },
      { w: String(w), r: String(r), ok: true },
      { w: String(w - 10), r: String(r + 2), ok: true },
    ],
  };
});
S._saved = Date.now() + 1e9;
(async () => {
  const b = await chromium.launch();
  const O = process.argv[2];
  const mk = async (dev, scheme) => {
    const c = await b.newContext({ ...devices[dev], colorScheme: scheme || 'dark' });
    await c.addInitScript(s => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('fmf-state', s);
        sessionStorage.setItem('seeded', '1');
      }
    }, JSON.stringify(S));
    const p = await c.newPage();
    await p.addInitScript(() => {
      try {
        Object.defineProperty(window, 'indexedDB', { value: undefined });
      } catch (e) {}
    });
    return p;
  };
  const p = await mk('iPhone 13');
  const shot = async n => {
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${O}/${n}.png` });
  };
  const nav = async h => {
    await p.evaluate(h => (location.hash = h), h);
    await p.waitForTimeout(350);
  };
  await p.goto('http://localhost:8765/');
  for (const [i, ms] of [
    [1, 350],
    [2, 900],
    [3, 1450],
  ]) {
    await p.waitForTimeout(i === 1 ? 350 : 550);
    await p.screenshot({ path: `${O}/00-splash-${i}.png` });
  }
  await p.waitForTimeout(1500);
  await shot('01-home');
  await p.evaluate(() => window.scrollTo(0, 560));
  await shot('02-cycle-grid');
  await nav('#s/c3-0-0');
  await shot('03-session-top');
  await p.evaluate(() => {
    const d = [...document.querySelectorAll('.blk')][3];
    d.scrollIntoView();
    window.scrollBy(0, -70);
  });
  await shot('04-ladder-weights');
  await nav('#s/c1-1-3');
  await p.evaluate(() => {
    const w = document.querySelector('.logwrap');
    if (w.hidden) document.querySelector('.logbtn[data-tog="' + w.dataset.for + '"]').click();
    const s = w.closest('.ex');
    s.scrollIntoView();
    window.scrollBy(0, -70);
  });
  const rows = await p.$$('.logwrap:not([hidden]) .set');
  await (await rows[0].$('[data-f=w]')).fill('8');
  await (await rows[0].$('[data-f=r]')).fill('2');
  await (await rows[0].$('.chk')).click();
  await p.waitForTimeout(1200);
  await shot('05-logging-rest-timer');
  await nav('#s/c1-1-3');
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.click('[data-rest=skip]').catch(() => {});
  await p.click('#early');
  await p.click('#finishNow');
  await shot('06-session-done');
  await p.keyboard.press('Escape');
  await nav('#train');
  await p.evaluate(() => window.scrollTo(0, 560));
  await shot('07-checkmarks');
  await nav('#body');
  await shot('08-body');
  await nav('#combine');
  await p.fill('[data-cb=r1]', '3:18');
  await p.fill('[data-cb=r2]', '3:31');
  await p.fill('[data-cb=dl]', '24');
  await p.click('#clkStart');
  await p.waitForTimeout(1500);
  await shot('09-combine');
  await nav('#tests');
  await shot('10-results');
  await p.evaluate(() => {
    const e = [...document.querySelectorAll('.sec-h h2')].find(h =>
      h.textContent.includes('Lift PRs'),
    );
    e.scrollIntoView();
  });
  await p.click('[data-prog="Bench Press"]');
  await shot('11-progress-chart');
  await p.keyboard.press('Escape');
  await nav('#more');
  await shot('12-more');
  await nav('#my');
  await shot('13-my-workouts');
  await nav('#my/edit/r1');
  await shot('14-builder');
  await nav('#ex');
  await p.click('.chip[data-v="Legs"]');
  await p.click('.chip[data-v="Kettlebell"]');
  await shot('15-exercise-filter');
  await nav('#s/c1-0-0');
  await p.click('.ex-link[data-ex]');
  await shot('16-how-to');
  await p.keyboard.press('Escape');
  await nav('#lib/gut/0/1');
  await shot('17-gut-check');
  await nav('#settings');
  await shot('18-settings');
  await nav('#train');
  await p.click('#shareBtn');
  await shot('19-share');
  const l = await mk('iPhone 13', 'light');
  await l.goto('http://localhost:8765/');
  await l.waitForTimeout(2800);
  await l.screenshot({ path: `${O}/20-light-home.png` });
  const ls = await mk('iPhone 13 landscape');
  await ls.goto('http://localhost:8765/#s/c3-0-0');
  await ls.waitForTimeout(2800);
  await ls.screenshot({ path: `${O}/21-landscape-session.png` });
  const se = await mk('iPhone SE');
  await se.goto('http://localhost:8765/');
  await se.waitForTimeout(2800);
  await se.screenshot({ path: `${O}/22-small-phone.png` });
  const px = await mk('Pixel 7');
  await px.goto('http://localhost:8765/#s/c1-0-0');
  await px.waitForTimeout(2800);
  await px.screenshot({ path: `${O}/23-android.png` });
  await b.close();
})();
