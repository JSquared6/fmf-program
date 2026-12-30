// 12. v1.7.0: saved data in `meta` plus month chunks, sync-ready ids and last-changed times, tombstones,
// the move from the old single copy, merge import, the storage meter, What's new after an update, and the faster launch.
import { describe, test, expect, afterEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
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
const mkey = d => 'm-' + d.slice(0, 7);

/** A v1.6.3 save (schema 3) with entries spread over about four months. Some records have no id, as old saves can. */
function legacyState({ timer = null } = {}) {
  const done = {},
    logs = {},
    notes = {};
  [
    'entry-0-0',
    'entry-0-1',
    'entry-0-2',
    'entry-0-3',
    'entry-0-4',
    'c1-0-0',
    'c1-0-1',
    'c1-0-2',
  ].forEach((id, i) => {
    const d = day(110 - i * 14);
    done[id] = d;
    logs[id] = {
      _date: d,
      _names: { B: 'Bench Press' },
      B: [{ w: String(200 + i * 5), r: '5', ok: true }, {}, { w: '185', r: '8', ok: true }],
    };
    notes[id] = 'felt good ' + i;
  });
  done['c1-0-3'] = true; // an old check mark without a date
  return {
    schemaVersion: 3,
    done,
    logs,
    notes,
    libDone: { 'hotel-0-0': [day(40)] },
    extra: [
      { id: 'x1', date: day(30), name: 'Extra lift', notes: '', sets: [{ w: '100', r: '5' }] },
    ],
    tests: [
      { id: 't1', ts: 1700000000000, type: 'squat', date: day(100), value: 315 },
      { ts: 1700000000001, type: 'bench', date: day(20), value: 245 },
    ],
    combine: [],
    runs: [],
    food: Array.from({ length: 30 }, (_, i) => ({
      id: 'f' + i,
      date: day(i * 4),
      cal: 2500 + i,
      p: 180,
      c: null,
      f: null,
      label: 'Day',
    })).concat([{ date: day(3), cal: 600, p: 40, c: 60, f: 20, label: 'Lunch' }]),
    body: [
      { id: 'b1', date: day(60), bw: 186, waist: 34 },
      { id: 'b2', date: day(2), bw: 184, waist: 33.5 },
    ],
    routines: [
      {
        id: 'r1',
        name: 'Upper',
        notes: '',
        items: [{ name: 'Row', sets: '3', reps: '10', rest: '60 s', load: '' }],
      },
    ],
    goals: { squat: '335', hex: '', bench: '' },
    profile: { preferred: 'Jo', first: '', middle: '', last: '', birthday: '', gender: 'M' },
    settings: {
      units: 'lb',
      bracket: 'M',
      theme: 'dark',
      welcomed: true,
      guideSeen: true,
      start: 'entry',
      tipShown: true,
      lastBackup: day(10),
    },
    timer,
    bt: null,
    cbDraft: null,
    clock: { start: null, acc: 0 },
    _saved: Date.now() - 60000,
  };
}
/** Drop what v1.7.0 adds (ids, u, set-row ids) and put lists in a fixed order, to compare data before and after. */
function canon(s) {
  const c = JSON.parse(JSON.stringify(s));
  delete c._saved;
  delete c.schemaVersion;
  delete c.tombs;
  for (const k of ['lastSeenVersion', 'toursSeen', 'splashSeen']) delete c.settings[k];
  const strip = x => {
    if (Array.isArray(x)) return x.map(strip);
    if (x && typeof x === 'object') {
      const o = {};
      for (const [k, v] of Object.entries(x))
        if (k !== 'u' && k !== '_u' && k !== 'id') o[k] = strip(v);
      return o;
    }
    return x;
  };
  const out = strip(c);
  for (const k of ['fuel', 'body', 'extra', 'runs', 'tests', 'combine', 'routines', 'cardio'])
    out[k] = out[k].map(x => JSON.stringify(x)).sort(); // v1.8.0: food became fuel
  return out;
}
/** Boot a phone that has a v1.6.3 save in both stores, the way v1.6.3 left it. */
async function bootLegacy(state) {
  const idb = new IDBFactory();
  await new Promise(res => {
    const rq = idb.open('fmf-program', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onsuccess = () => {
      const tx = rq.result.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(state, 'state');
      tx.oncomplete = () => {
        rq.result.close();
        res();
      };
    };
  });
  const app = await boot({ idb, ls: { 'fmf-state': JSON.stringify(state) } });
  await sleep(150); // the move into the new layout finishes in the background
  return app;
}
const sheetText = app =>
  app.w.document.querySelector('#sheet').open
    ? app.w.document.querySelector('#sheetBody').textContent
    : '';

describe('moving a v1.6.3 save into the new layout (schema 3 → 4)', () => {
  test('same data before and after, every record gets an id and u, and the old copy is deleted once the new keys are read back', async () => {
    const old = legacyState();
    const app = keep(await bootLegacy(old));
    const expected = app.get(`hydrate(${JSON.stringify(old)})`);
    expect(canon(app.state)).toEqual(canon(expected));
    expect(app.state.schemaVersion).toBe(app.get('SCHEMA_VERSION'));
    for (const k of ['fuel', 'body', 'extra', 'tests', 'routines'])
      for (const x of app.state[k]) {
        expect(x.id).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(x.u).toBeGreaterThan(0);
      }
    for (const o of Object.values(app.state.logs)) expect(o._u).toBeGreaterThan(0);
    expect(app.state.tests.find(t => t.id === 't1').u).toBe(1700000000000); // u from the record's own timestamp
    // new keys present, old ones gone
    const st = await app.stored();
    expect(JSON.parse(st.idb).fuel).toHaveLength(31); // 31 food entries on 31 different days: one Fuel record each
    const legacy = await app.legacy();
    expect(legacy.ls).toBeNull();
    expect(legacy.idb).toBeNull();
    const meta = app.get('loadAll()');
    const r = await meta;
    expect(r.meta.months.length).toBeGreaterThanOrEqual(4);
    expect(r.meta.months.every(m => /^m-\d{4}-\d{2}$/.test(m))).toBe(true);
    expect(r.missing).toEqual([]);
    // a reload reads the new layout and gives the same data
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(canon(again.state)).toEqual(canon(expected));
    expect(again.errors).toEqual([]);
  });

  test('records land in the month of their date; check marks without a date, tests and workouts stay in meta', async () => {
    const app = keep(await bootLegacy(legacyState()));
    const r = await app.get('loadAll()');
    const meta = r.meta,
      chunks = Object.fromEntries(r.raw);
    expect(meta.done['c1-0-3']).toBe(true);
    expect(meta.tests).toHaveLength(2);
    expect(meta.routines).toHaveLength(1);
    expect(meta.fuel).toEqual([]);
    for (const [k, c] of Object.entries(chunks)) {
      for (const f of c.fuel || []) expect(mkey(f.date)).toBe(k);
      for (const [id, d] of Object.entries(c.done || {})) expect(mkey(d)).toBe(k);
      for (const o of Object.values(c.logs || {})) expect(mkey(o._date)).toBe(k);
    }
  });

  test("if a month can't be read while the old copy still exists, both are merged and nothing is lost", async () => {
    const old = legacyState();
    const app = keep(await bootLegacy(old));
    const r = await app.get('loadAll()');
    const lost = r.meta.months[0];
    // the phone lost one month and still has the old single copy
    const ls = app.lsDump();
    delete ls['fmf-' + lost];
    ls['fmf-state'] = JSON.stringify(old);
    await new Promise(res => {
      const tx = app.get('DB.db').transaction('kv', 'readwrite');
      tx.objectStore('kv').delete(lost);
      tx.objectStore('kv').put(old, 'state');
      tx.oncomplete = res;
    });
    const again = keep(await boot({ idb: app.idb, ls }));
    await sleep(150);
    expect(canon(again.state)).toEqual(canon(app.get(`hydrate(${JSON.stringify(old)})`)));
  });
});

describe('saving only what changed', () => {
  test('an edit in this month writes meta and this month only; old months are untouched', async () => {
    const app = keep(await bootLegacy(legacyState()));
    await app.flush();
    app.get(
      `window.__puts = []; const real = DB.write; DB.write = (puts, ...r) => { window.__puts.push(puts.map(p => p[0])); return real(puts, ...r); }`,
    );
    app.get(`state.fuel.find(f => f.date === today()).s = [700, 50, null, null]; flush();`);
    await sleep(50);
    expect(app.get('window.__puts')).toEqual([[mkey(day(0)), 'meta']]);
    app.get('flush()');
    await sleep(50);
    expect(app.get('window.__puts')[1]).toEqual(['meta']); // nothing changed: meta only
  });

  test('localStorage keeps meta plus this month and last month only (IndexedDB has everything)', async () => {
    const app = keep(await bootLegacy(legacyState()));
    await app.flush();
    const lsMonths = Object.keys(app.lsDump())
      .filter(k => /^fmf-m-/.test(k))
      .map(k => k.slice(4))
      .sort();
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    const prev = `m-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    expect(lsMonths.every(k => k === mkey(day(0)) || k === prev)).toBe(true);
    const r = await app.get('loadAll()');
    expect(r.meta.months.length).toBeGreaterThan(lsMonths.length);
  });

  test('without IndexedDB, localStorage holds every month', async () => {
    const app = keep(await populated());
    app.get('DB.db = null; Store.last.clear()');
    await app.flush();
    const r = await app.get('loadAll()');
    expect(r.missing).toEqual([]);
    for (const m of r.meta.months) expect(app.lsDump()['fmf-' + m]).toBeTruthy();
  });

  test('a save cut off before IndexedDB finished: the reload has the last complete save, newer key wins', async () => {
    const app = keep(await populated());
    const before = app.snapshot();
    // IndexedDB never finishes and localStorage is full: nothing new reaches either store
    app.get(
      `DB.db.transaction = () => { throw new DOMException('aborted', 'AbortError'); }; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }`,
    );
    app.get(`state.notes['entry-0-0'] = 'lost on the way'; flush()`);
    await sleep(50);
    expect(app.w.document.querySelector('#saveWarn').hidden).toBe(false); // the user is told
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(again.state.notes['entry-0-0']).toBe(before.notes['entry-0-0']);
    expect(again.errors).toEqual([]);
  });

  test('IndexedDB failed but localStorage took the save: the reload picks the newer copy of each key', async () => {
    const app = keep(await populated());
    app.get(`DB.db.transaction = () => { throw new DOMException('aborted', 'AbortError'); }`);
    app.get(
      `state.notes['entry-0-0'] = 'kept by the spare copy'; state.routines[0].name = 'Renamed'; flush()`,
    );
    await sleep(50);
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(again.state.notes['entry-0-0']).toBe('kept by the spare copy');
    expect(again.state.routines[0].name).toBe('Renamed');
  });
});

describe('ids, last-changed times and tombstones', () => {
  test('an edit bumps u; a delete leaves a tombstone no screen shows; a record that comes back clears it', async () => {
    const app = keep(await populated());
    const f = app.get('state.fuel[0]'),
      u0 = f.u,
      id = f.id;
    await sleep(5);
    app.get('state.fuel[0].t = [1234, null, null, null]; flush()');
    await sleep(20);
    expect(app.get('state.fuel[0].u')).toBeGreaterThan(u0);
    app.get(`state.fuel = state.fuel.filter(x => x.id !== ${JSON.stringify(id)}); flush()`);
    await sleep(20);
    const tomb = app.get(`state.tombs.find(t => t.id === ${JSON.stringify(id)})`);
    expect(tomb).toMatchObject({ id, del: true, k: 'fuel' });
    expect(tomb.u).toBeGreaterThan(0);
    const pages = await app.visitAll();
    expect(Object.values(pages).join('')).not.toMatch(/1234/);
    // a check mark cleared, then set again
    app.get(`delete state.done['entry-0-0']; flush()`);
    await sleep(10);
    expect(app.get(`state.tombs.some(t => t.k === 'done' && t.id === 'entry-0-0')`)).toBe(true);
    app.get(`state.done['entry-0-0'] = today(); flush()`);
    await sleep(10);
    expect(app.get(`state.tombs.some(t => t.k === 'done' && t.id === 'entry-0-0')`)).toBe(false);
  });

  test('logged set rows get an id when first saved', async () => {
    const app = keep(await populated());
    app.get(
      `state.logs['entry-0-0'] = { _date: today(), B: [{ w: '100', r: '5', ok: true }, {}] }; flush()`,
    );
    await sleep(10);
    const rows = app.get(`state.logs['entry-0-0'].B`);
    expect(rows[0].id).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(rows[1].id).toBeUndefined(); // an empty gap stays empty
  });

  test('tombstones older than 180 days are dropped; deleted records in an imported file never reach a list', async () => {
    const app = keep(await populated());
    const s = app.snapshot();
    s.tombs = [
      { id: 'old', del: true, u: Date.now() - 200 * 864e5, k: 'fuel' },
      { id: 'recent', del: true, u: Date.now() - 864e5, k: 'fuel' },
      { id: 'bad', del: true, u: 'x', k: 'fuel' },
      { id: 'kind', del: true, u: Date.now(), k: 'nope' },
    ];
    s.fuel.push({ id: 'ghost', date: day(9), t: [1, null, null, null], del: true });
    s.cardio.push({ id: 'ghost2', date: day(9), kind: 'run', mi: 3, sec: 1500, del: true });
    await app.importText(backup(s, { schemaVersion: 5 }));
    expect(app.state.tombs.map(t => t.id)).toEqual(['recent']);
    expect(app.state.fuel.some(f => f.id === 'ghost')).toBe(false);
    expect(app.state.cardio.some(f => f.id === 'ghost2')).toBe(false);
  });

  test('erasing everything or importing (replace) leaves no tombstones for what was there', async () => {
    const app = keep(await populated());
    app.get(`state = BLANK(); flush()`);
    await sleep(10);
    expect(app.state.tombs).toEqual([]);
  });
});

describe('merge import', () => {
  test('same id keeps the newer u, new records are added, a newer tombstone removes, and undo puts it back', async () => {
    const app = keep(await populated());
    // one Fuel record per day, so each lives on its own day (v1.8.0)
    app.get(`state.fuel = [{ id: 'keep', date: '${day(12)}', t: [100, null, null, null], u: 1000 }, { id: 'upd', date: '${day(11)}', t: [200, null, null, null], u: 1000 },
      { id: 'gone', date: '${day(10)}', t: [300, null, null, null], u: 1000 }]; stampBase(state); flush()`);
    await sleep(20);
    const before = app.snapshot();
    const inc = JSON.parse(JSON.stringify(before));
    inc.fuel = [
      { id: 'upd', date: day(11), t: [222, null, null, null], u: Date.now() + 1000 },
      { id: 'new', date: day(9), t: [400, null, null, null], u: 5 },
    ];
    inc.tombs = [{ id: 'gone', del: true, u: Date.now() + 1000, k: 'fuel' }];
    inc.routines = [
      {
        id: 'other',
        name: 'From the other phone',
        notes: '',
        items: [{ name: 'Row', sets: '3', reps: '10' }],
        u: 5,
      },
    ];
    inc.settings.units = 'kg'; // settings stay as they are on this phone
    app.get(
      `importData(new File([${JSON.stringify(backup(inc, { schemaVersion: 5 }))}], 'b.json', { type: 'application/json' }), 'merge')`,
    );
    for (let i = 0; i < 100 && app.toast() !== 'Backup merged'; i++) await sleep(10);
    await sleep(250);
    expect(app.toast()).toBe('Backup merged');
    const cal = s => Object.fromEntries(s.fuel.map(f => [f.id, f.t[0]]));
    expect(cal(app.state)).toEqual({ keep: 100, upd: 222, new: 400 });
    expect(app.state.routines.map(r => r.name).sort()).toEqual([
      'From the other phone',
      'Upper Pump (sample)',
    ]);
    expect(app.state.settings.units).toBe('lb');
    // on disk too
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(cal(again.state)).toEqual({ keep: 100, upd: 222, new: 400 });
    // undo
    await app.get('undoImport()');
    await sleep(250);
    expect(cal(app.state)).toEqual({ keep: 100, upd: 200, gone: 300 });
  });

  test("a v1.6 backup (schema 3) still imports with Replace, and This phone's What's new state is kept", async () => {
    const app = keep(await populated());
    const seen = app.get('state.settings.lastSeenVersion');
    const r = await app.importText(
      backup(legacyState(), { schemaVersion: 3, appVersion: '1.6.3' }),
    );
    expect(r.toast).toBe('Backup restored');
    expect(app.state.fuel).toHaveLength(31);
    expect(app.state.settings.lastSeenVersion).toBe(seen);
  });
});

describe('Settings → Storage', () => {
  test('shows the data size and months, the phone quota and the protected status', async () => {
    const app = keep(await bootLegacy(legacyState()));
    app.w.navigator.storage = {
      estimate: async () => ({ usage: 3 * 1048576, quota: 2 * 2 ** 30 }),
      persisted: async () => true,
      persist: async () => true,
    };
    await app.flush();
    app.w.location.hash = '#settings';
    await sleep(5);
    app.get('render()');
    await sleep(20);
    const $ = s => app.w.document.querySelector(s).textContent;
    expect($('#stData')).toMatch(/^\d+ KB · \d+ months of entries$/);
    expect($('#stUse')).toMatch(/2\.0 GB/);
    expect($('#stPersist')).toMatch(/Yes/);
  });
});

describe("What's new after an update", () => {
  test('a fresh install sees no sheet, and remembers this version silently', async () => {
    const app = keep(await boot());
    expect(sheetText(app)).toBe('');
    expect(app.state.settings.lastSeenVersion).toBe(app.get('APP_VERSION'));
  });

  test('an upgrade from 1.6.3 sees it once; a reload does not show it again', async () => {
    const app = keep(await bootLegacy(legacyState()));
    expect(sheetText(app)).toMatch(/Updated to version 1\.32\.0/);
    expect(sheetText(app)).toMatch(/Your logs, tests and settings are all still here\./);
    expect(app.w.document.querySelectorAll('#sheetBody .wn-list li').length).toBe(6); // 1.32.0, 1.31.0, 1.30.0, 1.29.0, 1.28.0, 1.27.0, 1.26.0, 1.25.0, 1.24.0, 1.23.1, 1.23.0, 1.21.0, 1.20.0, 1.19.0, 1.18.0, 1.17.0, 1.16.0, 1.15.0, 1.14.1, 1.14.0, 1.13.0, 1.9.2, 1.9.1, 1.9.0 and older together, capped at 6
    expect(app.w.document.querySelector('#wnTour')).not.toBeNull(); // 1.9.0 moved controls: it offers the tour
    expect(app.state.settings.lastSeenVersion).toBe('1.32.0');
    await app.flush();
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(sheetText(again)).toBe('');
  });

  test('it never shows mid-workout: it waits for the next quiet launch', async () => {
    const busy = legacyState({ timer: { end: Date.now() + 60000, total: 90, label: 'Rest' } });
    const app = keep(await bootLegacy(busy));
    expect(sheetText(app)).toBe('');
    expect(app.state.settings.lastSeenVersion).toBe('1.6.3');
    app.get('state.timer = null; Rest.stop && Rest.stop(true); flush()');
    await sleep(20);
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(sheetText(again)).toMatch(/What's new/i);
  });

  test('several skipped versions are merged, newest first, capped at 6 items', async () => {
    const app = keep(await populated());
    app.get(
      `WHATS_NEW.push({ v: '1.6.5', major: false, items: [1, 2, 3, 4].map(n => ({ i: 'plus', t: 'Old ' + n, d: 'x' })) }, { v: '1.6.4', major: false, items: [{ i: 'plus', t: 'Older', d: 'x' }] })`,
    );
    expect(app.get('releases()').map(w => w.v)).toEqual([
      '1.32.0',
      '1.31.0',
      '1.30.0',
      '1.29.0',
      '1.28.0',
      '1.27.0',
      '1.26.0',
      '1.25.0',
      '1.24.0',
      '1.23.1',
      '1.23.0',
      '1.21.0',
      '1.20.0',
      '1.19.0',
      '1.18.0',
      '1.17.0',
      '1.16.0',
      '1.15.0',
      '1.14.1',
      '1.14.0',
      '1.13.0',
      '1.9.2',
      '1.9.1',
      '1.9.0',
      '1.8.0',
      '1.7.0',
      '1.6.5',
      '1.6.4',
    ]);
    app.get(`state.settings.lastSeenVersion = '1.6.3'; state.timer = null; maybeWhatsNew()`);
    const titles = [...app.w.document.querySelectorAll('#sheet .wn-list b')].map(
      b => b.textContent,
    );
    expect(titles).toHaveLength(6);
    expect(titles[0]).toBe('Typed sets are not lost');
    expect(titles[5]).toBe('Body moved to Progress');
    expect(
      app.get(`compareVersions('1.10.0', '1.9.9') > 0 && compareVersions('1.7.0', '1.7.0') === 0`),
    ).toBe(true);
  });

  test('a major release offers the tour; it runs once, and targets not on screen are skipped without errors', async () => {
    const app = keep(await populated());
    app.get(`WHATS_NEW.push({ v: '1.6.9', major: true, at: '#train', items: [{ i: 'move', t: 'Moved', d: 'x' }], tour: [{ sel: '.not-on-screen', t: 'A', d: 'a' }, { sel: '#nope', t: 'B', d: 'b' }] });
      state.settings.lastSeenVersion = '1.6.3'; state.timer = null;`);
    expect(app.get('maybeWhatsNew()')).toBe(true);
    expect(sheetText(app)).toMatch(/Show me around \(30 seconds\)/);
    expect(sheetText(app)).toMatch(/Got it/);
    app.w.document.querySelector('#wnTour').click();
    await sleep(600);
    expect(app.errors).toEqual([]);
    expect(app.state.settings.toursSeen['1.6.9']).toBe(true);
    expect(app.get('maybeWhatsNew()')).toBe(false); // the sheet itself is done
    app.get(`state.settings.lastSeenVersion = '1.6.3'; maybeWhatsNew()`);
    expect(app.w.document.querySelector('#wnTour')).toBeNull(); // and the tour is never offered again
  });

  test("More → Program Info → What's new lists every version, with Replay tour for major ones", async () => {
    const app = keep(await populated());
    app.get(
      `WHATS_NEW.push({ v: '1.6.9', major: true, items: [{ i: 'move', t: 'Moved', d: 'x' }], tour: [{ sel: '.tabbar', t: 'A', d: 'a' }] })`,
    );
    app.w.location.hash = '#more/info';
    await sleep(5);
    app.get('render()');
    expect(app.w.document.querySelector('a.li[href="#info/new"]')).not.toBeNull();
    app.w.location.hash = '#info/new';
    await sleep(5);
    app.get('render()');
    const v = app.w.document.querySelector('#view').textContent;
    expect(v).toMatch(/Version 1\.9\.0/);
    expect(v).toMatch(/Version 1\.8\.0/);
    expect(v).toMatch(/Version 1\.7\.0/);
    expect(v).toMatch(/Version 1\.6\.9/);
    expect(app.w.document.querySelectorAll('[data-replay]').length).toBe(5); // the Fuel tours (1.15.0, 1.8.0) left with the Fuel tab in v1.30.0
    app.w.document.querySelector('[data-replay]').click();
    await sleep(600);
    expect(app.errors).toEqual([]);
  });
});

describe('faster launch', () => {
  test('the full opening animation plays on the first launch only', async () => {
    const app = keep(await boot());
    const w = app.w;
    w.matchMedia = q => ({
      matches: false,
      media: q,
      addEventListener() {},
      removeEventListener() {},
    });
    const addSplash = () => {
      const d = w.document.createElement('div');
      d.id = 'splash';
      d.innerHTML = '<div class="sp-center"><svg class="sp-mark"></svg></div>';
      w.document.body.appendChild(d);
    };
    addSplash();
    app.get('state.settings.splashSeen = true');
    app.get('splash()');
    expect(w.document.querySelector('#splash')).toBeNull(); // a later launch: gone at once
    addSplash();
    app.get('state.settings.splashSeen = false');
    app.get('splash()');
    expect(w.document.querySelector('#splash')).not.toBeNull(); // the first launch: it plays
    expect(app.state.settings.splashSeen).toBe(true);
  });

  test('upgraders have already seen it', async () => {
    const app = keep(await bootLegacy(legacyState()));
    expect(app.state.settings.splashSeen).toBe(true);
  });
});
