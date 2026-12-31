// 18. v1.13.0: sixteen mobility flows, which one each day gets, and the rear delt fly in place of the weighted face pull.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const go = async (app, hash) => {
  app.w.location.hash = hash;
  await sleep(20);
  app.get('render()');
  await sleep(5);
};
const $ = (app, s) => app.w.document.querySelector(s);
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
const click = (app, el) => el.dispatchEvent(new app.w.MouseEvent('click', { bubbles: true }));
// [{ id, wk, di, flows: ['Hip 1', …] }] for the main program, from the block titles and the test-day run prep.
const daily = app =>
  JSON.parse(
    app.get(
      `JSON.stringify(MAIN.map(id => ({ id, wk: SESS[id].track + '-' + SESS[id].wi, di: SESS[id].di, flows: SESS[id].day.blocks.flatMap(b => [b.title, ...(b.lines || []).filter(l => /^Run Flow/.test(l))]).map(t => /(Hip|Upper|Run) Flow (\\d)/.exec(t)).filter(Boolean).map(m => m[1] + ' ' + m[2]) })))`,
    ),
  );

describe('the flows', () => {
  test('5 upper, 5 hip, 3 run, 3 deep; five movements and three starred in each daily flow; no movement in two flows', async () => {
    const app = keep(await boot());
    const F = JSON.parse(app.get('JSON.stringify(FLOWS)'));
    const count = k => F.filter(f => f.kind === k).length;
    expect(['Upper', 'Hip', 'Run', 'Deep'].map(count)).toEqual([5, 5, 3, 3]);
    F.filter(f => f.kind !== 'Deep' && f.moves).forEach(f => {
      expect(f.moves.length, f.sub).toBe(5);
      expect(f.moves.filter(m => m.isQuick).length, f.sub).toBe(3);
    });
    const names = F.flatMap(f => (f.moves || []).map(m => m.name));
    expect(new Set(names).size).toBe(names.length);
    F.flatMap(f => f.moves || []).forEach(m => {
      expect(m.dose, m.name).toBeTruthy();
      expect(m.how.length, m.name).toBeGreaterThan(20);
      expect(m.how, m.name).not.toMatch(/Dose|How to Do It/);
    });
  });

  test('every movement has its own how-to page with the same dose, and the old combined T-Spine page is gone', async () => {
    const app = keep(await boot());
    const bad = JSON.parse(
      app.get(
        `JSON.stringify(FLOWS.flatMap(f => f.moves || []).filter(m => { const e = TY.exercises[exIndex(m.name)]; return !e || e.title !== m.name || !e.md.includes(m.dose) || !e.md.includes(m.how); }).map(m => m.name))`,
      ),
    );
    expect(bad).toEqual([]);
    expect(app.get('JSON.stringify(TY)')).not.toMatch(
      /Alternates Weekly|alternates with Thread|This week's T-Spine/,
    );
  });

  test('exercise numbers from the book still point at the same exercises', async () => {
    const app = keep(await boot());
    const moved = JSON.parse(
      app.get(
        `JSON.stringify(['Back Squat', 'Face Pull', 'Banded Face Pull', 'Cobra', 'Deep Squat Hold'].filter(n => TY.exercises[TY.exmap[n]].title !== n))`,
      ),
    );
    expect(moved).toEqual([]);
    expect(app.get(`TY.exercises[exIndex('Windshield Wiper')].md`)).toMatch(/Hang from a bar/); // the hanging core lift keeps its page
  });

  test('the Mobility Flows screen lists all sixteen, and each opens', async () => {
    const app = keep(await boot());
    await go(app, '#flows');
    const rows = $$(app, '#view [data-flow]').filter(b =>
      /^(Hip|Upper|Run|Deep) Flow \d/.test(b.textContent),
    );
    expect(rows.length).toBe(16);
    for (const r of rows) {
      click(app, r);
      await sleep(2);
      expect($(app, '#sheetBody h2').textContent).toBe(
        r.querySelector('b').textContent + ': ' + r.querySelector('span').textContent,
      );
      expect($(app, '#sheetBody').textContent).toMatch(/Dose:/);
    }
    expect(app.errors).toEqual([]);
  });
});

describe('the rotation', () => {
  test('weeks 1 to 5 follow the approved table', async () => {
    const app = keep(await boot());
    const d = daily(app),
      wk = n => d.filter(x => x.wk === 'c1-' + n).flatMap(x => x.flows);
    expect([0, 1, 2, 3, 4].map(wk)).toEqual([
      ['Hip 1', 'Upper 1', 'Run 1', 'Upper 2', 'Hip 2'],
      ['Hip 3', 'Upper 3', 'Run 2', 'Upper 4', 'Hip 4'],
      ['Hip 5', 'Upper 5', 'Run 3', 'Upper 1', 'Hip 1'],
      ['Hip 2', 'Upper 2', 'Run 1', 'Upper 3', 'Hip 3'],
      ['Hip 4', 'Upper 4', 'Run 2', 'Upper 5', 'Hip 5'],
    ]);
    expect(
      [0, 1, 2, 3].map(
        n => /Deep Flow (\d)/.exec(app.get(`SESS['c1-${n}-0'].week.weekend.join(' ')`))[1],
      ),
    ).toEqual(['1', '2', '3', '1']);
  });

  test('all year: no flow twice in a week, never the same flow two times running, and Upper 1 and 3 never share a week', async () => {
    const app = keep(await boot());
    const d = daily(app).filter(x => !x.id.startsWith('entry')),
      weeks = {},
      last = {};
    d.forEach(x => {
      (weeks[x.wk] = weeks[x.wk] || []).push(...x.flows);
      x.flows.forEach(f => {
        const k = f.split(' ')[0];
        expect(last[k], x.id).not.toBe(f);
        last[k] = f;
      });
    });
    expect(Object.keys(weeks).length).toBeGreaterThan(45);
    for (const [w, f] of Object.entries(weeks)) {
      expect(new Set(f).size, w).toBe(f.length);
      expect(f.includes('Upper 1') && f.includes('Upper 3'), w).toBe(false);
    }
  });

  test('every flow in the program, the On-Ramp and the week notes is numbered', async () => {
    const app = keep(await boot());
    const loose = JSON.parse(
      app.get(
        `JSON.stringify([TY.entry, ...TY.onramp.weeks, ...TY.cycles.flatMap(c => c.weeks)].flatMap(w => [...(w.weekend || []), ...w.days.flatMap(d => d.blocks.flatMap(b => [b.title, ...(b.lines || [])]))]).filter(s => /(Hip|Upper|Run) Flow(?! \\d)|Mobility Routine\\. /.test(s)))`,
      ),
    );
    expect(loose).toEqual([]);
  });

  test('Entry Week lists what it teaches; the Sun Salutation is counted in passes', async () => {
    const app = keep(await boot());
    await go(app, '#s/entry-0-1');
    const lines = $$(app, 'ul.lines li').map(e => e.textContent);
    expect(lines).toContain('Shoulder Blade Circles: 5 reps each way');
    expect(lines).toContain('Hip Airplane: 5 reps each side');
    expect(app.get(`SESS['c1-2-2'].day.blocks[0].lines[0]`)).toBe(
      'Sun Salutation: one linked flow, two passes',
    );
  });
});

describe('the rear delt fly', () => {
  test('no workout has the weighted face pull; the fly logs weight and reps and opens its page', async () => {
    const app = keep(await boot());
    const n = q =>
      app.get(
        `MAIN.concat(trackOf('onramp').ids).flatMap(id => SESS[id].day.blocks.flatMap(b => b.exercises || [])).filter(x => x.name === '${q}').length`,
      );
    expect(n('Face Pull')).toBe(0);
    expect(n('Chest-Supported Rear Delt Fly')).toBeGreaterThan(0);
    expect(app.get(`SESS['c3-6-1'].day.blocks[2].exercises[1].name`)).toBe(
      'Chest-Supported Rear Delt Fly',
    );
    await go(app, '#s/c3-6-1');
    const a = $$(app, '[data-ex]').find(e => e.textContent === 'Chest-Supported Rear Delt Fly');
    expect(a.closest('.ex').querySelectorAll('input[data-f=w]').length).toBe(2);
    expect(a.closest('.ex').querySelectorAll('input[data-f=r]').length).toBe(2);
    click(app, a);
    await sleep(5);
    expect($(app, '#sheetBody h2').textContent).toBe('Chest-Supported Rear Delt Fly');
    expect(app.get('TY.subs')).not.toMatch(/Face pull/);
  });

  test('a session where face pulls were logged keeps them as face pulls; the picker offers only the fly', async () => {
    const app = keep(await boot());
    app.get(
      `state.logs['c3-6-1'] = { _date: '2026-12-20', _names: { 'C:1': 'Face Pull' }, 'C:1': [{ w: 40, r: 15, ok: true }] }`,
    );
    await go(app, '#s/c3-6-1');
    const names = $$(app, '.blk')[2].querySelectorAll('.ex-name');
    expect(names[1].textContent).toBe('Face Pull');
    expect($(app, '.logwrap[data-for="C:1"] [data-name]').dataset.name).toBe('Face Pull');
    const labels = JSON.parse(
      app.get('JSON.stringify(pickCatalog().flatMap(c => c.items.map(i => i.label)))'),
    );
    expect(labels).toContain('Chest-Supported Rear Delt Fly');
    expect(labels).not.toContain('Face Pull');
  });

  test('a workout saved with old names still opens its how-to pages', async () => {
    const app = keep(await boot());
    for (const n of [
      'Face Pull',
      'Hip Flow',
      'Quick Upper Flow',
      'Weekend Mobility Routine',
      'T-Spine Rotation',
      'Frog Stretch',
      'Pigeon Stretch',
      'Thread the Needle',
    ])
      expect(app.get(`isKnownEx('${n}')`), n).toBe(true);
    app.get(`showExercise(exIndex('Quick Upper Flow'))`);
    expect($$(app, '#sheetBody [data-qflow]').length).toBe(5);
  });
});
