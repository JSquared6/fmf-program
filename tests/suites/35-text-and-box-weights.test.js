// 35. The weight written in a workout ("80% of 1RM → 87.5 kg") and the grey one in the boxes under it are the same number.
import { afterEach, describe, expect, it } from 'vitest';
import { boot } from './harness.js';

let app;
afterEach(() => app.dom.window.close());

/** Every load rule in the program, as the text shows it and as the boxes suggest it, where they differ. */
const differences = units =>
  app.get(`(() => {
    state.settings.units = '${units}';
    const found = [];
    let compared = 0;
    for (const id in SESS) for (const block of SESS[id].day.blocks) {
      const exercises = block.type === 'exercise' ? [{ name: blockExName(block), load: block.load }] : block.exercises || [];
      for (const { name, load } of exercises) {
        const ctx = { ...sessCtx(SESS[id]), lift: liftOf(name) };
        const loads = loadsFor(load, ctx);
        if (!loads) continue;
        compared++;
        const box = loads.map(pounds => trimN(roundLoad(pounds)) ).join(' / ');
        const text = annotate(load, ctx).replace(/<[^>]*>/g, '');
        if (!text.includes(box + ' ' + weightUnit())) found.push([id, name, text, box].join(' | '));
      }
    }
    return { compared, found };
  })()`);

describe.each(['lb', 'kg'])('weights in %s', units => {
  it.each([226, 247, 333, 401])('agree in every session with maxes around %i lb', async max => {
    app = await boot();
    app.get(`(() => {
      const lifts = { squat: ${max}, bench: ${max} - 60, dead: ${max} + 45, hex: ${max} + 62, ohp: ${max} - 110 };
      state.tests = Object.entries(lifts).map(([type, value]) => ({ id: type, type, value, date: '2026-01-05', note: '' }));
      state.goals = Object.fromEntries(Object.entries(lifts).map(([lift, value]) => [lift, value + 17]));
      state.body = [{ id: 'b', date: '2026-01-05', bw: 183.4, waist: null }];
    })()`);
    const { compared, found } = differences(units);
    expect(found).toEqual([]);
    expect(compared).toBeGreaterThan(100);
  });
});

it('a 102.5 kg squat shows 87.5 kg for 85%, in the text and in the box', async () => {
  app = await boot();
  app.get(
    `state.settings.units = 'kg'; state.tests = [{ id: 's', type: 'squat', value: 102.5 / 0.45359237, date: '2026-01-05' }]`,
  );
  const ctx = `{ ...sessCtx(SESS['c1-0-0']), lift: 'squat' }`;
  expect(app.get(`annotate('85% of 1RM', ${ctx})`)).toContain('→ 87.5 kg');
  expect(app.get(`loadsFor('85% of 1RM', ${ctx}).map(roundLoad)`)).toEqual([87.5]);
});
