// 31. v1.27.0: the rebuilt Hypertrophy cycle. Every line against the plan, plus the weights, timers, optional run and old logs around it.
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { APP, boot } from './harness.js';

const PLAN = JSON.parse(
  fs.readFileSync(path.join(APP, 'plans/hypertrophy-cycle/hypertrophy-cycle-final.json'), 'utf8'),
);
// The plan's names, where the app calls the same movement something else
const NAME = {
  'RDL f/ 6 inch Deficit': 'Deficit RDL',
  RDL: 'Barbell RDL',
  'Incline Bench Press (BB or DB)': 'Incline Bench Press',
  'Incline Bench Press (DB)': 'Incline Dumbbell Press',
  'Military Press (BB or DB)': 'Overhead Press',
  'Overhead Press (BB)': 'Overhead Press',
  'Chest Activated Dips': 'Chest-Focused Dip',
  'Tricep Dips': 'Triceps-Focused Dip',
  'BB Pushpress': 'Push Press',
  'Pushpress (BB or DB)': 'Push Press',
  'DB Lateral Raise': 'Dumbbell Lateral Raise',
  'Close Grip Bench Press': 'Close-Grip Bench Press',
  'Cable Curl w/ Bar': 'Cable Curl',
  'Cable Curl w/ Rope': 'Cable Curl (Rope)',
  'Tricep Pressdown w/ Bar': 'Bar Pushdown',
  'Tricep Pressdown w/ Rope': 'Rope Pushdown',
  'Overhead Cable Tricep Ext w/ Rope': 'Overhead Cable Extension (Rope)',
  'Overhead Cable Tricep Ext w/ Rope (slow)': 'Overhead Cable Extension (Rope)',
  'Double Kettlebell Bent Over Row': 'Double-Kettlebell Bent-Over Row',
  'Lat Pulldown to Chest w/ Triangle Bar': 'Triangle Bar Pulldown',
  'Double Kettlebell RDL': 'Double-Kettlebell RDL',
  'Hanging Knee Raise w/ Twist': 'Hanging Knee Raise with Twist',
  'Correct Form Pushups': 'Push-Up',
  'BB Curl': 'Barbell Curl',
  'Smith Bicep Curl': 'Smith Machine Curl',
  'Smith Curl w/ DB': 'Smith Machine Curl (Dumbbells)',
  'Cable Lat Sweep': 'Lat Sweep',
  'BB Lunges': 'Barbell Walking Lunge',
  'Lunges (BB or DB)': 'Walking Lunge',
  'Deficit Push-Up (hands on 2 DBs)': 'Deficit Push-Up',
  'Behind Head Cable Bicep Curl (bar, lat pulldown machine)': 'Behind-the-Head Cable Curl',
  'Preacher Curl (slow, focus on muscle tension)': 'Preacher Curl',
  'Skull Crusher': 'EZ-Bar Skull Crusher',
  'Lat Pulldown w/ Bar (reversed palms)': 'Lat Pulldown (Reverse Grip)',
  'Wide-Grip Lat Pulldown': 'Lat Pulldown (Wide Grip)',
  'Upright BB Row': 'Upright Row',
  'Single-Arm Cable Tricep Ext': 'Single-Arm Cable Extension',
  'Turkish Get-Up w/ Kettlebell': 'Turkish Get-Up',
  'DB Fly': 'Dumbbell Fly',
  'Seated DB Press': 'Seated Dumbbell Shoulder Press',
  'Sandbag Bear-Hug Carry': 'Bear-Hug Carry',
  'Double Kettlebell Push Press': 'Double-Kettlebell Push Press',
  'Rear Foot Elevated Split Squat': 'Rear-Foot-Elevated Split Squat',
  '400m Sprint': '400m Sprints',
  '200m Sprint': '200m Sprints',
};
const nums = s => (String(s).match(/\d+(\.\d+)?/g) || []).map(Number);
const mins = s => {
  const m = /(\d+) min(utes)?\b/.exec(s || ''),
    x = /(\d+) s\b/.exec(s || '');
  return m ? m[1] * 60 : x ? +x[1] : null;
};
const flat = d =>
  d.blocks.flatMap(b => {
    if (b.exercises)
      return b.exercises.map(e => ({
        name: e.name,
        reps: e.reps,
        load: e.load,
        rpe: e.rpe,
        rounds: +b.rounds,
        rest: b.rest,
        how: e.how,
      }));
    if (b.type === 'exercise')
      return [
        {
          name: b.title,
          reps: b.reps,
          load: b.load,
          rpe: b.rpe,
          sets: +b.sets,
          rest: b.rest,
          alone: true,
        },
      ];
    if (b.type === 'block')
      return b.lines
        .slice(1)
        .filter(l => /^(Station \d|[A-Z][^.]*:)/.test(l))
        .map(l => {
          const m = /^Station \d+: ([^,]+)(?:, (.*))?$/.exec(l) || /^([^:]+): (.*)$/.exec(l);
          return {
            name: m[1],
            text: m[2] || '',
            timed: nums(b.title)[0],
            on: /^30 s on/.test(b.lines[0]),
          };
        });
    return [{ name: b.title.replace(/ \(\d+ min\)$/, ''), run: b }];
  });
let app;
const day = id => app.get(`SESS['${id}'].day`);
const setUp = a =>
  a.w.eval(
    "state.settings.units='lb'; state.body.push({id:'w',date:today(),bw:180}); ['squat','bench','dead'].forEach((t,i)=>state.tests.push({id:'a'+i,ts:1,type:t,date:today(),value:[300,220,400][i]}))",
  );
const view = (a, id) => {
  const x = a.w.document.createElement('div');
  x.innerHTML = a.get('viewSession')(id);
  return x;
};
const ph = (x, name) =>
  [...x.querySelectorAll('[data-name]')]
    .filter(b => b.dataset.name === name)
    .map(b => [...b.querySelectorAll('[data-f=w]')].map(i => i.placeholder));
beforeAll(async () => {
  app = await boot();
});

describe('the seven weeks match the plan, line by line', () => {
  for (let w = 0; w < 7; w++)
    it(`Week ${w + 1}`, () => {
      PLAN[w].days.forEach((p, d) => {
        const got = flat(day(`c1-${w}-${d}`)),
          want = p.blocks.flatMap(b => b.exercises.map(e => ({ ...e, header: b.header || '' })));
        const key = n => (NAME[n] || n).replace(/ \d$/, '');
        expect(
          got.map(g => key(g.name)),
          `${p.day}`,
        ).toEqual(want.map(x => key(x.name)));
        want.forEach((x, i) => {
          const g = got[i],
            at = `Week ${w + 1} ${p.day}, ${x.name}`,
            load = x.load || '',
            sets = x.sets || '';
          if (/Flow|Warm-Up|Cool-Down/.test(x.name)) return;
          if (g.run) {
            const n = nums(sets),
              r = g.run;
            expect(nums(r.distance_or_time), at).toEqual(n);
            if (/walk/.test(load))
              expect(mins(r.rest), at).toBe(mins(load.split(',').find(s => /walk/.test(s))));
            return;
          }
          // rounds and rest, or the minutes on the clock
          const rounds = /Following (\d+) Times|Complete (\d+) Rounds/.exec(x.header),
            clock = /(?:in|for) (\d+) minutes/.exec(x.header);
          if (clock) {
            expect(g.timed, at).toBe(+clock[1]);
            expect(g.on, at).toBe(/30 seconds ON/.test(x.header));
          } else if (rounds) {
            expect(g.rounds || g.sets, at).toBe(+(rounds[1] || rounds[2]));
            if (/walk back/.test(x.header)) expect(g.rest, at).toMatch(/^walk back/);
            else if (/no Rest/.test(x.header)) expect(g.rest, at).toMatch(/^none/);
            else expect(mins(g.rest), at).toBe(mins(x.header));
          } else {
            const s = /^(\d+) sets?/.exec(sets);
            expect(g.alone, at).toBe(true);
            expect(g.sets, at).toBe(s ? +s[1] : 4);
            if (mins(load)) expect(mins(g.rest), at).toBe(mins(load));
          }
          // reps
          const told = g.text != null ? g.text : g.reps,
            r = sets.replace(/^\d+ sets? (of|x) /, '').replace(/\(25m lane\)/, '');
          if (/AMAP/.test(r)) {
            if (!g.on) expect(told, at).toMatch(/as many (reps )?as you can/);
          } else if (/failure/.test(r) && !/short/.test(r)) expect(told, at).toMatch(/to failure/);
          else {
            const n = /Get-Up w\//.test(x.name) ? [2] : /yd/.test(r) ? nums(r).slice(-1) : nums(r);
            for (const v of n) expect(nums(told), `${at}: ${r}`).toContain(v);
          }
          // load: the share, whose max, both bells together, how hard
          const all = `${told} ${g.load || ''}`,
            pct = /(\d+(?:\/\d+)*)% of (?:(squat|deadlift|bench) )?(1RM|BW)/.exec(load);
          if (pct) {
            for (const v of nums(pct[1])) expect(nums(all), `${at}: ${load}`).toContain(v);
            if (pct[3] === 'BW') {
              expect(all, at).toMatch(/of your bodyweight/);
              expect(/at least/.test(all), at).toBe(/at least/.test(load));
            } else {
              const own = app.get('liftOf')(g.name),
                max = { squat: 'squat', deadlift: 'dead', bench: 'bench' }[pct[2]] || own;
              const of = /of your (back squat|bench press|deadlift) 1RM/.exec(all);
              expect(of ? app.get('liftOf')(of[1]) : own, at).toBe(max);
            }
          }
          if (/together/.test(load)) expect(all, at).toMatch(/together/);
          const rpe = /RPE (\d+(?:–\d+)?)/.exec(load);
          if (rpe) expect(`${g.rpe || ''} ${all}`, at).toContain(rpe[1]);
          if (/lb/.test(load) && !/plate|vest/.test(load))
            for (const v of nums(load.replace(/, RPE.*/, ''))) expect(nums(all), at).toContain(v);
        });
      });
    });
  it('has the same flow for each day as the plan', () => {
    for (let w = 0; w < 7; w++)
      PLAN[w].days.forEach((p, d) =>
        expect(view(app, `c1-${w}-${d}`).textContent, `Week ${w + 1} ${p.day}`).toContain(
          p.blocks[0].exercises[0].name,
        ),
      );
  });
  it('has a how-to page for every movement', () => {
    for (let w = 0; w < 7; w++)
      for (const d of [0, 1, 3, 4])
        for (const g of flat(day(`c1-${w}-${d}`)))
          if (!g.run && g.name !== 'Sprint')
            expect(app.get('exIndex')(g.name), g.name).not.toBeNull();
  });
});

describe('the weights', () => {
  it("come from the lift's own max, another lift's max, or bodyweight", async () => {
    const a = await boot();
    setUp(a);
    const mon = view(a, 'c1-0-0');
    expect(ph(mon, 'Back Squat')).toEqual([['150', '210', '240', '255'], Array(6).fill('195')]);
    expect(ph(mon, 'Leg Press')[0][0]).toBe('285');
    expect(ph(mon, 'Deficit RDL')[0][0]).toBe('180');
    expect(ph(view(a, 'c1-0-3'), 'Close-Grip Bench Press')[0][0]).toBe('130');
    expect(ph(view(a, 'c1-0-3'), 'Cable Curl')[0][0]).toBe('65');
    expect(ph(view(a, 'c1-1-1'), 'Dumbbell Lateral Raise')[0]).toEqual(['lb', 'lb', 'lb']); // a pair together: no number to misread as one dumbbell
    expect(view(a, 'c1-0-1').textContent).toMatch(/at least 20% of your bodyweight\s*→ 40\slb/); // 36 lb goes up, not down: it is a floor
    a.close();
  });
  it('asks for the number it needs, once per block', () => {
    const x = view(app, 'c1-4-4');
    expect(x.querySelector('[data-ask=dead]').textContent).toMatch(/deadlift for 5 good reps/);
    expect(x.querySelectorAll('[data-ask=bw]').length).toBe(1);
  });
  it('Week 6 logs all 12 sets of squats', () => {
    expect(ph(view(app, 'c1-5-0'), 'Back Squat')[0]).toHaveLength(12);
  });
});

describe('work on the clock', () => {
  const T = id =>
    day(id)
      .blocks.map(b => app.get('blockTimer')(b))
      .filter(t => t && t.secs !== 900);
  it('starts the right timer', () => {
    for (const [id, n] of [
      ['c1-1-1', 30],
      ['c1-2-3', 30],
      ['c1-5-3', 45],
      ['c1-6-3', 45],
    ])
      expect(T(id)[0], id).toMatchObject({ mode: 'int', work: 30, rest: 30, rounds: n });
    for (const [id, n] of [
      ['c1-0-3', 20],
      ['c1-1-3', 20],
      ['c1-2-4', 25],
      ['c1-5-4', 20],
    ])
      expect(T(id)[0], id).toMatchObject({ mode: 'down', secs: n * 60 });
    expect(app.get('blockTimer')(day('c1-1-4').blocks[5])).toMatchObject({
      mode: 'down',
      secs: 900,
    });
  });
  it('is a third shorter when worn out, title and timer together', () => {
    const cut = id => {
      const b = app.get(`lighterDay('${id}')`).blocks.find(x => x.type === 'block'),
        t = app.get('blockTimer')(b);
      return [b.title, t.rounds || t.secs / 60];
    };
    expect(cut('c1-5-3')).toEqual(['Triceps Circuit (30 min)', 30]);
    expect(cut('c1-2-4')).toEqual(['Full Body AMRAP (15 min)', 15]);
    expect(cut('c1-1-4')).toEqual(['Sandbag Get-Up AMRAP (10 min)', 10]);
  });
});

describe('the optional easy run', () => {
  it('ends every day but the key run day, and is not in the planned calories', () => {
    for (let w = 0; w < 7; w++)
      for (let d = 0; d < 5; d++)
        expect(day(`c1-${w}-${d}`).blocks.at(-1).title === 'Optional Easy Run', `${w}-${d}`).toBe(
          d !== 2,
        );
  });
  it('counts toward calories only when it is checked off', async () => {
    const a = await boot();
    setUp(a);
    const burn = bd =>
      a.get(
        `(() => { state.logs['c1-0-0'] = { _date: today(), _bd: ${JSON.stringify(bd)} }; return JSON.stringify(workoutBurn('c1-0-0')); })()`,
      );
    expect(burn({ G: true })).not.toBe(burn({}));
    a.close();
  });
});

describe('workouts logged before the change', () => {
  it('keep their own version, from the book or from v1.16', async () => {
    const a = await boot(),
      names = id =>
        a
          .get(`SESS['${id}'].day`)
          .blocks.flatMap(b => (b.exercises || []).map(e => e.name).concat(b.title));
    const log = (id, o) =>
      a.w.eval(
        `state.logs['${id}'] = { _date: today(), _names: ${JSON.stringify(o)}, ${Object.keys(o)
          .map(k => `'${k}': [{ w: '100', r: '5', ok: true }]`)
          .join()} }`,
      );
    log('c1-0-3', { 'D:0': 'EZ-Bar Curl', 'D:1': 'Rope Pushdown' });
    expect(names('c1-0-3')).toContain('Biceps & Triceps'); // v1.16
    expect(a.get("viewSession('c1-0-3')")).toMatch(/before the program changed/);
    log('c1-0-4', { D: 'Hex Bar Deadlift' });
    expect(names('c1-0-4')).toContain('Hex Bar Deadlift'); // the book
    log('c1-1-3', { 'B:0': 'Close-Grip Bench Press' });
    expect(names('c1-1-3')).toContain('Biceps AMRAP (20 min)'); // the new one
    expect(a.get("viewSession('c1-1-3')")).not.toMatch(/before the program changed/);
    expect(names('c1-2-3')).toContain('Triceps Circuit (30 min)'); // nothing logged
    a.close();
  });
});
