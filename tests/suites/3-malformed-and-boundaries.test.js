// 3. Malformed files, wrong types, boundary values and oversized files.
import { describe, test, expect, afterEach } from 'vitest';
import { populated, sleep } from './harness.js';
import { backup, renderErrors, FAIL_TOAST } from './helpers.js';

let app;
afterEach(() => {
  app && app.close();
  app = null;
});

describe('files that are not backups are rejected and change nothing', () => {
  const cases = {
    'empty file': '',
    'truncated JSON': '{"version": 1, "workouts": [',
    'binary blob': new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0xff, 0xfe, 0x00, 0x01,
    ]),
    'plain text': 'hello, this is not json',
    null: 'null',
    'top-level array': '[]',
    number: '123',
    string: '"string"',
    'object without done/tests': '{"version":1,"workouts":[]}',
    'data is an array': '{"app":"fmf-program","data":[]}',
  };
  for (const [name, body] of Object.entries(cases)) {
    test(name, async () => {
      app = await populated();
      const before = { mem: app.snapshot(), disk: await app.stored() };
      const r = await app.importText(
        body instanceof Uint8Array ? new app.w.File([body], 'x.json') : body,
      );
      expect(r.toast).toBe(FAIL_TOAST);
      expect(app.snapshot()).toEqual(before.mem);
      expect(await app.stored()).toEqual(before.disk);
    });
  }
});

describe('wrong field types and boundary values', () => {
  test('wrong types fall back to defaults instead of crashing', async () => {
    app = await populated();
    const s = app.snapshot();
    Object.assign(s, {
      routines: 'not-an-array',
      food: { a: 1 },
      fuel: 'not-an-array',
      cardio: { a: 1 },
      logs: [],
      settings: 'x',
      goals: 5,
      workouts: 'not-an-array',
    });
    const r = await app.importText(backup(s));
    expect(r.toast).toBe('Backup restored');
    expect(app.state.routines).toEqual([]);
    expect(app.state.fuel).toEqual([]); // v1.8.0: food became fuel
    expect(app.state.cardio).toEqual([]);
    expect(app.state.food).toBeUndefined();
    expect(app.state.logs).toEqual({});
    expect(app.state.settings.units).toBe('lb');
    expect(app.state.workouts).toBeUndefined();
    expect(renderErrors(await app.visitAll())).toEqual([]);
  });

  test('every setting is checked: one with a value it can not have goes back to its default', async () => {
    app = await populated();
    const settings = app.get(`((wrong) => {
      const clean = BLANK().settings;
      const names = Object.keys(clean);
      const found = hydrate({ ...BLANK(), settings: Object.fromEntries(names.map(name => [name, wrong])) }).settings;
      return names.filter(name => JSON.stringify(found[name]) !== JSON.stringify(clean[name]));
    })({ wrong: 'value' })`);
    // a name here means: say which values it may have, in js/storage/clean-settings.js
    expect(settings).toEqual([]);
  });

  test('negative, NaN and Infinity food/body numbers are dropped', async () => {
    app = await populated();
    const s = app.snapshot();
    s.schemaVersion = 4; // a v1.7 backup: its food list moves into Fuel (v1.8.0)
    s.food = [
      {
        id: 'a1',
        date: '2026-01-02',
        label: 'x',
        cal: -5,
        p: 'NaN',
        c: 'Infinity',
        f: '-Infinity',
      },
      { id: 'a2', date: '2026-01-03', label: 'y', cal: 500, p: -1, c: 'Infinity', f: 20 },
    ];
    s.fuel = [
      {
        id: 'z1',
        date: '2026-01-04',
        b: [-5, 'NaN', 'Infinity', 100],
        l: ['Infinity', null, null, null],
      },
    ];
    s.body = [
      { id: 'b1', date: '2026-01-02', bw: 'Infinity', waist: -3 },
      { id: 'b2', date: '2026-01-03', bw: 180, waist: 'NaN' },
    ];
    await app.importText(backup(s));
    const fuel = Object.fromEntries(app.state.fuel.map(f => [f.date, f]));
    expect(fuel['2026-01-02']).toBeUndefined(); // nothing usable left in that entry
    expect(fuel['2026-01-03'].x[0].v).toEqual([500, null, null, 20]); // AUDIT-2 #7: "Infinity" macros
    expect(fuel['2026-01-04'].b).toEqual([null, null, null, 100]);
    expect(fuel['2026-01-04'].l).toBeUndefined();
    expect(app.state.body.map(({ u, ...r }) => r)).toEqual([
      { id: 'b2', date: '2026-01-03', bw: 180, waist: null },
    ]); // u: last changed (v1.7.0)
  });

  test('test results must have a real test type and a finite value', async () => {
    app = await populated();
    const s = app.snapshot();
    const type = app.get('Object.keys(TESTS)[0]');
    s.tests = [
      { id: 'ok', type, value: 10, date: '2026-01-02' },
      { id: 'n1', type, value: 'NaN', date: '2026-01-02' },
      { id: 'n2', type: 'nope', value: 1, date: '2026-01-02' },
      { id: 'n3', type: 'toString', value: 1, date: '2026-01-02' },
      { id: 'n4', type: 'constructor', value: 1, date: '2026-01-02' },
    ];
    await app.importText(backup(s));
    expect(app.state.tests.map(t => t.id)).toEqual(['ok']); // AUDIT-2 #6: inherited names
    expect(renderErrors(await app.visitAll())).toEqual([]);
  });

  test('logged sets with Infinity / 1e308 do not become records', async () => {
    app = await populated();
    const s = app.snapshot();
    s.logs['sample-0'].B[0] = { w: '1e308', r: 'Infinity', ok: true };
    await app.importText(backup(s));
    const prs = app.get('JSON.stringify(typeof bests === "function" ? bests() : null)');
    const page = (await app.visitAll())['#tests'];
    expect(page).not.toMatch(/Infinity|1e\+308/); // AUDIT-2 #7
    expect(prs || '').not.toMatch(/Infinity|1e\+308|null,"r":null/);
  });

  test('unknown bracket/theme settings are reset, and every screen still renders', async () => {
    app = await populated();
    const s = app.snapshot();
    s.settings.bracket = 'X';
    s.settings.theme = 'neon';
    await app.importText(backup(s));
    expect(renderErrors(await app.visitAll())).toEqual([]); // AUDIT-2 #5: #combine and #tests crash
    expect(['M', 'F']).toContain(app.state.settings.bracket);
  });

  test('a 100 KB+ string imports, renders escaped, and does not stall rendering', async () => {
    app = await populated();
    const s = app.snapshot();
    const long = '<b>' + 'A'.repeat(120_000) + '</b>';
    s.routines[0].name = long;
    s.fuel.find(f => f.x).x[0].name = long;
    s.cardio[0].kind = long;
    await app.importText(backup(s));
    const t0 = Date.now();
    const pages = await app.visitAll();
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(renderErrors(pages)).toEqual([]);
    expect(pages['#my']).toContain('&lt;b&gt;AAAA');
  });

  test('very long strings are capped on import', async () => {
    app = await populated();
    const s = app.snapshot();
    s.routines[0].name = 'A'.repeat(120_000);
    await app.importText(backup(s));
    expect(app.state.routines[0].name.length).toBeLessThanOrEqual(2000); // AUDIT-2 #13
  });

  test('invalid and far-future dates are rejected', async () => {
    app = await populated();
    const s = app.snapshot();
    s.schemaVersion = 4;
    s.food = [
      { id: 'd1', date: 'not-a-date', label: 'bad', cal: 100 },
      { id: 'd2', date: '2999-01-01', label: 'future', cal: 100 },
      { id: 'd3', date: '2026-01-02', label: 'ok', cal: 100 },
    ];
    s.fuel = [{ id: 'e1', date: '2999-02-01', b: [100, 1, 1, 1] }];
    s.cardio = [
      { id: 'k1', date: '2999-02-01', kind: 'run', mi: 3, sec: 1500 },
      { id: 'k2', date: '2026-01-02', kind: 'run', mi: 3, sec: 1500 },
    ];
    await app.importText(backup(s));
    expect(app.state.fuel.map(f => f.date)).toEqual(['2026-01-02']); // AUDIT-2 #8
    expect(app.state.fuel[0].x.map(e => e.id)).toEqual(['d3']);
    expect(app.state.cardio.map(c => c.id)).toEqual(['k2']);
  });
});

describe('file size limit', () => {
  test('a file over 20 MB is refused before it is read', async () => {
    app = await populated();
    const before = { mem: app.snapshot(), disk: await app.stored() };
    let reads = 0;
    const orig = app.w.FileReader.prototype.readAsText;
    app.w.FileReader.prototype.readAsText = function (...a) {
      reads++;
      return orig.apply(this, a);
    };
    const big = new app.w.File([new Uint8Array(20_000_001)], 'huge.json', {
      type: 'application/json',
    });
    const r = await app.importText(big);
    expect(r.toast).toBe('That file is too big to be a backup');
    expect(reads).toBe(0);
    expect(app.snapshot()).toEqual(before.mem);
    expect(await app.stored()).toEqual(before.disk);
  });

  test('after refusing a big file, the picker is cleared so the user can pick again', async () => {
    app = await populated();
    const big = new app.w.File([new Uint8Array(20_000_001)], 'huge.json');
    app.w.location.hash = '#settings';
    await sleep(20);
    const picker = app.w.document.querySelector('#impFile');
    Object.defineProperty(picker, 'files', { value: [big] });
    Object.defineProperty(picker, 'value', { value: 'C:\\fakepath\\huge.json', writable: true });
    picker.dispatchEvent(new app.w.Event('change'));
    await sleep(20);
    expect(app.toast()).toBe('That file is too big to be a backup');
    expect(picker.value).toBe('');
  });

  test('a backup saved with a UTF-8 BOM still imports', async () => {
    app = await populated();
    const r = await app.importText('﻿' + backup(app.snapshot()));
    expect(r.toast).toBe('Backup restored'); // AUDIT-2 #11
  });
});
