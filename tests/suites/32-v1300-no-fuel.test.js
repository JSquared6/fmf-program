// 32. v1.30.0: Fuel is gone (food lives in the FMF Calorie Counter). Meals logged before are kept, Body lives under Progress.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';
let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const $ = (app, s) => app.w.document.querySelector(s),
  $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
async function show(app, hash) {
  app.w.location.hash = hash;
  await sleep(10);
  app.get('render()');
  return $(app, '#view').textContent;
}
const day = n => {
  const x = new Date();
  x.setDate(x.getDate() - n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const MEALS = `state.settings.welcomed = true; state.settings.maint = '2900'; state.settings.fuelTotal = true;
  state.fuel = [{ id: 'fdb', date: '${day(40)}', t: [2900, 205, null, null] }, { id: 'fda', date: '${day(1)}', b: [650, 45, 70, 18], x: [{ id: 'x1', name: 'Shake', v: [160, 30, 6, 3] }] }]; save()`;

describe('Fuel is gone', () => {
  test('no screen offers meals, food targets or a fuel reminder', async () => {
    const app = keep(await populated());
    app.get(MEALS);
    app.get('state.settings.remindFuel = true; state.settings.remindFuelHour = 5');
    for (const h of [
      '#train',
      '#map',
      '#progress',
      '#progress/edit',
      '#progress/insights',
      '#progress/tests',
      '#body',
      '#settings',
      '#more',
      '#more/info',
    ])
      expect(await show(app, h), h).not.toMatch(
        h === '#more/info'
          ? /\bfuel\b|\bmeals?\b/i
          : /\bfuel\b|\bmeals?\b|protein|calories eaten|maintenance/i,
      ); // Program Info lists the Nutrition Guide
    app.get('quickLog()');
    expect($(app, '#sheetBody').textContent).not.toMatch(/meal|fuel/i);
    expect([...app.get('dueReminders().map(x => x.key)')]).not.toContain('fuel');
    expect(app.errors).toEqual([]);
  });
  test('no workout or week note sends anyone to the Fuel tab', async () => {
    const app = keep(await boot());
    const all = app.get('JSON.stringify(TY)');
    expect(all).not.toMatch(/Fuel tab/i);
    expect(all).toMatch(/Weigh in and measure your waist, and log both with the ＋ button/);
  });
  test('the Calorie Counter button is still under More', async () => {
    const app = keep(await populated());
    await show(app, '#more');
    expect($(app, '#mCalories').getAttribute('href')).toBe(app.get('CALORIE_APP'));
  });
  test('old Fuel links: Body opens in its new place, the rest go home', async () => {
    const app = keep(await populated());
    await show(app, '#food/body');
    expect(app.w.location.hash).toBe('#body');
    expect($(app, '#weighBtn')).not.toBeNull();
    for (const h of ['#food', '#food/history', '#food/2026-01-01', '#body/x']) {
      await show(app, h);
      expect(app.get('route.name'), h).toBe('train');
    }
    expect(app.errors).toEqual([]);
  });
});

describe('what was logged before is kept', () => {
  test('meals survive a save, a reload, and a backup into another phone', async () => {
    const app = keep(await boot());
    app.get(MEALS);
    await app.flush();
    const want = JSON.parse(JSON.stringify(app.state.fuel));
    expect(want).toHaveLength(2);
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(JSON.parse(JSON.stringify(again.state.fuel))).toEqual(want);
    expect(again.state.settings).toMatchObject({ maint: '2900', fuelTotal: true });
    const other = keep(await boot());
    await other.importText(
      JSON.stringify({
        app: 'fmf-program',
        schemaVersion: 6,
        exported: new Date().toISOString(),
        data: again.snapshot(),
      }),
    );
    expect(JSON.parse(JSON.stringify(other.state.fuel))).toEqual(want);
  });
  test('starred food tiles drop out of Progress and the rest keep their order', async () => {
    const app = keep(await boot());
    const d = app.get(
      `hydrate({ done: {}, tests: [], settings: { dash: { focus: ['protein', 'bw', 'cal'], order: ['cal', 'waist', 'protein', 'bw', 'sessions', 'time', 'burn', 'prs', 'strength'] }, ui: { range: '4w', grp: { cal: 'w', bw: 'm' } } } }).settings`,
    );
    expect([...d.dash.focus]).toEqual(['bw']);
    expect([...d.dash.order]).toEqual([
      'waist',
      'bw',
      'sessions',
      'time',
      'burn',
      'prs',
      'strength',
    ]);
    expect({ ...d.ui.grp }).toEqual({ bw: 'm' });
  });
});

describe('Body under Progress', () => {
  test('its row opens it, ← goes back to Progress, and the Progress tab stays lit', async () => {
    const app = keep(await populated());
    await show(app, '#progress');
    $(app, '.prog-menu a[href="#body"]').dispatchEvent(
      new app.w.MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    await sleep(30);
    expect(app.w.location.hash).toBe('#body');
    expect($(app, '.tabbar [aria-current="page"]').dataset.tab).toBe('progress');
    expect($(app, '.back').textContent).toBe('← Progress');
    $(app, '.back').click();
    await sleep(60);
    expect(app.w.location.hash).toBe('#progress');
  });
  test('the tour for this version points at things on screen', async () => {
    const app = keep(await populated());
    await show(app, '#progress');
    for (const s of app.get(`WHATS_NEW.find(w => w.version === '1.30.0').tour`))
      expect($(app, s.target), s.target).not.toBeNull();
    for (const w of app.get('WHATS_NEW')) expect(w.screen || '', w.version).not.toMatch(/food/);
  });
});
