// 20. v1.14.1: nothing is saved until the saved data has been read. Before this, a launch where a file failed to load,
// or an app closed while it was still opening, wrote an empty log over the real one.
// The missing-file case runs in a real browser: e2e-offline/harden.cjs.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const counts = app =>
  app.get(
    '[state.fuel.length, state.body.length, Object.keys(state.logs).length, state.extra.length]',
  );

describe('a launch that goes wrong never touches the saved data', () => {
  for (const [name, bad] of [
    [
      'the app is closed before the saved data is read',
      { early: w => w.dispatchEvent(new w.Event('pagehide')) },
    ],
    [
      'an error is raised before the saved data is read',
      { early: w => w.dispatchEvent(new w.Event('error')) },
    ],
  ])
    test(name, async () => {
      const first = keep(await populated()),
        want = counts(first);
      expect(want.every(n => n > 0)).toBe(true);
      const broken = keep(await boot({ idb: first.idb, ls: first.lsDump(), ...bad }));
      broken.w.dispatchEvent(new broken.w.Event('pagehide'));
      await sleep(80);
      const next = keep(await boot({ idb: first.idb, ls: broken.lsDump() }));
      expect(counts(next)).toEqual(want);
    });

  test('a normal launch still saves', async () => {
    const app = keep(await boot());
    app.get(`state.body.push({ id: uid(), date: today(), bw: 180 })`);
    await app.flush();
    expect(counts(keep(await boot({ idb: app.idb, ls: app.lsDump() })))[1]).toBe(1);
  });
});
