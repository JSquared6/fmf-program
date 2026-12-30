// 21. v1.15.0: Body holds weight, waist and height. (Its Fuel half left with the Fuel tab in v1.30.0.)
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';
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
const submit = (app, f) =>
  $(app, f).dispatchEvent(new app.w.Event('submit', { cancelable: true, bubbles: true }));
const BAD = /NaN|undefined|Infinity/;
describe('Body', () => {
  test('empty, one weigh-in, many, in lb and kg', async () => {
    const app = keep(await boot());
    app.get('state.settings.welcomed = true');
    expect(await show(app, '#body')).toMatch(/Add your height/);
    app.get(
      `state.body.push({ id: 'a', date: today(), bw: null, waist: 34 }); state.profile.height = '70'`,
    );
    expect(await show(app, '#body')).toMatch(/0\.48 under 0\.50.*Height 5′10″/);
    app.get(
      `for (let i = 1; i < 60; i++) state.body.push({ id: 'b' + i, date: addDays(today(), -i * 7), bw: 185 + i / 2, waist: 34 + i / 20 })`,
    );
    for (const u of ['lb', 'kg'])
      for (const r of ['4w', '12w', 'yr']) {
        app.get(`state.settings.units = '${u}'; bodyRange = '${r}'`);
        const t = await show(app, '#body');
        expect(t).not.toMatch(BAD);
        expect($$(app, '.chart')).toHaveLength(2);
      }
    expect($$(app, '.wi')).toHaveLength(3);
    $(app, '#wiAll').click();
    expect($$(app, '.wi')).toHaveLength(60);
  });
  test('a weigh-in can be fixed or deleted; an untouched kg number keeps its exact value', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.settings.units = 'kg'; state.body.push({ id: 'a', date: today(), bw: 185.3, waist: 34.25 })`,
    );
    await show(app, '#body');
    $(app, '.wi').click();
    $(app, '#bWa').value = '86';
    submit(app, '#bAdd');
    expect(app.state.body).toHaveLength(1);
    expect(app.state.body[0].bw).toBe(185.3);
    expect(app.state.body[0].waist).toBeCloseTo(86 / 2.54, 6);
    $(app, '.wi').click();
    $(app, '#bDel').click();
    expect(app.state.body).toHaveLength(1);
    $(app, '#bDel').click();
    expect(app.state.body).toHaveLength(0);
  });
  test('height reads inches and feet with inches, and refuses the rest', async () => {
    const app = keep(await boot());
    for (const [v, h] of [
      ['70', '70'],
      ["5'10", '70'],
      ['5′10″', '70'],
      ['5 10', '70'],
      ['6-0', '72'],
      ['5\'10.5"', '70.5'],
      ['', ''],
    ])
      expect(app.get(`readHeight(${JSON.stringify(v)})`), v).toBe(h);
    for (const v of ['5', "5'14", 'abc', '700', '-70', '1e999'])
      expect(app.get(`readHeight(${JSON.stringify(v)})`), v).toBeNull();
    app.get(`state.settings.units = 'kg'`);
    expect(+app.get(`readHeight('178')`)).toBeCloseTo(70.08, 2);
    expect(app.get(`readHeight('70')`)).toBeNull();
  });
  test('one odd weigh-in barely moves the trend', async () => {
    const app = keep(await boot());
    const t = app.get(
      `trendOf(Array.from({ length: 10 }, (_, i) => ({ d: addDays(today(), i - 9), v: i === 9 ? 195 : 185 })))`,
    );
    expect(t.at(-1).t).toBeGreaterThan(185);
    expect(t.at(-1).t - 185).toBeLessThan(1);
  });
  test('units changed in another tab: an open weigh-in is not saved in the wrong unit', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.settings.units = 'kg'; state.profile.height = '70'; weighSheet()`,
    );
    $(app, '#bW').value = '80';
    app.get(`state.settings.units = 'lb'`);
    submit(app, '#bAdd');
    expect(app.state.body).toHaveLength(0);
  });
  test('very old weigh-ins still chart', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.body.push({ id: 'old', date: addDays(today(), -5000), bw: 200 }, { id: 'a', date: addDays(today(), -7), bw: 186 }, { id: 'n', date: today(), bw: 185.2 })`,
    );
    await show(app, '#body');
    expect(
      app.get(`bodyChart('bw', { from: addDays(today(), -27), to: today() }, dashData())`),
    ).toMatch(/<circle|<path/);
  });
});
