// Backup fuzzing shared by several worker files (each file gets its own app and its own share of the runs).
import { expect } from 'vitest';
import {
  fc,
  fuzzApp,
  mutate,
  mutationArb,
  makeBase,
  schemaViolations,
  badValues,
  brokenText,
  scale,
} from './app.js';

// First place two JSON values differ, as a short path (a full diff of a large state would exhaust memory).
function firstDiff(x, y, p) {
  if (JSON.stringify(x) === JSON.stringify(y)) return null;
  if (x && y && typeof x === 'object' && typeof y === 'object') {
    const kx = Object.keys(x),
      ky = Object.keys(y);
    if (kx.join() !== ky.join() && kx.length === ky.length && kx.every(k => k in y))
      return `${p}: key order ${kx.join(',').slice(0, 80)} → ${ky.join(',').slice(0, 80)}`;
    for (const k of new Set([...kx, ...ky])) {
      const d = firstDiff(x[k], y[k], `${p}.${k}`);
      if (d) return d;
    }
  }
  return `${p}: ${JSON.stringify(x)?.slice(0, 80)} → ${JSON.stringify(y)?.slice(0, 80)}`;
}

/** hydrate() on mutated real backups: never throws, output always satisfies the schema, is stable, and pollutes nothing. */
export async function hydrateProperty(runs, seedTag) {
  const app = await fuzzApp();
  const bases = [makeBase(app, 'lb'), makeBase(app, 'kg')];
  app.reset();
  const hydrate = app.get('hydrate');
  fc.assert(
    fc.property(
      fc.constantFrom(0, 1),
      fc.array(mutationArb, { minLength: 1, maxLength: 14 }),
      fc.boolean(),
      (bi, muts, unwrap) => {
        const text = mutate(bases[bi], muts);
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch (e) {
          return true;
        }
        const d = unwrap ? parsed && parsed.data : parsed;
        const out = hydrate(d && (d.data || d));
        const problems = [...badValues(app, out), ...schemaViolations(app, out)];
        if (problems.length)
          throw new Error(
            `[${seedTag}] hydrate output breaks the schema: ${problems.slice(0, 6).join('; ')}`,
          );
        if (app.get('({}).polluted') !== undefined || {}.polluted !== undefined)
          throw new Error('Object.prototype polluted');
        // stable: what is saved and loaded again is identical
        const again = hydrate(JSON.parse(JSON.stringify(out)));
        if (JSON.stringify(again) !== JSON.stringify(out))
          throw new Error(
            `[${seedTag}] hydrate is not stable: ${firstDiff(JSON.parse(JSON.stringify(out)), JSON.parse(JSON.stringify(again)), 'S')}`,
          );
        return true;
      },
    ),
    { numRuns: runs },
  );
  app.close();
}

/** Arbitrary JSON (not shaped like a backup at all): hydrate never throws and always returns a valid state. */
export async function hydrateAnything(runs) {
  const app = await fuzzApp();
  const hydrate = app.get('hydrate');
  const keys = fc.constantFrom(
    'done',
    'tests',
    'logs',
    'food',
    'fuel',
    'cardio',
    'body',
    'routines',
    'runs',
    'extra',
    'combine',
    'settings',
    'goals',
    'timer',
    'bt',
    'clock',
    'cbDraft',
    'notes',
    'schemaVersion',
    'v',
    '__proto__',
    'constructor',
  );
  const anyState = fc.oneof(
    fc.jsonValue({ maxDepth: 4 }),
    fc.dictionary(keys, fc.jsonValue({ maxDepth: 4 }), { maxKeys: 12, noNullPrototype: true }),
  );
  fc.assert(
    fc.property(anyState, d => {
      const out = hydrate(JSON.parse(JSON.stringify(d ?? null)));
      const problems = [...badValues(app, out), ...schemaViolations(app, out)];
      if (problems.length)
        throw new Error(`hydrate(arbitrary) breaks the schema: ${problems.slice(0, 6).join('; ')}`);
      return true;
    }),
    { numRuns: runs },
  );
  app.close();
}

/** Mutated backup → hydrate → render every screen (and the open sheets / timers). No crash, no NaN/undefined on screen. */
export async function renderProperty(runs) {
  const app = await fuzzApp();
  const bases = [makeBase(app, 'lb'), makeBase(app, 'kg')];
  const w = app.w;
  fc.assert(
    fc.property(
      fc.constantFrom(0, 1),
      fc.array(mutationArb, { minLength: 1, maxLength: 10 }),
      (bi, muts) => {
        app.reset();
        const text = mutate(bases[bi], muts);
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch (e) {
          return true;
        }
        const d = parsed && (parsed.data || parsed);
        w.S_tmp = d;
        w.eval('state = hydrate(window.S_tmp); delete window.S_tmp;');
        const ids = app.get(
          `({ r: state.routines.map(r => r.id), s: Object.keys(state.logs).filter(k => SESS[k]).slice(0, 2), names: prTable().map(p => p.name).slice(0, 3) })`,
        );
        const routes = [
          '#train',
          '#tests',
          '#progress',
          '#body',
          '#combine',
          '#my',
          '#settings',
          '#more',
          ...ids.r.slice(0, 2).map(r => '#my/run/' + encodeURIComponent(r)),
          ...ids.s.map(s => '#s/' + s),
        ];
        for (const r of routes) {
          try {
            app.nav(r);
          } catch (e) {
            throw new Error(
              `render ${r} threw: ${e.message}\n${e.stack.split('\n').slice(1, 3).join(' | ')}`,
            );
          }
          const bad = brokenText(app);
          if (bad) throw new Error(`${r} shows ${bad}`);
        }
        for (const n of ids.names) {
          try {
            w.eval('showProgress')(n);
          } catch (e) {
            throw new Error(`showProgress(${JSON.stringify(n)}) threw: ${e.message}`);
          }
          const bad = brokenText(app);
          if (bad) throw new Error(`progress sheet shows ${bad}`);
          w.eval('closeSheet()');
        }
        try {
          w.eval(
            'Rest.draw(); if (state.bt) { Clock.open(); Clock.draw(); } clockDraw && clockDraw();',
          );
        } catch (e) {
          throw new Error(`timers threw: ${e.message}`);
        }
        const bad = brokenText(app);
        if (bad) throw new Error(`timers show ${bad}`);
        w.eval('closeSheet()');
        return true;
      },
    ),
    { numRuns: runs },
  );
  app.close();
}

/** The real import path (file picker → FileReader → checks → save). Bad files change nothing; good ones always land valid. */
export async function importProperty(runs) {
  const app = await fuzzApp();
  const bases = [makeBase(app, 'lb'), makeBase(app, 'kg')];
  const garbage = fc.oneof(
    fc
      .tuple(fc.constantFrom(0, 1), fc.array(mutationArb, { maxLength: 8 }))
      .map(([b, m]) => mutate(bases[b], m)),
    fc
      .tuple(
        fc.constantFrom(0, 1),
        fc.array(mutationArb, { maxLength: 4 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
      )
      .map(([b, m, cut]) => {
        const t = mutate(bases[b], m);
        return t.slice(0, Math.floor(t.length * cut));
      }),
    fc.json(),
    fc.string({ unit: 'binary', maxLength: 300 }),
    fc.constantFrom('', 'null', '[]', '123', '"x"', '{', '{"done":', '﻿{}'),
  );
  await fc.assert(
    fc.asyncProperty(garbage, async text => {
      app.reset();
      app.get('loadSample(); state.settings.tipShown = true; flush();'); // the first-open tip is on its own timer; not part of import
      const noStamp = t => t && t.replace(/"_saved":\d+,?/, ''); // the save timestamp may tick; the data may not
      const before = app.lsState();
      app.errors.length = 0;
      const r = await app.importText(text);
      if (app.errors.length) throw new Error(`uncaught error during import: ${app.errors[0]}`);
      const after = app.lsState();
      if (r.toast === 'Backup restored') {
        const state = app.state;
        const problems = [...badValues(app, state), ...schemaViolations(app, state)];
        if (problems.length)
          throw new Error(`imported state breaks the schema: ${problems.slice(0, 5).join('; ')}`);
        if (JSON.parse(after)._saved == null) throw new Error('imported data not saved');
      } else if (noStamp(after) !== noStamp(before)) {
        const x = JSON.parse(before),
          y = JSON.parse(after || 'null') || {};
        const keys = Object.keys({ ...x, ...y }).filter(
          k => k !== '_saved' && JSON.stringify(x[k]) !== JSON.stringify(y[k]),
        );
        throw new Error(
          `refused import (${r.toast}) still changed saved data: ${keys.map(k => `${k}: ${JSON.stringify(x[k]).slice(-150)} → ${JSON.stringify(y[k]).slice(-150)}`).join(' | ')}`,
        );
      }
      return true;
    }),
    { numRuns: runs },
  );
  app.close();
}

export { scale };
