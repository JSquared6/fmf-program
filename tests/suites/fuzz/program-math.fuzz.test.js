// The weights and paces the app works out from a lifter's results, for thousands of random results.
import { beforeAll, describe, expect, test } from 'vitest';
import { fc, fuzzApp, scale } from './lib/app.js';

const options = { numRuns: scale(5_000) };
const NO_DATA = { tests: [], goals: { squat: '', hex: '', bench: '' }, body: [], combine: [] };
const LATER = '2099-01-01';
let app;

beforeAll(async () => {
  app = (await fuzzApp()).get(`({
    annotate, oneRM, paces, ruckPace,
    setData: data => Object.assign(state, data),
  })`);
});

const result = (type, value) => ({ id: type, ts: 9e15, type, date: LATER, value });
const suggest = (text, week, lift) => app.annotate(text, { missing: new Set(), wi: week, lift });
const pounds = html => +html.match(/→ ([\d.]+)/)[1];

describe('weights', () => {
  test('a percentage of a 1RM is rounded to the nearest 5 lb', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 95, max: 700 }),
        fc.integer({ min: 30, max: 100 }),
        (best, percent) => {
          app.setData({ ...NO_DATA, tests: [result('squat', best)] });
          const weight = pounds(suggest(`${percent}% of 1RM`, 0, 'squat'));
          const exact = (app.oneRM('squat') * percent) / 100;
          return weight % 5 === 0 && Math.abs(weight - exact) <= 2.5;
        },
      ),
      options,
    );
  });

  test('the ladder never goes down from one week to the next', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 150, max: 600 }),
        fc.integer({ min: 0, max: 4 }),
        (goal, week) => {
          app.setData({ ...NO_DATA, goals: { squat: String(goal), hex: '', bench: '' } });
          const inWeek = index => pounds(suggest('90% of Ladder Max', index, 'squat'));
          return inWeek(week + 1) >= inWeek(week);
        },
      ),
      options,
    );
  });

  test('without results a rule shows no weight or pace', () => {
    app.setData(NO_DATA);
    for (const rule of [
      '75% of 1RM',
      '65 / 75 / 82% of Ladder Max',
      '86% of G',
      '40% of your Combine pull-up max (round up)',
      '800m pace',
      'Combine pace',
      'ruck interval pace',
    ])
      for (const lift of ['squat', 'bench', 'hex', null]) {
        const html = suggest(rule, 0, lift);
        expect(html, rule).not.toContain('calc');
        expect(html, rule).not.toContain('→');
      }
  });
});

describe('paces', () => {
  test('the shorter the distance, the faster the pace', () => {
    fc.assert(
      fc.property(fc.integer({ min: 600, max: 1800 }), seconds => {
        app.setData({ ...NO_DATA, tests: [result('two', seconds)] });
        const { m800, mile, cur, thrLo, thrHi } = app.paces();
        return m800 < mile && mile < cur && cur < thrLo && thrLo < thrHi;
      }),
      options,
    );
  });

  test('ruck intervals are never faster than 11:00 a mile', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1800, max: 6000 }), seconds => {
        app.setData({ ...NO_DATA, tests: [result('ruck', seconds)] });
        return app.ruckPace() >= 11 * 60;
      }),
      options,
    );
  });
});
