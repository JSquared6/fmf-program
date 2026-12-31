// 1. Prototype pollution payloads in imported backups.
import { describe, test, expect, afterEach } from 'vitest';
import { populated } from './harness.js';
import { backup } from './helpers.js';

let app;
afterEach(() => {
  app && app.close();
  app = null;
  delete Object.prototype.polluted;
});

const payloads = {
  'top-level __proto__': base =>
    `{"app":"fmf-program","schemaVersion":2,"data":${JSON.stringify(base).slice(0, -1)},"__proto__":{"polluted":true}}}`,
  'wrapper __proto__': base =>
    `{"__proto__":{"polluted":true},"app":"fmf-program","schemaVersion":2,"data":${JSON.stringify(base)}}`,
  'settings.__proto__': base =>
    backup(base).replace('"settings":{', '"settings":{"__proto__":{"polluted":true},'),
  'constructor.prototype': base =>
    backup(base).replace('"done":{', '"constructor":{"prototype":{"polluted":true}},"done":{'),
  'nested __proto__ in an array item': base =>
    backup(base).replace('"routines":[{', '"routines":[{"__proto__":{"polluted":true},'),
  'nested __proto__ in a record (logs)': base =>
    backup(base).replace('"logs":{', '"logs":{"__proto__":{"polluted":true},'),
  'deep constructor.prototype in a set': base =>
    backup(base).replace('"sets":[{', '"sets":[{"constructor":{"prototype":{"polluted":true}},'),
};

describe('prototype pollution', () => {
  for (const [name, make] of Object.entries(payloads)) {
    test(`${name}: nothing is polluted and the key is stripped`, async () => {
      app = await populated();
      const base = app.snapshot();
      const text = make(base);
      expect(text).toMatch(/__proto__|constructor/); // the payload really is in the file
      const r = await app.importText(text);
      expect(r.toast).toBe('Backup restored');
      // global prototypes, in the app's realm and in Node's
      expect(app.get('({}).polluted')).toBeUndefined();
      expect(app.get('[].polluted')).toBeUndefined();
      expect({}.polluted).toBeUndefined();
      // every object in the restored state still has a normal prototype
      expect(
        app.get(`(() => { const bad = []; const walk = (o, p) => { if (!o || typeof o !== 'object') return;
        const proto = Object.getPrototypeOf(o); if (proto !== Object.prototype && proto !== Array.prototype) bad.push(p);
        for (const k of Object.keys(o)) walk(o[k], p + '.' + k); }; walk(state, 'S'); return bad; })()`),
      ).toEqual([]);
      // the dangerous keys are gone from what was saved
      const saved = await app.stored();
      expect(saved.ls).not.toMatch(/__proto__|polluted|"constructor"|"prototype"/);
      expect(saved.idb).not.toMatch(/__proto__|polluted|"constructor"|"prototype"/);
    });
  }

  test('hydrate() on its own drops __proto__/constructor/prototype at every depth', async () => {
    app = await populated();
    const out = app.get(
      `hydrate(JSON.parse('{"done":{},"tests":[],"settings":{"__proto__":{"polluted":1}},"routines":[{"id":"a","name":"x","items":[{"name":"y","__proto__":{"polluted":1}}]}]}'))`,
    );
    expect(Object.getPrototypeOf(out.settings)).toBe(app.get('Object.prototype'));
    expect(JSON.stringify(out)).not.toMatch(/polluted|__proto__/);
  });
});
