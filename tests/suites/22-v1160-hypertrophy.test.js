// 22. v1.16.0: the deadlift in Strength, the Deadlift 1RM, and old workouts kept as logged. The Hypertrophy weeks themselves are in suite 31 (v1.27.0).
import { describe, it, expect, beforeAll } from 'vitest';
import { boot } from './harness.js';

let app;
const day = (c, w, n) => app.get(`SESS['c${c}-${w}-${n}'].day`);
const names = d => d.blocks.flatMap(b => (b.exercises ? b.exercises.map(e => e.name) : [b.title]));
const FRI = 4,
  MON = 0,
  TUE = 1,
  THU = 3;
beforeAll(async () => {
  app = await boot();
});

describe('the seven Hypertrophy weeks', () => {
  it('has the weighted face pull on no lifting day', () => {
    for (let w = 0; w < 7; w++)
      for (const n of [MON, TUE, THU, FRI]) expect(names(day(1, w, n))).not.toContain('Face Pull');
  });
  it('letters the blocks in order, and every exercise in a superset has a how-to page', () => {
    for (const c of [1, 3])
      for (let w = 0; w < 7; w++)
        for (const n of [MON, TUE, THU, FRI]) {
          const d = day(c, w, n);
          expect(d.blocks.map(b => b.id).join('')).toBe('ABCDEFGHIJ'.slice(0, d.blocks.length));
          if (c === 1)
            for (const b of d.blocks)
              for (const e of b.exercises || [])
                expect(app.get('exIndex')(e.name), e.name).not.toBeNull();
        }
  });
  it('every session draws, with no broken text', () => {
    for (const id of app.get('Object.keys(SESS)')) {
      const h = app.get('viewSession')(id);
      expect(h.includes('undefined') || h.includes('NaN') || h.includes('[object'), id).toBe(false);
    }
  });
});

describe('the deadlift', () => {
  it('is the Friday lift of the Strength cycle, its Week 7 test and its goal', () => {
    for (let w = 0; w < 6; w++)
      expect(day(3, w, FRI).blocks[3].title).toBe('Deadlift (Strength Ladder)');
    expect(day(3, 6, FRI).session).toBe('Deadlift 1RM');
    for (let w = 0; w < 7; w++)
      expect(JSON.stringify(app.get(`TY.cycles[2].weeks[${w}].notes`))).not.toMatch(/hex bar/i);
  });
  it('is tested in the Entry Week and Transition Week 2, and the hex bar in Transition Week 1', () => {
    expect(
      app
        .get("SESS['entry-0-4'].day")
        .blocks.map(b => b.title)
        .join(),
    ).toMatch(/Back Squat and Deadlift Sets of 3/);
    expect(day(1, 7, FRI).blocks[1].title).toMatch(/Hex Bar Deadlift$/);
    expect(day(2, 4, FRI).blocks[1].title).toBe(
      'Strength Check: Back Squat, Bench Press, Deadlift',
    );
  });
  it('stays the hex bar in the other cycles', () => {
    for (const c of [2, 5, 6, 7])
      expect(JSON.stringify(day(c, 0, FRI))).toMatch(/Hex Bar Deadlift/);
  });
  it('turns the Deadlift 1RM into weights, apart from the hex bar 1RM', async () => {
    const a = await boot();
    a.w.eval(
      "state.tests.push({id:'a',ts:1,type:'dead',date:today(),value:400},{id:'b',ts:2,type:'hex',date:today(),value:500},{id:'c',ts:3,type:'pullups',date:today(),value:14}); state.goals.dead='420'",
    );
    const el = id => {
      const x = a.w.document.createElement('div');
      x.innerHTML = a.get('viewSession')(id);
      return x.textContent;
    };
    expect(el('c1-0-4')).toMatch(/200 \/ 280 \/ 320 \/ 340 lb/);
    expect(el('c1-3-4')).toMatch(/→ 6 reps/);
    expect(el('c2-0-4')).toMatch(/→ 400 lb/); // 80% of the hex bar 1RM
    expect(el('c3-0-4')).toMatch(/Ladder Max 345 lb/); // 82% of 420, to the nearest 5
  });
  it('shows in Strength vs bodyweight without a target, and is not counted as at Proven', async () => {
    const a = await boot();
    a.w.eval(
      "state.body.push({id:'w',date:today(),bw:200}); state.tests.push({id:'a',ts:1,type:'dead',date:today(),value:400})",
    );
    expect(a.get('strengthChart()')).toMatch(/2\.00×/);
    expect(a.get('strengthChart()')).not.toMatch(/null|target/);
    a.w.eval("state.tests.push({id:'q',ts:2,type:'squat',date:today(),value:400})");
    expect(a.get("tileOf('strength', {}, null).v")).toBe('1/1');
  });
  it('keeps the goal through a backup, and an older backup gets a blank one', () => {
    const h = app.get('hydrate');
    expect(
      h({ ...app.snapshot(), goals: { squat: '300', hex: '400', bench: '200' } }).goals,
    ).toMatchObject({ dead: '', hex: '400' });
    expect(h({ ...app.snapshot(), goals: { dead: '410' } }).goals.dead).toBe('410');
  });
});

describe('workouts logged before the change', () => {
  const sets = [{ w: '300', r: '5', ok: true }];
  it('keep the workout that was done, and new ones get the new one', async () => {
    const a = await boot();
    a.w.eval(
      `state.logs['c1-0-4'] = { _date: today(), _names: { D: 'Hex Bar Deadlift' }, D: ${JSON.stringify(sets)} }`,
    );
    a.w.eval(
      `state.logs['c1-0-3'] = { _date: today(), _names: { 'C:1': 'Face Pull' }, 'C:1': ${JSON.stringify(sets)} }`,
    );
    a.w.eval(
      `state.logs['c1-1-4'] = { _date: today(), _names: { C: 'Acceleration Sprint (Ground Start)' }, C: [{ ok: true }] }`,
    );
    a.w.eval(
      `state.logs['c1-2-4'] = { _date: today(), _names: { 'D:0': 'Deadlift' }, 'D:0': ${JSON.stringify(sets)} }`,
    );
    const n = id => names(a.get(`SESS['${id}'].day`));
    expect(n('c1-0-4')).toContain('Hex Bar Deadlift');
    expect(a.get("viewSession('c1-0-4')")).toMatch(/before the program changed/);
    expect(a.get("viewSession('c1-0-3')")).toMatch(/Face Pull/);
    expect(n('c1-1-4')).toContain('Deadlift'); // only an unchanged block was logged
    expect(n('c1-2-4')).toContain('Deadlift');
    expect(a.get("viewSession('c1-2-4')")).not.toMatch(/before the program changed/);
    a.w.eval('state.logs = {}');
    expect(n('c1-0-4')).toContain('Deadlift');
  });
});
