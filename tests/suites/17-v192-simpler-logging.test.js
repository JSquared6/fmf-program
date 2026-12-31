// 17. v1.9.2: boxes only where Progress tracks the result, one tap for the rest, old results kept, "Prone Start".
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const go = async (app, hash) => {
  app.w.location.hash = hash;
  await sleep(20);
  app.get('render()');
  await sleep(5);
};
const box = (app, name) =>
  [...app.w.document.querySelectorAll('.sets')].find(b => b.dataset.name === name);
const fields = b => [...new Set([...b.querySelectorAll('input')].map(i => i.dataset.f))];
const kind = (app, name, reps, load = 'bodyweight') =>
  app.get(`logKind(${JSON.stringify({ name, reps, load })})`);
const JUMP = 'Broad Jump',
  SPRINT = 'Sprint (Standing Start)';
// the first session with a movement, straight from the program
const sidWith = (app, name) =>
  app.get(
    `Object.keys(SESS).find(id => SESS[id].day.blocks.some(b => (b.exercises || []).some(x => x.name === ${JSON.stringify(name)})))`,
  );

describe('what gets boxes', () => {
  test('jumps, sprints, holds and drills are checked off; tracked work keeps its boxes', async () => {
    const app = keep(await boot());
    for (const [n, r, l] of [
      [JUMP, '2'],
      [SPRINT, '1 × 25 yd'],
      ['300m Shuttle', '6 trips'],
      ['Box Jump', '5 reps', '20 in, step down'],
      ['Side Plank', '30 s each side'],
      ['Dead Bug', '8 each side'],
      ['Suitcase Carry', '25m each hand', 'bell size for the target RPE'],
      ['Sandbag Clean', '5', 'your Combine bracket sandbag (60 lb M / 40 lb F)'],
      ['Run', '200m', 'steady'],
      ['800m Intervals', '420 yd', ''],
      ['Sandbag Clean and Run', '8', 'your choice'],
    ])
      expect([n, kind(app, n, r, l)]).toEqual([n, 'done']);
    for (const [n, r, l, k] of [
      ['Back Squat', '5', '70% of 1RM', 'wr'],
      ['Hammer Curl', '12', 'your choice for the target RPE', 'wr'],
      ['Strict Pull-Up', '5', 'bodyweight', 'r'],
      ['Push-Up', '20', 'bodyweight', 'r'],
      ['Sit-Up', '20', 'bodyweight', 'r'],
      ['Plank', '60 s', 'bodyweight', 't'],
      ['400m Intervals', '400m', '', 't'],
      ['400m Intervals', '6 × 400m', '', 't'],
      ['Easy Run', '30 min', '', 't'],
      [
        'Sandbag Get-Ups for Time',
        '40 total',
        'your Combine bracket sandbag (60 lb M / 40 lb F)',
        't',
      ],
      ['Farmer Carry', '60 s', '55 lb', 'w'],
      [
        'Hex Bar Deadlift',
        '40% of your Combine deadlift reps (round up)',
        'your Combine bracket load (225 lb M / 155 lb F)',
        'r',
      ],
    ])
      expect([n, kind(app, n, r, l)]).toEqual([n, k]);
  });
  test('pull-ups and sit-ups in your own workout ask for reps only, unless you type a load', async () => {
    const app = keep(await boot());
    const own = (name, load = '') =>
      app.get(
        `logKind({ name: '${name}', reps: '8', load: '${load}', kindLoad: '${load}' || customKindLoad('${name}') })`,
      );
    expect(['Strict Pull-Up', 'Sit-Up', 'Push-Up on Handles'].map(n => own(n))).toEqual([
      'r',
      'r',
      'r',
    ]);
    expect([own('Strict Pull-Up', '25 lb'), own('Weighted Chin-Up')]).toEqual(['wr', 'wr']);
  });
  test('a jump shows no boxes and one tap checks a set', async () => {
    const app = keep(await boot());
    const sid = sidWith(app, JUMP);
    await go(app, '#s/' + sid);
    const b = box(app, JUMP);
    expect(fields(b)).toEqual([]);
    b.querySelector('.chk').click();
    expect(app.state.logs[sid][b.dataset.key][0]).toMatchObject({ ok: true, w: '', r: '', t: '' });
  });
});

describe('results already logged', () => {
  test('last time shows only what the movement still logs', async () => {
    const app = keep(await boot());
    app.get(
      `state.logs['c1-0-0'] = { _names: { X: 'Farmer Carry' }, _date: today(), X: [{ w: 55, r: '', t: 60, ok: true }] }`,
    );
    const html = app.get(
      `setRows({ sid: 'c1-0-1', key: 'A', name: 'Farmer Carry', count: 1, reps: ['60 s'], loads: null, kind: 'w' })`,
    );
    expect(html).toMatch(/Last time[^<]*: 55 lb</);
    expect(html).not.toMatch(/Last time[^<]*1:00/);
  });
  test('old jump and drill reps leave the Lift PRs list, logged lifts stay', async () => {
    const app = keep(await boot());
    app.get(`state.logs['c1-0-0'] = { _names: { X: 'Broad Jump', Y: 'Dead Bug', Z: 'Back Squat', P: 'Strict Pull-Up' }, _date: today(), X: [{ w: '', r: '2', ok: true }], Y: [{ w: '', r: '8', ok: true }], Z: [{ w: 225, r: '5', ok: true }], P: [{ w: '', r: '9', ok: true }] };
      state.extra.push({ id: 'e1', name: 'Box Jump', date: today(), sets: [{ w: 30, r: '3' }] })`);
    expect(app.get('prTable().map(p => p.name)')).toEqual([
      'Back Squat',
      'Box Jump',
      'Strict Pull-Up',
    ]);
    expect(app.get(`state.logs['c1-0-0'].X[0].r`)).toBe('2');
    app.get(`showProgress('Broad Jump')`);
    expect(app.w.document.querySelector('#sheetBody').textContent).toContain('Broad Jump'); // its own chart still opens
  });
  test('stay saved through uncheck and check, and still show', async () => {
    const app = keep(await boot());
    const sid = sidWith(app, SPRINT);
    await go(app, '#s/' + sid);
    const key = box(app, SPRINT).dataset.key;
    app.get(
      `state.logs[${JSON.stringify(sid)}] = { _names: { ${JSON.stringify(key)}: ${JSON.stringify(SPRINT)} }, _date: today(), ${JSON.stringify(key)}: [{ w: '', r: '', t: 4, ok: true, at: 5 }, { w: 20, r: '3', t: '', ok: false, at: '' }] }`,
    );
    await go(app, '#s/' + sid);
    const chk = () => box(app, SPRINT).querySelectorAll('.chk');
    expect(box(app, SPRINT).parentElement.textContent).toContain('Logged: 0:04, 20 × 3');
    chk()[0].click();
    expect(app.state.logs[sid][key][0]).toMatchObject({ t: 4, ok: false });
    chk()[0].click();
    expect(app.state.logs[sid][key][0]).toMatchObject({ t: 4, ok: true });
    chk()[1].click();
    expect(app.state.logs[sid][key][1]).toMatchObject({ w: 20, r: '3', ok: true });
  });
  test('a finished hold timer checks the set and logs no time, also after a reload', async () => {
    const app = keep(await boot());
    const sid = sidWith(app, 'Side Plank');
    await go(app, '#s/' + sid);
    const b = box(app, 'Side Plank');
    b.querySelector('.hold-btn').click();
    expect(app.state.bt.hold.chk).toBe(true);
    app.get('state.bt = hydrate(JSON.parse(JSON.stringify(state))).bt');
    expect(app.state.bt.hold.chk).toBe(true);
    app.get('Clock.finish()');
    const x = app.state.logs[sid][b.dataset.key][0];
    expect(x.ok).toBe(true);
    expect(x.t).toBeUndefined();
    app.get('Clock.close()');
  });
});

describe('Prone Start', () => {
  test('replaces Ground Start in names, text and how-to links', async () => {
    const app = keep(await boot());
    expect(app.get('JSON.stringify(TY)')).not.toMatch(/ground[ -]start/i);
    expect(app.get(`TY.exercises[exIndex('Sprint (Prone Start)')].title`)).toBe(
      'Prone Start Sprint',
    );
    expect(app.get(`TY.exercises[exIndex('Ground Start Sprint')].title`)).toBe(
      'Prone Start Sprint',
    ); // a workout saved before
    expect(app.get(`exIndex('Prone Start Sprint')`)).not.toBeNull();
  });
});
