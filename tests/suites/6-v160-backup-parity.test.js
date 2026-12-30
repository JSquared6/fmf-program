// 6. v1.6.0 backup parity: the new profile and reminder fields survive export → import,
// and older v1.5.x backups (schema 2) import with safe defaults for them.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated } from './harness.js';
import { backup } from './helpers.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const blobText = (w, blob) =>
  new Promise((res, rej) => {
    const r = new w.FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsText(blob);
  });

const PROFILE = {
  preferred: 'Jo',
  first: 'Jordan',
  middle: 'Q',
  last: 'Smith',
  birthday: '1990-05-17',
  gender: 'F',
  height: '66.5',
};
const REMIND = {
  sound: false,
  remindFuel: false,
  remindFuelHour: 21,
  remindWeigh: true,
  remindWeighDays: 14,
  tips: false,
  tipsSeen: { train: true },
  assessDismissed: true,
  guideSeen: true,
  start: 'entry',
};

describe('v1.6.0 fields in backups', () => {
  test('export carries profile + reminder settings, and import restores them exactly', async () => {
    const src = keep(await populated());
    src.get(
      `S.profile = ${JSON.stringify(PROFILE)}; Object.assign(S.settings, ${JSON.stringify(REMIND)}); save();`,
    );
    await src.flush();
    await src.get('exportData()');
    const j = JSON.parse(await blobText(src.w, src.urls.created.get(src.urls.clicks[0].href)));
    expect(j.schemaVersion).toBe(src.get('SCHEMA_VERSION'));
    expect(j.data.profile).toEqual(PROFILE);
    expect(j.data.settings).toMatchObject(REMIND);

    const dst = keep(await boot());
    const r = await dst.importText(JSON.stringify(j));
    expect(r.toast).toBe('Backup restored');
    expect(dst.S.profile).toEqual(PROFILE);
    expect(dst.S.settings).toMatchObject(REMIND);
    expect(dst.S.schemaVersion).toBe(dst.get('SCHEMA_VERSION'));
  });

  test('a v1.5.x backup (schema 2, no profile/reminders) imports with safe defaults', async () => {
    const old = {
      schemaVersion: 2,
      done: { 'entry-0-0': '2026-11-01' },
      tests: [],
      logs: {},
      settings: { units: 'kg', welcomed: true, lastBackup: '2026-11-01' },
    };
    const app = keep(await boot());
    const r = await app.importText(backup(old));
    expect(r.toast).toBe('Backup restored');
    const S = app.S;
    expect(S.schemaVersion).toBe(app.get('SCHEMA_VERSION')); // upgraded all the way (3 in v1.6, 4 from v1.7.0)
    expect(S.profile).toEqual({
      preferred: '',
      first: '',
      middle: '',
      last: '',
      birthday: '',
      gender: '',
      height: '',
    });
    expect(S.settings).toMatchObject({
      units: 'kg',
      welcomed: true,
      guideSeen: true,
      start: 'free',
      tips: true,
      assessDismissed: false,
      remindFuel: true,
      remindFuelHour: 19,
      remindWeigh: true,
      remindWeighDays: 7,
      entriesAtBackup: 0,
      sound: true,
      tipShown: false,
    });
    expect(S.settings.tipsSeen).toEqual({});
    expect(S.settings.nudged).toEqual({});
    expect(S.done['entry-0-0']).toBe('2026-11-01'); // nothing lost
    expect(app.errors).toEqual([]);
  });

  test('bad values in the new fields fall back to defaults instead of breaking the app', async () => {
    const app = keep(await boot());
    const bad = {
      schemaVersion: 3,
      done: {},
      tests: [],
      profile: {
        preferred: { x: 1 },
        first: 'A'.repeat(500),
        birthday: 'yesterday',
        gender: 'X',
        middle: 5,
      },
      settings: {
        remindFuelHour: 99,
        remindWeighDays: 5,
        tips: 'yes',
        tipsSeen: { __proto__: true, ok: 7 },
        start: 'mars',
        nudged: [1],
        sound: 'loud',
      },
    };
    const r = await app.importText(backup(bad, { schemaVersion: 3 }));
    expect(r.toast).toBe('Backup restored');
    const S = app.S;
    expect(typeof S.profile.preferred).toBe('string');
    expect(S.profile.first.length).toBeLessThanOrEqual(40);
    expect(S.profile.birthday).toBe('');
    expect(S.profile.gender).toBe('');
    expect(S.settings.remindFuelHour).toBe(19);
    expect(S.settings.remindWeighDays).toBe(7);
    expect(S.settings.tips).toBe(true);
    expect(S.settings.sound).toBe(true);
    expect(S.settings.start).toBe('');
    expect(S.settings.tipsSeen).toEqual({});
    expect(S.settings.nudged).toEqual({});
  });

  test('the IndexedDB database version is still 1 (no silent bump)', async () => {
    const app = keep(await boot());
    expect(app.get('DB.db.version')).toBe(1);
  });
});

describe('upgrading a phone from v1.5.3', () => {
  test('saved v1.5.3 data opens straight to Train in v1.6.0: no welcome, no guide, nothing lost', async () => {
    const old = {
      schemaVersion: 2,
      done: { 'entry-0-0': '2026-11-01', 'entry-0-1': '2026-11-02' },
      tests: [],
      logs: { 'entry-0-0': { _date: '2026-11-01', B: [{ w: '225', r: '5', ok: true }] } },
      food: [{ id: 'f1', date: '2026-11-01', cal: 2500, p: 180, c: null, f: null, label: 'Day' }],
      body: [],
      extra: [],
      combine: [],
      routines: [],
      runs: [],
      notes: {},
      libDone: {},
      goals: { squat: '', hex: '', bench: '' },
      settings: {
        units: 'lb',
        bracket: 'F',
        theme: 'dark',
        welcomed: true,
        lastBackup: '2026-11-01',
        tipShown: true,
      },
      _saved: 1,
    };
    const app = keep(await boot({ ls: { 'fmf-state': JSON.stringify(old) } }));
    expect(app.get('APP_VERSION')).toMatch(/^1\.([6-9]|\d\d)\.\d+$/); // any v1.6.x to v1.8.x opens old data the same way
    expect(app.get('route.name')).toBe('train');
    const S = app.S;
    expect(S.schemaVersion).toBe(app.get('SCHEMA_VERSION'));
    expect(S.settings).toMatchObject({
      welcomed: true,
      guideSeen: true,
      start: 'free',
      bracket: 'F',
      theme: 'dark',
      tips: true,
    });
    expect(S.done).toEqual(old.done);
    expect(S.logs['entry-0-0'].B[0]).toMatchObject({ w: '225', r: '5', ok: true });
    expect(S.fuel).toHaveLength(1); // v1.8.0: the food list moved into Fuel, one record per day
    expect(S.fuel[0].x[0].v).toEqual([2500, 180, null, null]);
    expect(app.errors).toEqual([]);
  });
});
