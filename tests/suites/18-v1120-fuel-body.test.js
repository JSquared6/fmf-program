// 18. v1.12.0: Fuel shows what's left, recent meals log in one tap, Body holds weight, waist and height,
// and the calorie target is worked out from food and weight and saved only when accepted.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';
let apps = [];
afterEach(() => { apps.forEach(a => a.close()); apps = []; });
const keep = a => (apps.push(a), a);
const $ = (app, s) => app.w.document.querySelector(s), $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
async function show(app, hash) { app.w.location.hash = hash; await sleep(10); app.get('render()'); return $(app, '#view').textContent; }
const submit = (app, f) => $(app, f).dispatchEvent(new app.w.Event('submit', { cancelable: true, bubbles: true }));
const BAD = /NaN|undefined|Infinity/;
// 21 finished days at cal a day, and weekly weigh-ins losing perWeek, the last one a week ago
const log = (app, cal, perWeek, extra = '') => app.get(`S.settings.welcomed = true; S.done['c3-0-0'] = null; delete S.done['c3-0-0'];
  for (let i = 1; i <= 21; i++) { const r = fuelDayMake(addDays(today(), -i)); r.b = [${cal}, 180, null, null]; }
  [14, 7].forEach((n, i) => S.body.push({ id: 'w' + n, date: addDays(today(), -n), bw: 187 - i * ${perWeek}, waist: 34.5 })); ${extra}; save()`);
const weigh = (app, w) => { app.get('weighSheet()'); $(app, '#bW').value = String(w); submit(app, '#bAdd'); };

describe('Fuel', () => {
  test('left, over, and no target', async () => {
    const app = keep(await boot());
    app.get(`S.settings.welcomed = true; S.settings.maint = '2900'; S.body.push({ id: 'b', date: today(), bw: 185 }); fuelDayMake(today()).b = [640, 45, 70, 20]`);
    const hi = app.get('calTarget().hi');
    let t = await show(app, '#food');
    expect(t).toContain(`${(hi - 640).toLocaleString('en-US')} calories left`); expect(t).toContain('140 g protein left'); expect(t).toContain('Carbs 70 g · Fat 20 g');
    app.get(`fuelDay(today()).l = [${hi}, null, null, null]`); t = await show(app, '#food');
    expect(t).toContain('640 calories over');
    app.get(`S.settings.maint = ''`); t = await show(app, '#food');
    expect(t).toMatch(/calories eaten/); expect(t).toMatch(/works out your calorie target/); expect(t).not.toMatch(BAD);
  });
  test('recent meals: last 3 different ones for that meal, one tap saves a copy', async () => {
    const app = keep(await boot());
    app.get(`S.settings.welcomed = true; [[1,700],[2,700],[3,800],[4,900],[5,950]].forEach(([n, c]) => { fuelDayMake(addDays(today(), -n)).n = [c, 50, null, null]; }); fuelDayMake(addDays(today(), -1)).l = [111, null, null, null]; mealSheet(today(), 'n')`);
    expect($$(app, '[data-recent] b').map(x => x.textContent)).toEqual(['700 cal', '800 cal', '900 cal']);
    $$(app, '[data-recent]')[1].click();
    expect(app.get('fuelDay(today()).n')).toEqual([800, 50, null, null]);
    app.get('fuelDay(today()).n[0] = 5');
    expect(app.get('fuelDay(addDays(today(), -3)).n[0]')).toBe(800);
    app.get(`mealSheet(today(), 'n')`); expect($$(app, '[data-recent]')).toHaveLength(0);   // editing: nothing to overwrite by accident
  });
  test('named entries repeat too, and names stay text', async () => {
    const app = keep(await boot());
    app.get(`S.settings.welcomed = true; fuelDayMake(addDays(today(), -1)).x = [{ id: 'x1', name: '<img src=x>', v: [160, 30, 5, 2] }]; extraSheet(today(), 'new')`);
    expect($(app, '#sheetBody img')).toBeNull();
    $(app, '[data-recent]').click();
    expect(app.get('fuelDay(today()).x[0]')).toMatchObject({ name: '<img src=x>', v: [160, 30, 5, 2] });
    expect(app.get('fuelDay(today()).x[0].id')).not.toBe('x1');
  });
  test('three grams add up to calories; fewer leave calories blank; typed calories win', async () => {
    const app = keep(await boot()); app.get('S.settings.welcomed = true');
    const put = (c, p, cb, f) => { app.get(`S.fuel = []; mealSheet(today(), 'b')`); [['cal', c], ['p', p], ['c', cb], ['f', f]].forEach(([k, v]) => { $(app, '#m_' + k).value = v; }); submit(app, '#mForm'); return app.get('fuelDay(today()).b'); };
    expect(put('', '45', '70', '20')).toEqual([640, 45, 70, 20]);
    expect(put('', '45', '', '')).toEqual([null, 45, null, null]);
    expect(put('600', '45', '70', '20')).toEqual([600, 45, 70, 20]);
  });
});

describe('Body', () => {
  test('empty, one weigh-in, many, in lb and kg', async () => {
    const app = keep(await boot()); app.get('S.settings.welcomed = true');
    expect(await show(app, '#food/body')).toMatch(/Add your height/);
    app.get(`S.body.push({ id: 'a', date: today(), bw: null, waist: 34 }); S.profile.height = '70'`);
    expect(await show(app, '#food/body')).toMatch(/0\.48 under 0\.50.*Height 5′10″/);
    app.get(`for (let i = 1; i < 60; i++) S.body.push({ id: 'b' + i, date: addDays(today(), -i * 7), bw: 185 + i / 2, waist: 34 + i / 20 })`);
    for (const u of ['lb', 'kg']) for (const r of ['4w', '12w', 'yr']) { app.get(`S.settings.units = '${u}'; bodyRange = '${r}'`); const t = await show(app, '#food/body'); expect(t).not.toMatch(BAD); expect($$(app, '.chart')).toHaveLength(2); }
    expect($$(app, '.wi')).toHaveLength(3); $(app, '#wiAll').click(); expect($$(app, '.wi')).toHaveLength(60);
  });
  test('a weigh-in can be fixed or deleted; an untouched kg number keeps its exact value', async () => {
    const app = keep(await boot());
    app.get(`S.settings.welcomed = true; S.settings.units = 'kg'; S.body.push({ id: 'a', date: today(), bw: 185.3, waist: 34.25 })`);
    await show(app, '#food/body'); $(app, '.wi').click(); $(app, '#bWa').value = '86'; submit(app, '#bAdd');
    expect(app.S.body).toHaveLength(1); expect(app.S.body[0].bw).toBe(185.3); expect(app.S.body[0].waist).toBeCloseTo(86 / 2.54, 6);
    $(app, '.wi').click(); $(app, '#bDel').click(); expect(app.S.body).toHaveLength(1); $(app, '#bDel').click(); expect(app.S.body).toHaveLength(0);
  });
  test('height reads inches and feet with inches, and refuses the rest', async () => {
    const app = keep(await boot());
    for (const [v, h] of [['70', '70'], ["5'10", '70'], ['5′10″', '70'], ['5 10', '70'], ['6-0', '72'], ['5\'10.5"', '70.5'], ['', '']]) expect(app.get(`readHeight(${JSON.stringify(v)})`), v).toBe(h);
    for (const v of ['5', "5'14", 'abc', '700', '-70', '1e999']) expect(app.get(`readHeight(${JSON.stringify(v)})`), v).toBeNull();
    app.get(`S.settings.units = 'kg'`); expect(+app.get(`readHeight('178')`)).toBeCloseTo(70.08, 2); expect(app.get(`readHeight('70')`)).toBeNull();
  });
  test('one odd weigh-in barely moves the trend', async () => {
    const app = keep(await boot());
    const t = app.get(`trendOf(Array.from({ length: 10 }, (_, i) => ({ d: addDays(today(), i - 9), v: i === 9 ? 195 : 185 })))`);
    expect(t.at(-1).t).toBeGreaterThan(185); expect(t.at(-1).t - 185).toBeLessThan(1);
  });
});

describe('the calorie target', () => {
  test('offered after a weigh-in, saved only when accepted, then quiet for a week', async () => {
    const app = keep(await boot()); log(app, 2450, 0.9, `S.settings.maint = '2700'`);
    await show(app, '#food'); weigh(app, 185.2);
    expect(app.get('maintEstimate(dashData()).est')).toBe(2900);   // 2,450 eaten + 0.9 lb a week × 500
    expect($(app, '#tgtUse')).not.toBeNull(); expect(app.S.settings.maint).toBe('2700');
    $(app, '#tgtUse').click(); expect(app.S.settings.maint).toBe('2900');
    app.get(`S.settings.maint = '2000'`); weigh(app, 185.2); expect($(app, '#sheet').open).toBe(false);
    for (const n of [1, 3, 6]) { app.get(`S.settings.nudged.target = addDays(today(), -${n})`); expect(app.get('targetOffer()')).toBeNull(); }
    app.get(`S.settings.nudged.target = addDays(today(), -7)`); expect(app.get('!!targetOffer()')).toBe(true);
    expect(app.get('hydrate(JSON.parse(JSON.stringify(S))).settings.nudged.target')).toMatch(/^\d{4}-/);
  });
  test('kg mode gives the same estimate, and very old logs still chart', async () => {
    const app = keep(await boot()); log(app, 2450, 0.9); app.get(`S.body.push({ id: 'n', date: today(), bw: 185.2 })`);
    const lb = app.get('maintEstimate(dashData()).est'); app.get(`S.settings.units = 'kg'`);
    expect(app.get('maintEstimate(dashData()).est')).toBe(lb);
    app.get(`S.body.push({ id: 'old', date: addDays(today(), -5000), bw: 200 })`); await show(app, '#food/body');
    expect(app.get(`bodyChart('bw', { from: addDays(today(), -27), to: today() }, dashData())`)).toMatch(/<circle|<path|<polyline/);
  });
  test('units changed in another tab: an open weigh-in is not saved in the wrong unit', async () => {
    const app = keep(await boot()); app.get(`S.settings.welcomed = true; S.settings.units = 'kg'; S.profile.height = '70'; weighSheet()`);
    $(app, '#bW').value = '80'; app.get(`S.settings.units = 'lb'`); submit(app, '#bAdd'); expect(app.S.body).toHaveLength(0);
  });
  test('close to the saved number, or very low: not offered', async () => {
    const app = keep(await boot()); log(app, 2450, 0.9, `S.settings.maint = '2850'`); weigh(app, 185.2);
    expect(app.get('targetOffer()')).toBeNull();
    const low = keep(await boot()); log(low, 1300, 0); weigh(low, 187);
    expect(low.get('maintEstimate(dashData()).ready')).toBe(true); expect(low.get('targetOffer()')).toBeNull();
  });
  test("today and half-logged days don't drag the estimate down; weigh-ins must span 2 weeks", async () => {
    const app = keep(await boot()); log(app, 2800, 0, `[2, 5, 9].forEach(n => { fuelDay(addDays(today(), -n)).b = [400, null, null, null]; }); fuelDayMake(today()).b = [2000, null, null, null]`); weigh(app, 187);
    expect(app.get('maintEstimate(dashData())')).toMatchObject({ est: 2800, n: 18 });
    app.get(`S.body = [0, 1, 2].map(n => ({ id: 'q' + n, date: addDays(today(), -n), bw: 187 + n }))`);
    expect(app.get('maintEstimate(dashData()).ready')).toBe(false);
  });
});
