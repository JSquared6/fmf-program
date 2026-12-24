// 21. v1.16.0: the reworked Hypertrophy cycle, the deadlift in Strength, the Deadlift 1RM, and old workouts kept as logged.
import { describe, it, expect, beforeAll } from 'vitest';
import { boot } from './harness.js';

let app;
const day = (c, w, n) => app.get(`SESS['c${c}-${w}-${n}'].day`);
const names = d => d.blocks.flatMap(b => b.exercises ? b.exercises.map(e => e.name) : [b.title]);
const FRI = 4, MON = 0, TUE = 1, THU = 3;
beforeAll(async () => { app = await boot(); });

describe('the seven Hypertrophy weeks', () => {
  it('gives every main lift a partner, every week', () => {
    for (let w = 0; w < 7; w++) for (const [n, re] of [[MON, /^Back Squat$/], [TUE, /^Bench Press$/], [FRI, /^(Deadlift|Hex Bar Deadlift)$/]]) {
      const blocks = day(1, w, n).blocks.filter(b => names({ blocks: [b] }).some(x => re.test(x)));
      expect(blocks.length, `week ${w + 1} day ${n}`).toBeGreaterThan(0);
      for (const b of blocks) { expect(b.type).toBe('superset'); expect(b.exercises.length).toBe(2); }
    }
  });
  it('deadlifts every Friday, with the hex bar in Week 4, and pull-ups as a share of the Combine max', () => {
    for (let w = 0; w < 7; w++) {
      const [lift, pull] = day(1, w, FRI).blocks[3].exercises;
      expect(lift.name).toBe(w === 3 ? 'Hex Bar Deadlift' : 'Deadlift');
      expect(pull).toMatchObject({ name: 'Pull-Up', reps: '25% of your Combine pull-up max (round up)' });
    }
    expect([4, 5, 6].map(w => { const b = day(1, w, FRI).blocks[3]; return `${b.rounds}×${b.exercises[0].reps} ${b.exercises[0].load}`; }))
      .toEqual(['6×8 70% of 1RM', '8×6 75% of 1RM', '6×5 80% of 1RM']);
  });
  it('keeps the sprint, the circuit and the abs around the Friday lifts', () => {
    for (let w = 0; w < 7; w++) { const b = day(1, w, FRI).blocks; expect(b.length).toBe(7); expect(b[2].title).toMatch(/Prone Start/); expect(b[5].type).toBe('circuit'); expect(names({ blocks: [b[6]] })).toEqual(['Kneeling Rope Cable Crunch', 'Incline Garhammer Raise']); }
  });
  it('has no weighted face pull, and changes the shoulder press every week', () => {
    const press = [];
    for (let w = 0; w < 7; w++) {
      for (const n of [MON, TUE, THU, FRI]) expect(names(day(1, w, n))).not.toContain('Face Pull');
      expect(names(day(1, w, TUE))).toContain('Chest-Supported Rear Delt Fly');
      press.push(day(1, w, TUE).blocks.find(b => b.title === 'Shoulders & Chest').exercises[0].name);
    }
    for (let i = 1; i < 7; i++) expect(press[i]).not.toBe(press[i - 1]);
  });
  it('runs the Long Arm Superset in Weeks 2, 4 and 6, with a 30 on / 30 off timer', () => {
    const mins = [];
    for (let w = 0; w < 7; w++) {
      const b = day(1, w, THU).blocks.find(x => /^Long Arm Superset/.test(x.title)); if (!b) { mins.push(0); continue; }
      const t = app.get('blockTimer')(b); expect(t).toMatchObject({ mode: 'int', work: 30, rest: 30 }); mins.push(t.rounds);
      expect(b.lines.filter(l => /^Station \d/.test(l)).length).toBe(4);
    }
    expect(mins).toEqual([0, 28, 0, 20, 0, 40, 0]);
  });
  it('letters the blocks in order, and every exercise in a superset has a how-to page', () => {
    for (const c of [1, 3]) for (let w = 0; w < 7; w++) for (const n of [MON, TUE, THU, FRI]) {
      const d = day(c, w, n); expect(d.blocks.map(b => b.id).join('')).toBe('ABCDEFGHIJ'.slice(0, d.blocks.length));
      if (c === 1) for (const b of d.blocks) for (const e of b.exercises || []) expect(app.get('exIndex')(e.name), e.name).not.toBeNull();
    }
  });
  it('every session draws, with no broken text', () => {
    for (const id of app.get('Object.keys(SESS)')) { const h = app.get('viewSession')(id); expect(h.includes('undefined') || h.includes('NaN') || h.includes('[object'), id).toBe(false); }
  });
});

describe('the deadlift', () => {
  it('is the Friday lift of the Strength cycle, its Week 7 test and its goal', () => {
    for (let w = 0; w < 6; w++) expect(day(3, w, FRI).blocks[3].title).toBe('Deadlift (Strength Ladder)');
    expect(day(3, 6, FRI).session).toBe('Deadlift 1RM');
    for (let w = 0; w < 7; w++) expect(JSON.stringify(app.get(`TY.cycles[2].weeks[${w}].notes`))).not.toMatch(/hex bar/i);
  });
  it('is tested in the Entry Week and Transition Week 2, and the hex bar in Transition Week 1', () => {
    expect(app.get("SESS['entry-0-4'].day").blocks.map(b => b.title).join()).toMatch(/Back Squat and Deadlift Sets of 3/);
    expect(day(1, 7, FRI).blocks[1].title).toMatch(/Hex Bar Deadlift$/);
    expect(day(2, 4, FRI).blocks[1].title).toBe('Strength Check: Back Squat, Bench Press, Deadlift');
  });
  it('stays the hex bar in the other cycles', () => {
    for (const c of [2, 5, 6, 7]) expect(JSON.stringify(day(c, 0, FRI))).toMatch(/Hex Bar Deadlift/);
  });
  it('turns the Deadlift 1RM into weights, apart from the hex bar 1RM', async () => {
    const a = await boot();
    a.w.eval("S.tests.push({id:'a',ts:1,type:'dead',date:today(),value:400},{id:'b',ts:2,type:'hex',date:today(),value:500},{id:'c',ts:3,type:'pullups',date:today(),value:14}); S.goals.dead='420'");
    const el = id => { const x = a.w.document.createElement('div'); x.innerHTML = a.get('viewSession')(id); return x.textContent; };
    expect(el('c1-0-4')).toMatch(/200 \/ 280 \/ 320 \/ 340 lb/); expect(el('c1-0-4')).toMatch(/→ 4 reps/);
    expect(el('c2-0-4')).toMatch(/→ 400 lb/);           // 80% of the hex bar 1RM
    expect(el('c3-0-4')).toMatch(/Ladder Max 345 lb/);   // 82% of 420, to the nearest 5
  });
  it('shows in Strength vs bodyweight without a target, and is not counted as at Proven', async () => {
    const a = await boot();
    a.w.eval("S.body.push({id:'w',date:today(),bw:200}); S.tests.push({id:'a',ts:1,type:'dead',date:today(),value:400})");
    expect(a.get('strengthChart()')).toMatch(/2\.00×/); expect(a.get('strengthChart()')).not.toMatch(/null|target/);
    a.w.eval("S.tests.push({id:'q',ts:2,type:'squat',date:today(),value:400})");
    expect(a.get("tileOf('strength', {}, null).v")).toBe('1/1');
  });
  it('keeps the goal through a backup, and an older backup gets a blank one', () => {
    const h = app.get('hydrate');
    expect(h({ ...app.snapshot(), goals: { squat: '300', hex: '400', bench: '200' } }).goals).toMatchObject({ dead: '', hex: '400' });
    expect(h({ ...app.snapshot(), goals: { dead: '410' } }).goals.dead).toBe('410');
  });
});

describe('workouts logged before the change', () => {
  const sets = [{ w: '300', r: '5', ok: true }];
  it('keep the workout that was done, and new ones get the new one', async () => {
    const a = await boot();
    a.w.eval(`S.logs['c1-0-4'] = { _date: today(), _names: { D: 'Hex Bar Deadlift' }, D: ${JSON.stringify(sets)} }`);
    a.w.eval(`S.logs['c1-0-3'] = { _date: today(), _names: { 'C:1': 'Face Pull' }, 'C:1': ${JSON.stringify(sets)} }`);
    a.w.eval(`S.logs['c1-1-4'] = { _date: today(), _names: { C: 'Acceleration Sprint (Ground Start)' }, C: [{ ok: true }] }`);
    a.w.eval(`S.logs['c1-2-4'] = { _date: today(), _names: { 'D:0': 'Deadlift' }, 'D:0': ${JSON.stringify(sets)} }`);
    const n = id => names(a.get(`SESS['${id}'].day`));
    expect(n('c1-0-4')).toContain('Hex Bar Deadlift'); expect(a.get("viewSession('c1-0-4')")).toMatch(/before the program changed/);
    expect(a.get("viewSession('c1-0-3')")).toMatch(/Face Pull/);
    expect(n('c1-1-4')).toContain('Deadlift');   // only an unchanged block was logged
    expect(n('c1-2-4')).toContain('Deadlift'); expect(a.get("viewSession('c1-2-4')")).not.toMatch(/before the program changed/);
    a.w.eval("S.logs = {}"); expect(n('c1-0-4')).toContain('Deadlift');
  });
});
