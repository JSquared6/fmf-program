// 10 MB strings: in a routine name, in a note, as a whole garbage file, and as a 10 MB JSON number.
import { test, expect } from 'vitest';
import { fuzzApp, makeBase, schemaViolations, badValues, brokenText } from './lib/app.js';

test('10 MB values import safely, get capped, and every screen still renders', async () => {
  const app = await fuzzApp();
  const base = makeBase(app, 'lb');
  const big = '💪<b>'.repeat((10 * 1024 * 1024) / 8);
  const cases = {
    'routine name': b => {
      b.data.routines[0].name = big;
    },
    'session note': b => {
      b.data.notes['entry-0-0'] = big;
    },
    'set reps': b => {
      b.data.logs['sample-0'].B[0].r = '9'.repeat(10 * 1024 * 1024);
    },
    'test note + food label': b => {
      b.data.tests[0].note = big;
      b.data.fuel.find(f => f.x).x[0].name = big;
    },
  };
  for (const [name, mut] of Object.entries(cases)) {
    app.reset();
    app.get('loadSample(); flush();');
    const b = JSON.parse(JSON.stringify(base));
    mut(b);
    const t0 = Date.now();
    const r = await app.importText(JSON.stringify(b));
    expect(r.toast, name).toBe('Backup restored');
    expect([...badValues(app, app.state), ...schemaViolations(app, app.state)], name).toEqual([]);
    expect(JSON.stringify(app.state).length, name).toBeLessThan(2_000_000);
    for (const h of [
      '#train',
      '#tests',
      '#progress',
      '#body',
      '#my',
      '#settings',
      '#s/entry-0-0',
    ]) {
      app.nav(h);
      expect(brokenText(app), `${name} ${h}`).toBeNull();
    }
    expect(Date.now() - t0, name).toBeLessThan(20_000);
  }
  // a 10 MB file that is not JSON at all, and a 10 MB number
  for (const text of [
    'x'.repeat(10 * 1024 * 1024),
    '{"done":{},"tests":[],"goals":{"squat":' + '9'.repeat(10 * 1024 * 1024) + '}}',
  ]) {
    app.reset();
    app.get('loadSample(); flush();');
    const before = app.lsState();
    const r = await app.importText(text);
    if (r.toast === 'Backup restored')
      expect([...badValues(app, app.state), ...schemaViolations(app, app.state)]).toEqual([]);
    else expect(app.lsState()).toBe(before);
  }
  app.close();
}, 300_000);
