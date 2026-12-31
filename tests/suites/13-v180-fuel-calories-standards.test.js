// 13. v1.8.0: food becomes one Fuel record per day, the plank shift in old logs, calories burned (estimated),
// waist-to-height ratio, the three tiers, the height-scaled broad jump, the new tab bar and the ＋ Quick log sheet.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';
import { backup } from './helpers.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const day = n => {
  const x = new Date();
  x.setDate(x.getDate() - n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const sheetOpen = app => app.w.document.querySelector('#sheet').open;
const sheetH = app =>
  sheetOpen(app) ? (app.w.document.querySelector('#sheetBody h2') || {}).textContent : '';

/** A v1.7 save (schema 4) with a mix of food entries: meals, a day total, blanks and broken ones. */
function v17State() {
  return {
    schemaVersion: 4,
    done: {},
    notes: {},
    libDone: {},
    extra: [],
    tests: [],
    combine: [],
    runs: [],
    routines: [],
    tombs: [],
    logs: {
      'entry-0-1': {
        _date: day(40),
        _names: { C: 'Sit-Ups', D: 'Two-Mile', E: 'Cool' },
        C: [{ r: '60', ok: true }],
        D: [{ t: 900, ok: true }],
        'E:1': [{ r: '5', ok: true }],
      },
      'c1-0-0': { _date: day(30), D: [{ w: '225', r: '5', ok: true }] },
    },
    food: [
      { id: 'a1', date: day(3), cal: 650, p: 45, c: 70, f: 18, label: 'Breakfast', u: 100 },
      { id: 'a2', date: day(3), cal: 820, p: 60, c: null, f: 22, label: 'Lunch', u: 200 },
      { id: 'a3', date: day(3), cal: '300', p: '20', c: '', f: null, label: '', u: 300 },
      { id: 'a4', date: day(2), cal: 2750, p: 190, c: 280, f: 85, label: 'Day' },
      { id: 'a5', date: day(2), cal: null, p: null, c: null, f: null, label: 'Empty' },
      { id: 'a6', date: 'not-a-day', cal: 100 },
      null,
      'junk',
      { date: day(1), cal: 'Infinity', p: 30 },
      ...Array.from({ length: 15 }, (_, i) => ({
        id: 'm' + i,
        date: day(5),
        cal: 100 + i,
        p: 5,
        c: null,
        f: null,
        label: 'Snack ' + i,
      })),
    ],
    body: [{ id: 'b1', date: day(4), bw: 180, waist: 34 }],
    goals: { squat: '', hex: '', bench: '' },
    profile: { preferred: '', first: '', middle: '', last: '', birthday: '', gender: 'M' },
    settings: {
      units: 'lb',
      bracket: 'M',
      theme: 'dark',
      welcomed: true,
      guideSeen: true,
      start: 'entry',
      tipShown: true,
      lastSeenVersion: '1.7.0',
    },
    timer: null,
    bt: null,
    cbDraft: null,
    clock: { start: null, acc: 0 },
  };
}
/** Each day's totals from the old list, the way v1.7's Fuel added them up. */
function oldTotals(food) {
  const t = {};
  for (const f of food) {
    if (!f || typeof f !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(f.date || '')) continue;
    const v = ['cal', 'p', 'c', 'f'].map(k =>
      f[k] === '' || f[k] == null || !isFinite(+f[k]) ? null : +f[k],
    );
    if (v.every(x => x == null)) continue;
    const d = t[f.date] || (t[f.date] = { cal: 0, p: 0, c: 0, f: 0 });
    ['cal', 'p', 'c', 'f'].forEach((k, i) => {
      d[k] += v[i] || 0;
    });
  }
  return t;
}

describe('food → Fuel (schema 4 → 5)', () => {
  test('every day keeps exactly the same totals; bad entries are skipped, never the whole list', async () => {
    const app = keep(await boot());
    const old = v17State();
    const state = app.get(`state = hydrate(${JSON.stringify(old)}); state`);
    expect(state.schemaVersion).toBe(app.get('SCHEMA_VERSION'));
    expect(state.food).toBeUndefined();
    const want = oldTotals(old.food);
    expect(state.fuel.map(f => f.date).sort()).toEqual(Object.keys(want).sort());
    for (const [d, t] of Object.entries(want)) {
      const day = state.fuel.find(f => f.date === d);
      ['cal', 'p', 'c', 'f'].forEach((k, i) =>
        expect(day.x.reduce((a, e) => a + (e.v[i] || 0), 0)).toBe(t[k]),
      );
    }
    // each old entry is a named extra; a blank label becomes "Entry"; the day's id comes from its date
    const d3 = state.fuel.find(f => f.date === day(3));
    expect(d3.id).toBe('fd' + day(3).replace(/-/g, ''));
    expect(d3.x.map(e => e.name)).toEqual(['Breakfast', 'Lunch', 'Entry']);
    expect(d3.x.map(e => e.id)).toEqual(['a1', 'a2', 'a3']);
    expect(d3.u).toBe(300);
    // a day with more than 12 old entries keeps them all (the 12 cap is for adding new ones on screen)
    expect(state.fuel.find(f => f.date === day(5)).x).toHaveLength(15);
    expect(app.errors).toEqual([]);
  });

  test('importing the same old backup twice never doubles a day', async () => {
    const app = keep(await boot());
    const old = v17State();
    await app.importText(backup(old, { schemaVersion: 4, appVersion: '1.7.0' }));
    const first = app.state.fuel.length;
    app.get(
      `importData(new File([${JSON.stringify(backup(old, { schemaVersion: 4 }))}], 'b.json', { type: 'application/json' }), 'merge')`,
    );
    for (let i = 0; i < 100 && app.toast() !== 'Backup merged'; i++) await sleep(10);
    await sleep(250);
    expect(app.state.fuel).toHaveLength(first);
    expect(new Set(app.state.fuel.map(f => f.date)).size).toBe(first);
  });

  test('the plank moved every block from D on down one letter on the 8 test days; old logs move with them', async () => {
    const app = keep(await boot());
    const state = app.get(`hydrate(${JSON.stringify(v17State())})`);
    const o = state.logs['entry-0-1'];
    expect(
      Object.keys(o)
        .filter(k => !k.startsWith('_'))
        .sort(),
    ).toEqual(['C', 'E', 'F:1']);
    expect(o.E).toEqual([expect.objectContaining({ t: 900, ok: true })]);
    expect(o._names).toEqual({ C: 'Sit-Ups', E: 'Two-Mile', F: 'Cool' });
    expect(state.logs['c1-0-0'].D).toEqual([expect.objectContaining({ w: '225', r: '5' })]); // not a plank day: untouched
    for (const id of app.get('PLANK_DAYS'))
      expect(
        app.get(`SESS[${JSON.stringify(id)}].day.blocks.find(b => b.id === 'D').title`),
      ).toMatch(/plank/i);
  });
});

describe('calories burned (estimated)', () => {
  // c1-0-0: A Quick Hip Flow (5 min) and B Sprint Warm-Up (6 min) count by their planned minutes; D Back Squat (rest 2 min, as it was logged before v1.16.0) by its sets.
  const logSquat = (app, at0) =>
    app.get(
      `state.done['c1-0-0'] = today(); state.logs['c1-0-0'] = { _date: today(), _names: { D: 'Back Squat' }, D: [{ w: '225', r: '5', ok: true, at: ${at0} }, { w: '225', r: '5', ok: true, at: ${at0 + 600000} }] }`,
    );

  test('hidden without a weigh-in: the hint shows instead, never NaN', async () => {
    const app = keep(await boot());
    app.get(`state.settings.welcomed = true`);
    logSquat(app, Date.now() - 700000);
    expect(app.get(`workoutBurn('c1-0-0')`)).toMatchObject({ need: 'bw' });
    expect(app.get(`burnLine(workoutBurn('c1-0-0'))`)).toBe(
      'Add a weigh-in to see calories burned.',
    );
    app.w.location.hash = '#progress/chart/burn';
    await sleep(5);
    app.get('render()');
    const v = app.w.document.querySelector('#view').textContent;
    expect(v).toMatch(/Calories need a weigh-in/);
    expect(v).not.toMatch(/NaN|undefined/);
    app.w.location.hash = '#s/c1-0-0';
    await sleep(5);
    app.get('render()');
    expect(app.w.document.querySelector('#view').textContent).not.toMatch(/NaN|undefined/);
  });

  test('MET × kg × hours, rounded to 10, from the logged sets plus the planned warm-ups', async () => {
    const app = keep(await boot());
    app.get(`state.body = [{ id: 'b', date: today(), bw: 200, waist: null }]`);
    logSquat(app, Date.now() - 700000);
    const kg = 200 * 0.45359237,
      h = s => s / 3600;
    const want =
      Math.round((6.0 * kg * h(600 + 120) + 2.3 * kg * h(300) + 2.3 * kg * h(360)) / 10) * 10;
    expect(app.get(`workoutBurn('c1-0-0')`)).toMatchObject({ kcal: want, sec: 720 + 660 });
    expect(app.get(`burnLine(workoutBurn('c1-0-0'))`)).toBe(
      `About ${want} kcal · 23 min, estimated`,
    );
  });

  test('two workouts on one day add up, and a logged run counts too', async () => {
    const app = keep(await boot());
    app.get(`state.body = [{ id: 'b', date: today(), bw: 180, waist: null }]`);
    logSquat(app, Date.now() - 700000);
    app.get(`state.done['c1-0-1'] = today(); state.logs['c1-0-1'] = { _date: today() }`);
    const a = app.get(`workoutBurn('c1-0-0').kcal`),
      b = app.get(`workoutBurn('c1-0-1').kcal`);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(0);
    expect(app.get(`dayVal('burn', today(), dashData())`)).toBe(a + b);
    app.get(`state.cardio.push({ id: 'r1', date: today(), kind: 'run', mi: 3, sec: 1800 })`); // 6 mph: 9.3 MET
    const run = Math.round((9.3 * 180 * 0.45359237 * 0.5) / 10) * 10;
    expect(app.get(`cardioBurn(state.cardio[0]).kcal`)).toBe(run);
    expect(app.get(`dayVal('burn', today(), dashData())`)).toBe(a + b + run);
  });

  test('kilograms show the same estimate as pounds', async () => {
    const app = keep(await boot());
    app.get(
      `state.body = [{ id: 'b', date: today(), bw: 185, waist: null }]; state.cardio.push({ id: 'k', date: today(), kind: 'ruck', mi: 4, sec: 3300, pack: 45 })`,
    );
    logSquat(app, Date.now() - 700000);
    const lb = app.get('JSON.stringify([workoutBurn(today()), cardioBurn(state.cardio[0])])');
    app.get(`state.settings.units = 'kg'`);
    expect(app.get('JSON.stringify([workoutBurn(today()), cardioBurn(state.cardio[0])])')).toBe(lb);
  });

  test('a ruck stays inside the loaded-marching range (4 to 8 MET)', async () => {
    const app = keep(await boot());
    const met = (pack, mi, sec) =>
      app.get(`pandolfKcal(180, ${pack}, ${sec}, ${mi})`) / ((180 * 0.45359237 * sec) / 3600);
    for (const [p, mi, s] of [
      [0, 4, 3600],
      [45, 4, 3300],
      [100, 4, 2640],
      [200, 12, 3600],
      [10, 1, 3600],
    ]) {
      const m = met(p, mi, s);
      expect(m).toBeGreaterThanOrEqual(4 - 1e-9);
      expect(m).toBeLessThanOrEqual(8 + 1e-9);
    }
  });

  test('every program session has a sensible planned length, or none', async () => {
    const app = keep(await boot());
    const bad = app.get(
      `Object.keys(SESS).filter(id => { const p = plannedBurn(id); return p && !(p.sec > 0 && p.sec < 4 * 3600); })`,
    );
    expect(bad).toEqual([]);
  });
});

describe('waist-to-height ratio', () => {
  test('cut (not rounded) to 2 decimals, the Air Force bands at every edge, never NaN', async () => {
    const app = keep(await boot());
    const r = (w, h) => app.get(`whtr(${w}, ${h})`),
      band = x => app.get(`whtrBand(${x})`);
    expect(r(34.99, 70)).toBe(0.49); // 0.4998: cut, not rounded up
    expect(r(35, 70)).toBe(0.5);
    expect(r(38.49, 70)).toBe(0.54);
    expect(r(38.5, 70)).toBe(0.55);
    expect(band(0.49)).toBe('Under 0.50 · top score');
    expect(band(0.5)).toBe('0.50 to 0.54');
    expect(band(0.54)).toBe('0.50 to 0.54');
    expect(band(0.55)).toBe('0.55 or more · Air Force high-risk line');
    for (const [w, h] of [
      [0, 70],
      [34, 0],
      ['', 70],
      [34, ''],
      [null, null],
      ['x', 70],
      [34, 'NaN'],
      [1e308, 70],
    ])
      expect(app.get(`fmtRatio(whtr(${JSON.stringify(w)}, ${JSON.stringify(h)}))`)).toBe('—');
  });

  test('Body shows the ratio once there is a height', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.body = [{ id: 'b', date: today(), bw: 180, waist: 34 }]`,
    );
    app.w.location.hash = '#body';
    await sleep(5);
    app.get('render()');
    expect(app.w.document.querySelector('.bd-f').textContent).not.toMatch(/0\.48/);
    app.get(`state.profile.height = '70'; render()`);
    expect(app.w.document.querySelector('.bd-f').textContent).toMatch(/0\.48 under 0\.50/);
  });
});

describe('three tiers, the plank, and the broad jump scaled to height', () => {
  test('every test lands in the right tier exactly on each line, for both genders', async () => {
    const app = keep(await boot());
    app.get(
      `state.body = [{ id: 'b', date: today(), bw: 200, waist: null }]; state.profile.height = '70'`,
    );
    const tests = app.get('Object.keys(TESTS).filter(k => TESTS[k].tiers)');
    expect(tests).toContain('plank');
    for (const br of ['M', 'F'])
      for (const k of tests) {
        const L = app.get(`tierLines('${k}', '${br}')`),
          t = app.get(`TESTS['${k}']`);
        expect(L).toHaveLength(3);
        L.forEach((x, i) => {
          // ruck Force Multiplier is "under 44:00": exactly 44:00 is still Proven
          const at = app.get(`tierOf('${k}', ${x}, '${br}')`);
          expect(at, `${k} ${br} at line ${i}`).toBe(t.under && i === 2 ? 1 : i);
          const past = t.lower ? x - 1 : x + 1;
          expect(app.get(`tierOf('${k}', ${past}, '${br}')`), `${k} ${br} past line ${i}`).toBe(i);
        });
        const below = t.lower ? L[0] + 1 : L[0] - 1;
        expect(app.get(`tierOf('${k}', ${below}, '${br}')`)).toBe(-1);
      }
  });

  test('lifts need a bodyweight and the jump needs a height: the hint shows, never NaN', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.tests.push({ id: 't', ts: 1, type: 'broad', date: today(), value: 100 }, { id: 'u', ts: 2, type: 'squat', date: today(), value: 300 })`,
    );
    expect(app.get(`tierText('broad', 'M', 100)`)).toBe('Proven 1.4× height · add your height');
    expect(app.get(`tierText('squat', 'M', 300)`)).toBe('Proven 1.75× bodyweight · log a weigh-in');
    app.w.location.hash = '#progress/tests';
    await sleep(5);
    app.get('render()');
    expect(app.w.document.querySelector('#view').textContent).not.toMatch(/NaN|undefined/);
  });

  test('the jump target is the multiple × height rounded UP to the next half inch, for every height', async () => {
    const app = keep(await boot());
    for (let h = 48; h <= 96; h += 0.5)
      for (const m of [1.05, 1.2, 1.25, 1.3, 1.4, 1.5]) {
        const t = app.get(`jumpTarget(${m}, ${h})`),
          exact = m * h;
        expect(t * 2).toBe(Math.round(t * 2)); // a whole or half inch
        expect(t).toBeGreaterThanOrEqual(exact - 1e-6); // never under the standard
        expect(t - exact).toBeLessThan(0.5); // and the next half inch up, not further
      }
    expect(app.get('jumpTarget(1.25, 70)')).toBe(87.5);
    expect(app.get('jumpTarget(1.25, 71)')).toBe(89); // 88.75 rounds up to 89
    expect(app.get('jumpTarget(1.4, 69)')).toBe(97); // 96.6
  });

  test('a plank logs as a time where longer is better; a bare number is seconds', async () => {
    const app = keep(await boot());
    app.get(`state.settings.welcomed = true; state.profile.gender = 'M'; testForm('plank')`);
    app.w.document.querySelector('#tVal').value = '150';
    app.w.document
      .querySelector('#tForm')
      .dispatchEvent(new app.w.Event('submit', { cancelable: true }));
    expect(app.state.tests.at(-1)).toMatchObject({ type: 'plank', value: 150 });
    expect(app.get(`tierText('plank', 'M', 150)`)).toBe('Proven ✓ · next Force Multiplier 3:40');
  });
});

describe('tab bar, old links and ＋ Quick log', () => {
  test('Train · ＋ · Progress · More; old #tests and #combine links still open, under Progress', async () => {
    const app = keep(await populated());
    expect(
      [...app.w.document.querySelectorAll('.tabbar > *')].map(a => a.textContent.trim()),
    ).toEqual(['Train', 'Log', 'Progress', 'More']);
    expect(app.w.document.querySelector('#shareBtn')).toBeNull();
    for (const h of ['#tests', '#progress', '#combine']) {
      app.w.location.hash = h;
      await sleep(5);
      app.get('render()');
      expect(app.get('route.name')).toBe(h.slice(1));
      expect(app.w.document.querySelector('.tabbar [aria-current="page"]').dataset.tab).toBe(
        'progress',
      );
    }
    expect(app.errors).toEqual([]);
  });

  test('Share is a row under More', async () => {
    const app = keep(await populated());
    app.w.location.hash = '#more';
    await sleep(5);
    app.get('render()');
    expect(app.w.document.querySelector('#mShare').classList.contains('li')).toBe(true);
  });

  const targets = [
    ['weigh', app => expect(sheetH(app)).toMatch(/Weigh/i)],
    ['run', app => expect(sheetH(app)).toBe('Log a Run or Ruck')],
    [
      'test',
      app => {
        expect(sheetH(app)).toBe('Log a Test');
        expect(app.w.document.querySelector('#tType').value).toBe('two');
      },
    ],
    ['watch', app => expect(app.state.bt).toMatchObject({ label: 'Stopwatch' })],
    ['combine', app => expect(app.w.location.hash).toBe('#combine')],
  ];
  for (const [k, check] of targets)
    test(`＋ → ${k} reaches its form in two taps`, async () => {
      const app = keep(await populated());
      app.w.document.querySelector('#quickBtn').click();
      expect(sheetH(app)).toBe('Log');
      expect(app.w.document.querySelectorAll('#sheetBody .ql-tools [data-ql]').length).toBe(2); // v1.31.0: stopwatch and Combine sit apart
      expect(app.w.document.querySelectorAll('#sheetBody [data-ql]').length).toBe(5);
      app.w.document.querySelector(`#sheetBody [data-ql="${k}"]`).click();
      await sleep(5);
      check(app);
      expect(app.errors).toEqual([]);
    });

  test('a run logged from ＋ shows under Progress with its pace, and deletes on a second tap', async () => {
    const app = keep(await boot());
    app.get(`state.settings.welcomed = true; state.cardio = []; cardioSheet('run')`);
    app.w.document.querySelector('#cDist').value = '3.1';
    app.w.document.querySelector('#cTime').value = '24:48';
    app.w.document
      .querySelector('#cForm')
      .dispatchEvent(new app.w.Event('submit', { cancelable: true }));
    expect(app.state.cardio).toEqual([
      expect.objectContaining({ kind: 'run', mi: 3.1, sec: 1488, date: app.get('today()') }),
    ]);
    app.w.location.hash = '#progress/runs';
    await sleep(5);
    app.get('render()');
    expect(app.w.document.querySelector('#view').textContent).toMatch(/Run · 3\.1 mi in 24:48/);
    expect(app.w.document.querySelector('#view').textContent).toMatch(/8:00\/mi/);
    // v1.9.0: Delete lives in the run's detail sheet
    app.w.document.querySelector('[data-run]').click();
    await sleep(5);
    const del = app.w.document.querySelector('#sheetBody [data-delc]');
    del.click();
    expect(app.state.cardio).toHaveLength(1);
    app.w.document.querySelector('#sheetBody [data-delc]').click();
    expect(app.state.cardio).toHaveLength(0);
  });

  test('silly runs are refused with a plain message', async () => {
    const app = keep(await boot());
    for (const [d, t, msg] of [
      ['0', '20:00', /distance/],
      ['3', 'abc', /time/],
      ['10', '10:00', /world record/],
    ]) {
      app.get(`cardioSheet('run')`);
      app.w.document.querySelector('#cDist').value = d;
      app.w.document.querySelector('#cTime').value = t;
      app.w.document
        .querySelector('#cForm')
        .dispatchEvent(new app.w.Event('submit', { cancelable: true }));
      expect(app.toast()).toMatch(msg);
    }
    expect(app.state.cardio).toEqual([]);
  });
});

describe('first run', () => {
  test('one question, then the app; existing users never see it again', async () => {
    const app = keep(await boot());
    expect(app.get('route.name')).toBe('welcome');
    expect(
      ['', '1'].map(page => app.get(`viewWelcome('${page}')`).match(/data-step="(\w+)"/)[1]),
    ).toEqual(['hello', 'where']);
    expect(app.w.document.querySelectorAll('.ob-ans').length).toBe(2);
    const old = keep(await boot({ ls: { 'fmf-state': JSON.stringify(v17State()) } }));
    expect(old.get('route.name')).toBe('train');
  });
});
