// 4. Existing data survives failed imports, storage failures and quota errors.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';
import { backup, FAIL_TOAST } from './helpers.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);

/** A different, valid backup to import over the seeded data. */
const otherBackup = () =>
  backup({
    done: { 'entry-0-0': true },
    tests: [],
    routines: [
      {
        id: 'new1',
        name: 'Imported Routine',
        notes: '',
        items: [{ name: 'Row', sets: '3', reps: '10' }],
      },
    ],
    settings: { bracket: 'M', units: 'lb' },
  });

describe('failed imports leave existing data untouched', () => {
  for (const [name, text] of Object.entries({
    corrupt: '{"done":{},"tests":[',
    'wrong shape': '{"done":1}',
    'not JSON': '%%%',
  })) {
    test(name, async () => {
      const app = keep(await populated());
      const before = { mem: app.snapshot(), disk: await app.stored() };
      expect(before.mem.routines[0].name).toBe('Upper Pump (sample)');
      const r = await app.importText(text);
      expect(r.toast).toBe(FAIL_TOAST);
      expect(app.snapshot()).toEqual(before.mem);
      expect(await app.stored()).toEqual(before.disk);
      // and after a reload of the same phone
      const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
      expect(again.snapshot()).toEqual(before.mem);
    });
  }

  test('a backup from a newer app version is refused, not half-imported', async () => {
    const app = keep(await populated());
    const before = { mem: app.snapshot(), disk: await app.stored() };
    const r = await app.importText(
      backup(
        { ...JSON.parse(otherBackup()).data, schemaVersion: 99, newField: { x: 1 } },
        { schemaVersion: 99 },
      ),
    );
    expect(r.toast).toMatch(/newer version/); // AUDIT-2 #3: warning is overwritten by "Backup restored"
    expect(app.snapshot()).toEqual(before.mem);
    expect(await app.stored()).toEqual(before.disk);
  });

  test('replacing data keeps a recoverable copy of what was there', async () => {
    const app = keep(await populated());
    await app.importText(backup({ done: {}, tests: [] })); // a near-empty but valid-shaped file
    expect(app.state.routines).toEqual([]);
    const copy = await app.get("DB.get('preimport')");
    expect(JSON.stringify(copy)).toContain('Upper Pump (sample)'); // AUDIT-2 #2
  });

  test('"Undo the import" in Settings puts the old data back, on disk too', async () => {
    const app = keep(await populated());
    const before = app.snapshot();
    await app.importText(otherBackup());
    expect(app.state.routines.map(r => r.name)).toEqual(['Imported Routine']);
    app.w.location.hash = '#settings';
    app.get('render()');
    const btn = app.w.document.querySelector('#undoImp');
    expect(btn).not.toBeNull();
    btn.click();
    btn.click(); // two taps, like every destructive action
    await sleep(250);
    expect(app.toast()).toBe('Import undone');
    const strip = s => {
      const c = structuredClone(s);
      delete c._saved;
      return c;
    };
    expect(strip(app.snapshot())).toEqual(strip(before));
    expect(app.w.document.querySelector('#undoImp')).toBeNull(); // the copy is used up
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(strip(again.snapshot())).toEqual(strip(before));
  });
});

describe('storage failures during import', () => {
  const quota = w => {
    const e = new w.DOMException('The quota has been exceeded.', 'QuotaExceededError');
    return () => {
      throw e;
    };
  };

  test('QuotaExceededError on localStorage AND IndexedDB failure: user is warned and old data returns on reload', async () => {
    const app = keep(await populated());
    const before = app.snapshot();
    const lsBefore = app.lsDump();
    app.w.Storage.prototype.setItem = quota(app.w);
    app.get('DB.db.transaction = () => { throw new DOMException("aborted", "AbortError"); }');
    await app.importText(otherBackup());
    await sleep(200);
    expect(app.toast()).toMatch(/Can't save/);
    // the phone restarts: nothing on disk was touched
    const again = keep(await boot({ idb: app.idb, ls: lsBefore }));
    expect(again.snapshot()).toEqual(before);
  });

  test('QuotaExceededError on localStorage only: IndexedDB keeps the import and wins on reload', async () => {
    const app = keep(await populated());
    const lsBefore = app.lsDump();
    app.w.Storage.prototype.setItem = quota(app.w);
    await app.importText(otherBackup());
    await sleep(100);
    const again = keep(await boot({ idb: app.idb, ls: lsBefore }));
    expect(again.state.routines.map(r => r.name)).toEqual(['Imported Routine']);
  });

  test('IndexedDB transaction aborts mid-write: localStorage keeps the import and wins on reload', async () => {
    const app = keep(await populated());
    app.get(`(() => { const real = DB.db.transaction.bind(DB.db); DB.db.transaction = (...a) => { const tx = real(...a);
      const os = tx.objectStore('kv'); tx.objectStore = () => ({ put: () => { tx.abort(); throw new DOMException('aborted', 'AbortError'); }, get: os.get.bind(os) }); return tx; }; })()`);
    await app.importText(otherBackup());
    await sleep(100);
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(again.state.routines.map(r => r.name)).toEqual(['Imported Routine']);
    // and the IndexedDB copy is the old, complete one, never a partial write
    const st = await again.stored();
    expect(JSON.parse(st.idb).routines[0].name).toBe('Upper Pump (sample)');
  });

  test('"Backup restored" is only shown once the data is safely saved', async () => {
    const app = keep(await populated());
    app.w.Storage.prototype.setItem = quota(app.w);
    app.get('DB.db.transaction = () => { throw new DOMException("aborted", "AbortError"); }');
    const toasts = [];
    const t = app.w.document.querySelector('#toast');
    new app.w.MutationObserver(() => toasts.push(t.textContent)).observe(t, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    await app.importText(otherBackup());
    await sleep(200);
    expect(toasts).not.toContain('Backup restored'); // AUDIT-2 #4: success is announced before saving
  });
});
