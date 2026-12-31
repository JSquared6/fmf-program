// 5. Export → import round trip, export plumbing, and schema migrations.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';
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
const strip = s => {
  const c = structuredClone(s);
  delete c._saved;
  delete c.settings.lastBackup;
  return c;
};

describe('export', () => {
  test('download path: valid JSON blob, safe filename, object URL revoked', async () => {
    const app = keep(await populated());
    app.get(`state.routines[0].name = 'Ünïcödé 🏋️ 体力 "quotes" <tags>'; save();`);
    await app.flush();
    const original = app.snapshot();
    const { setTimeout: realTimeout } = app.w;
    app.w.setTimeout = (run, ms) => realTimeout(run, ms / 60); // the link is kept for a minute: here, a second
    await app.get('exportData()');
    expect(app.urls.clicks).toHaveLength(1);
    const { href, download } = app.urls.clicks[0];
    expect(download).toMatch(/^fmf-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const blob = app.urls.created.get(href);
    expect(blob.type).toBe('application/json');
    const text = await blobText(app.w, blob);
    const j = JSON.parse(text);
    expect(j).toMatchObject({
      app: 'fmf-program',
      appVersion: app.get('APP_VERSION'),
      schemaVersion: app.get('SCHEMA_VERSION'),
    });
    expect(strip(j.data)).toEqual(strip(original));
    expect(j.data.routines[0].name).toBe('Ünïcödé 🏋️ 体力 "quotes" <tags>'); // UTF-8 survives
    expect(app.urls.revoked).not.toContain(href);
    await sleep(1100);
    expect(app.urls.revoked).toContain(href); // URL.revokeObjectURL is called
    expect(app.w.document.querySelector(`a[href="${href}"]`)).toBeNull(); // the temporary link is removed
    expect(app.state.settings.lastBackup).toBe(app.get('today()'));
  });

  test('share-sheet path: a JSON File is shared and no download link is made', async () => {
    const app = keep(await populated());
    let shared;
    app.w.navigator.canShare = d => !!(d && d.files);
    app.w.navigator.share = async d => {
      shared = d;
    };
    await app.get('exportData()');
    expect(shared.files).toHaveLength(1);
    expect(shared.files[0].name).toMatch(/^fmf-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(shared.files[0].type).toBe('application/json');
    expect(JSON.parse(await blobText(app.w, shared.files[0])).app).toBe('fmf-program');
    expect(app.urls.clicks).toHaveLength(0);
    expect(app.state.settings.lastBackup).toBe(app.get('today()'));
  });

  test('share cancelled: nothing is downloaded and the backup is not marked done', async () => {
    const app = keep(await populated());
    app.w.navigator.canShare = () => true;
    app.w.navigator.share = async () => {
      throw new app.w.DOMException('cancelled', 'AbortError');
    };
    const last = app.state.settings.lastBackup;
    await app.get('exportData()');
    expect(app.urls.clicks).toHaveLength(0);
    expect(app.state.settings.lastBackup).toBe(last);
  });
});

describe('round trip', () => {
  test('export, then import into a clean phone, gives identical data', async () => {
    const src = keep(await populated());
    const original = src.snapshot();
    await src.get('exportData()');
    const text = await blobText(src.w, src.urls.created.get(src.urls.clicks[0].href));
    const dst = keep(await boot());
    expect(dst.state.routines).toEqual([]);
    const r = await dst.importText(text);
    expect(r.toast).toBe('Backup restored');
    expect(strip(dst.snapshot())).toEqual(strip(original));
    // and it is really on disk: a reload gives the same
    const again = keep(await boot({ idb: dst.idb, ls: dst.lsDump() }));
    expect(strip(again.snapshot())).toEqual(strip(original));
  });

  test('a second export of the imported data is identical to the first', async () => {
    const a = keep(await populated());
    await a.get('exportData()');
    const t1 = JSON.parse(await blobText(a.w, a.urls.created.get(a.urls.clicks[0].href)));
    const b = keep(await boot());
    await b.importText(JSON.stringify(t1));
    await b.get('exportData()');
    const t2 = JSON.parse(await blobText(b.w, b.urls.created.get(b.urls.clicks[0].href)));
    expect(strip(t2.data)).toEqual(strip(t1.data));
  });
});

describe('schema versions', () => {
  test('a v1 backup (no schemaVersion, old "v" field) migrates cleanly', async () => {
    const app = keep(await boot());
    const type = app.get('Object.keys(TESTS)[0]');
    const v1 = {
      v: 1,
      done: { 'entry-0-0': true },
      tests: [{ id: 't1', type, value: 12, date: '2025-06-01' }],
      logs: {},
      settings: { bracket: 'F', theme: 'dark' },
    };
    const r = await app.importText(JSON.stringify(v1)); // old exports were the bare state
    expect(r.toast).toBe('Backup restored');
    expect(app.state.schemaVersion).toBe(app.get('SCHEMA_VERSION'));
    expect(app.state.v).toBeUndefined();
    expect(app.state.settings).toMatchObject({
      bracket: 'F',
      theme: 'dark',
      units: 'lb',
      welcomed: true,
    });
    expect(app.state.tests).toHaveLength(1);
    expect(app.state.done['entry-0-0']).toBe(true);
  });

  test('a backup from an unsupported future schema is rejected gracefully', async () => {
    const app = keep(await populated());
    const before = app.snapshot();
    const future = app.get('SCHEMA_VERSION') + 1;
    const r = await app.importText(
      backup({ done: {}, tests: [], schemaVersion: future }, { schemaVersion: future }),
    );
    expect(r.toast).toMatch(/newer version/); // AUDIT-2 #3
    expect(app.snapshot()).toEqual(before);
  });
});
