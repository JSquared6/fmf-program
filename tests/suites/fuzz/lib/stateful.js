// Stateful fuzzing of a workout: random sequences of 50–200 user actions (fc.commands), with a model that predicts
// what must be saved, and invariants checked after every single step.
import { fc, fuzzApp, badValues, schemaViolations, brokenText } from './app.js';

const KG = 0.45359237;
const e1rm = (w, r) => (w > 0 && r >= 1 && r <= 12 ? (r === 1 ? w : w * (1 + r / 30)) : 0);

// ---------- the oracle: what the app must store for what the user typed (written from the spec, not from the app) ----------
function expW(v, units) {
  if (v === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return '';
  const lb = +(units === 'kg' ? n / KG : n).toFixed(2);
  return lb >= 0 && lb <= 2000 ? lb : '';
}
function expR(v) {
  if (v === '') return '';
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1000 ? Math.round(n) : '';
} // reps are whole numbers
function expT(v) {
  if (v === '') return '';
  let m,
    s = null;
  if ((m = v.match(/^(\d{1,3})[:.](\d{1,2})$/))) s = +m[1] * 60 + +m[2];
  else if (/^\d{3,4}$/.test(v)) {
    const p = v.padStart(4, '0');
    s = +p.slice(0, 2) * 60 + +p.slice(2);
  } else if (/^\d{1,2}$/.test(v)) s = +v;
  return s != null && s >= 0 && s <= 14400 ? s : '';
}
const same = (stored, expected) =>
  expected === ''
    ? stored === '' || stored == null
    : stored !== '' && stored != null && Math.abs(+stored - expected) <= 0.0101;

// ---------- generators for what a user types ----------
const typed = fc.oneof(
  { weight: 6, arbitrary: fc.integer({ min: 0, max: 400 }).map(String) },
  {
    weight: 2,
    arbitrary: fc
      .tuple(fc.double({ min: 0, max: 2100, noNaN: true }), fc.integer({ min: 0, max: 3 }))
      .map(([x, d]) => String(+x.toFixed(d))),
  },
  {
    weight: 3,
    arbitrary: fc.constantFrom(
      '',
      '0',
      '-0',
      '-1',
      '-5',
      '2000',
      '2000.01',
      '2001',
      '1000',
      '1001',
      '1e3',
      '1e400',
      '9007199254740991',
      '0.001',
      '.5',
      '5.',
      '0x10',
      'abc',
      '🏋️',
      '1,5',
      'Infinity',
      'NaN',
      '٣',
      ' 8 ',
    ),
  },
);
const typedTime = fc.oneof(
  fc.constantFrom(
    '',
    '0:45',
    '1:30',
    '45',
    '130',
    '0130',
    '4:00',
    '240:00',
    '240:01',
    '999:99',
    '1:2',
    'abc',
    '-1:00',
    '1.30',
  ),
  fc.integer({ min: 0, max: 20000 }).map(String),
);
const cfgArb = fc.oneof(
  fc.record(
    {
      mode: fc.constant('up'),
      cap: fc.option(fc.integer({ min: 1, max: 59999 }), { nil: null }),
      label: fc.constant('Stopwatch'),
    },
    { noNullPrototype: true },
  ),
  fc.record(
    {
      mode: fc.constant('down'),
      secs: fc.integer({ min: 1, max: 59999 }),
      label: fc.constant('Countdown'),
    },
    { noNullPrototype: true },
  ),
  fc.record(
    {
      mode: fc.constant('every'),
      every: fc.integer({ min: 1, max: 600 }),
      rounds: fc.integer({ min: 1, max: 99 }),
      label: fc.constant('EMOM'),
    },
    { noNullPrototype: true },
  ),
  fc.record(
    {
      mode: fc.constant('int'),
      work: fc.integer({ min: 1, max: 600 }),
      rest: fc.integer({ min: 0, max: 600 }),
      rounds: fc.integer({ min: 1, max: 99 }),
      label: fc.constant('Intervals'),
    },
    { noNullPrototype: true },
  ),
  fc.record(
    {
      mode: fc.constant('laps'),
      reps: fc.integer({ min: 1, max: 20 }),
      rest: fc.integer({ min: 0, max: 300 }),
      label: fc.constant('Repeats'),
    },
    { noNullPrototype: true },
  ),
);

// ---------- commands ----------
class Cmd {
  check() {
    return true;
  }
}
class StartWorkout extends Cmd {
  constructor(i) {
    super();
    this.i = i;
  }
  run(m, r) {
    const sid = r.sids[this.i % r.sids.length];
    r.app.nav('#s/' + sid);
    m.cur = sid;
  }
  toString() {
    return `StartWorkout(${this.i})`;
  }
}
class LogSet extends Cmd {
  constructor(bi, ri, w, rr, t, tap, raw, keepW) {
    super();
    Object.assign(this, { bi, ri, w, rr, t, tap, raw, keepW });
  }
  check(m) {
    return !!m.cur;
  }
  run(m, r) {
    const d = r.w.document;
    const boxes = [...d.querySelectorAll('#view .sets')];
    if (!boxes.length) return;
    const box = boxes[this.bi % boxes.length],
      rows = [...box.querySelectorAll('.set')];
    if (!rows.length) return;
    const row = rows[this.ri % rows.length];
    const sid = box.dataset.sid,
      key = box.dataset.key,
      k = +row.dataset.k,
      name = box.dataset.name;
    const slot = `${sid}|${key}|${k}`,
      prev = m.slots.get(slot);
    const inp = f => row.querySelector(`[data-f=${f}]`);
    if (this.raw) for (const f of ['w', 'r']) if (inp(f)) inp(f).type = 'text'; // bypass the browser's number-input cleanup
    const touched = { w: false, r: false, t: false };
    if (inp('w') && !(this.keepW && prev)) {
      inp('w').value = this.w;
      touched.w = true;
    }
    if (inp('r')) {
      inp('r').value = this.rr;
      touched.r = true;
    }
    if (inp('t')) {
      inp('t').value = this.t;
      touched.t = true;
    }
    const btn = row.querySelector('.chk'),
      wasOn = btn.classList.contains('on');
    if (this.tap && !wasOn)
      for (const f of ['w', 'r', 't']) {
        const i = inp(f);
        if (i && !i.value && i.dataset.ph && /^\d+([.:]\d+)?$/.test(i.dataset.ph)) {
          i.value = i.dataset.ph;
          touched[f] = true;
        }
      }
    const vals = {
      w: inp('w') ? inp('w').value.trim() : '',
      r: inp('r') ? inp('r').value.trim() : '',
      t: inp('t') ? inp('t').value.trim() : '',
    };
    d.querySelector('#toast').textContent = '';
    if (this.tap) r.w.eval('checkSet')(btn);
    else r.w.eval('storeSet')(row);
    const stored = r.app.state.logs[sid][key][k],
      ok = btn.classList.contains('on');
    // weight the user didn't touch must stay exactly as saved (no drift from unit conversion)
    // a number that is refused (past the limit, not a number) goes back to what was saved before it (v1.20.0)
    const orOld = (typed, exp, old) =>
      typed !== '' && exp === '' ? (old === '' || old == null ? '' : +old) : exp;
    const ew =
      !touched.w && prev
        ? prev.w === ''
          ? ''
          : +prev.w
        : orOld(vals.w, expW(vals.w, m.units), prev && prev.w);
    const er = orOld(vals.r, expR(vals.r), prev && prev.r),
      et = expT(vals.t);
    if (!same(stored.w, ew))
      throw new Error(
        `weight: typed ${JSON.stringify(vals.w)} (${m.units}${touched.w ? '' : ', untouched'}, was ${prev && JSON.stringify(prev.w)}) → saved ${JSON.stringify(stored.w)}, expected ${JSON.stringify(ew)}`,
      );
    if (!same(stored.r, er))
      throw new Error(
        `reps: typed ${JSON.stringify(vals.r)} → saved ${JSON.stringify(stored.r)}, expected ${JSON.stringify(er)}`,
      );
    if (!same(stored.t, et))
      throw new Error(
        `time: typed ${JSON.stringify(vals.t)} → saved ${JSON.stringify(stored.t)}, expected ${JSON.stringify(et)}`,
      );
    if (stored.ok !== ok) throw new Error(`check mark: button ${ok}, saved ${stored.ok}`);
    // PR announcement: a checked set heavier than every other set of the same exercise must say "New PR",
    // once an earlier workout has that exercise too (v1.9.1)
    const before = prev || {};
    const changed = ok && (!before.ok || before.w !== stored.w || before.r !== stored.r);
    const others = [...m.slots.entries()].filter(
      ([s, x]) => s !== slot && x.name === name && +x.r > 0,
    );
    const wNow = +stored.w || 0,
      rNow = +stored.r;
    const expectNewPR =
      changed &&
      !!name &&
      rNow > 0 &&
      wNow > 0 &&
      others.some(([s]) => !s.startsWith(sid + '|')) &&
      others.every(([, x]) => wNow > Math.max(0, +x.w || 0));
    // since v1.24.0 a record shows as the PR mark on its row (and one banner per lift), no longer as a toast
    const said = changed ? r.w.eval('findPR')(name, wNow, rNow, sid, key, k)?.msg || '' : '';
    if (changed && !!said !== row.classList.contains('pr'))
      throw new Error(
        `PR mark: ${said ? 'missing' : 'shown without a record'} for ${name} ${stored.w}×${stored.r}`,
      );
    if (expectNewPR !== said.startsWith('New PR:'))
      throw new Error(
        `PR: expected ${expectNewPR ? '"New PR"' : 'none'}, got ${JSON.stringify(said)} for ${name} ${stored.w}×${stored.r}`,
      );
    m.slots.set(slot, { name, w: stored.w, r: stored.r, t: stored.t, ok: stored.ok });
  }
  toString() {
    return `LogSet(box ${this.bi}, row ${this.ri}, w=${JSON.stringify(this.w)}${this.keepW ? ' (keep)' : ''}, r=${JSON.stringify(this.rr)}, t=${JSON.stringify(this.t)}, ${this.tap ? 'tap ✓' : 'type'}${this.raw ? ', raw' : ''})`;
  }
}
class ToggleUnits extends Cmd {
  run(m, r) {
    m.units = m.units === 'lb' ? 'kg' : 'lb';
    r.w.eval(`state.settings.units = ${JSON.stringify(m.units)}; save(); render();`);
  }
  toString() {
    return 'ToggleUnits';
  }
}
class Complete extends Cmd {
  check(m) {
    return !!m.cur;
  }
  run(m, r) {
    const b = r.w.document.querySelector('#mainAct');
    if (b) {
      const tap = id => r.w.document.querySelector(id)?.click();
      const leaveTypedSetsOut = () => tap('#typedNo'); // asked when a set has numbers and no ✓
      tap('#early');
      leaveTypedSetsOut();
      tap('#finishNow');
      leaveTypedSetsOut();
      m.done.add(m.cur);
      r.w.eval('closeSheet()');
    }
  }
  toString() {
    return 'CompleteWorkout';
  }
}
class ResetSession extends Cmd {
  check(m) {
    return !!m.cur;
  }
  run(m, r) {
    const b = r.w.document.querySelector('#undo');
    if (b) {
      b.click();
      const b2 = r.w.document.querySelector('#undo');
      if (b2) b2.click();
      m.done.delete(m.cur);
    }
  }
  toString() {
    return 'CancelWorkout(reset)';
  }
}
class Rest extends Cmd {
  constructor(op, text) {
    super();
    this.op = op;
    this.text = text;
  }
  run(m, r) {
    if (this.op === 'start') r.w.eval('Rest.start')(r.w.eval('Rest.parse')(this.text), 'Rest');
    else {
      const b = r.w.document.querySelector(`#restBar [data-rest="${this.op}"]`);
      if (b && !r.w.document.querySelector('#restBar').hidden) b.click();
    }
  }
  toString() {
    return this.op === 'start'
      ? `RestStart(${JSON.stringify(this.text)})`
      : `RestButton(${this.op})`;
  }
}
class ClockCmd extends Cmd {
  constructor(op, cfg) {
    super();
    this.op = op;
    this.cfg = cfg;
  }
  run(m, r) {
    const w = r.w;
    if (this.op === 'start') {
      w.eval(`Clock.start(${JSON.stringify(this.cfg)}, ${JSON.stringify(this.cfg.label)})`);
      w.eval('closeSheet()');
    } else if (this.op === 'close') w.eval('if (state.bt) Clock.close()');
    else w.eval(`if (state.bt) Clock.${this.op}()`);
  }
  toString() {
    return this.op === 'start' ? `ClockStart(${JSON.stringify(this.cfg)})` : `Clock.${this.op}()`;
  }
}
class TimeJump extends Cmd {
  constructor(ms) {
    super();
    this.ms = ms;
  }
  run(m, r) {
    r.w.__off += this.ms;
    r.w.document.dispatchEvent(new r.w.Event('visibilitychange'));
    r.w.eval('Rest.draw(); if (state.bt) { Clock.advance(); Clock.draw(); }');
  }
  toString() {
    return `TimeJump(${this.ms > 0 ? '+' : ''}${Math.round(this.ms / 1000)} s)`;
  }
}
class ClearChecks extends Cmd {
  run(m, r) {
    r.app.nav('#settings');
    const b = () => r.w.document.querySelector('#clrDone');
    b().click();
    b().click();
    m.done.clear();
    m.cur = null;
  }
  toString() {
    return 'ClearAllCheckmarks';
  }
}
class EraseAll extends Cmd {
  run(m, r) {
    r.app.nav('#settings');
    const b = () => r.w.document.querySelector('#wipe');
    b().click();
    b().click();
    r.w.eval('state.settings.welcomed = true');
    m.slots.clear();
    m.done.clear();
    m.cur = null;
    m.units = 'lb';
  }
  toString() {
    return 'DeleteAllHistory(erase everything)';
  }
}
class Reload extends Cmd {
  run(m, r) {
    const w = r.w;
    w.eval('flush()');
    // record lists come back grouped by month (v1.7.0), so they are compared in a fixed order
    const canon = st => {
      const c = JSON.parse(JSON.stringify(st, (k, v) => (k === '_saved' ? undefined : v)));
      for (const k of [
        'fuel',
        'body',
        'extra',
        'runs',
        'tests',
        'combine',
        'routines',
        'cardio',
        'tombs',
      ])
        c[k] = c[k]
          .map(x => JSON.stringify(x))
          .sort()
          .map(x => JSON.parse(x));
      return JSON.stringify(c);
    };
    const before = canon(w.eval('state'));
    w.eval(
      `state = hydrate(JSON.parse(${JSON.stringify(r.app.lsState())})); stampBase(state); render();`,
    );
    const after = canon(w.eval('state'));
    if (after !== before) {
      const a = JSON.parse(before),
        b = JSON.parse(after);
      const diff = [];
      const cmp = (x, y, p) => {
        if (diff.length > 3) return;
        if (JSON.stringify(x) === JSON.stringify(y)) return;
        if (x && y && typeof x === 'object' && typeof y === 'object') {
          for (const k of new Set([...Object.keys(x), ...Object.keys(y)]))
            cmp(x[k], y[k], p + '.' + k);
        } else diff.push(`${p}: ${JSON.stringify(x)} → ${JSON.stringify(y)}`);
      };
      cmp(a, b, 'S');
      throw new Error(`reload changed saved data: ${diff.join('; ')}`);
    }
  }
  toString() {
    return 'ReloadApp';
  }
}
class Navigate extends Cmd {
  constructor(to) {
    super();
    this.to = to;
  }
  run(m, r) {
    r.app.nav(this.to);
    if (!this.to.startsWith('#s/')) m.cur = null;
  }
  toString() {
    return `Navigate(${this.to})`;
  }
}

export const commandArbs = [
  fc.nat().map(i => new StartWorkout(i)),
  fc
    .tuple(fc.nat(), fc.nat(), typed, typed, typedTime, fc.boolean(), fc.boolean(), fc.boolean())
    .map(a => new LogSet(...a)),
  fc
    .tuple(fc.nat(), fc.nat(), typed, typed, typedTime, fc.boolean(), fc.boolean(), fc.boolean())
    .map(a => new LogSet(...a)),
  fc
    .tuple(
      fc.nat({ max: 3 }),
      fc.nat({ max: 3 }),
      typed,
      typed,
      typedTime,
      fc.constant(true),
      fc.boolean(),
      fc.boolean(),
    )
    .map(a => new LogSet(...a)), // edit early sets
  fc.constant(new ToggleUnits()),
  fc.constant(new Complete()),
  fc.constant(new ResetSession()),
  fc
    .oneof(
      fc.constantFrom(
        '90 s',
        '2 min',
        '60–90 s',
        '1:30',
        '3–5 min',
        '0 s',
        '4 s',
        '1e3 min',
        '99999999999999999999 min',
        'about 45 s',
        '',
      ),
      fc.string({ maxLength: 12 }),
    )
    .map(t => new Rest('start', t)),
  fc.constantFrom('-15', '15', 'skip').map(op => new Rest(op)),
  cfgArb.map(c => new ClockCmd('start', c)),
  fc.constantFrom('play', 'play', 'lap', 'skip', 'reset', 'close').map(op => new ClockCmd(op)),
  fc
    .oneof(
      fc.integer({ min: -3 * 3600e3, max: 6 * 3600e3 }),
      fc.constantFrom(1000, 15e3, 60e3, -60e3, 8 * 3600e3),
    )
    .map(ms => new TimeJump(ms)),
  fc.constant(new ClearChecks()),
  fc.constant(new EraseAll()),
  fc.constant(new Reload()),
  fc
    .constantFrom('#train', '#tests', '#progress', '#body', '#more', '#combine', '#my')
    .map(h => new Navigate(h)),
];

/** Invariants checked after EVERY step. */
function invariants(m, r, step) {
  const { app, w } = r;
  const state = w.eval('state');
  const problems = [...badValues(app, state), ...schemaViolations(app, state)];
  if (problems.length)
    throw new Error(`after ${step}: state invalid: ${problems.slice(0, 5).join('; ')}`);
  // every saved set either matches the model or is an empty placeholder
  for (const [sid, o] of Object.entries(state.logs))
    for (const [key, arr] of Object.entries(o)) {
      if (key.startsWith('_') || !Array.isArray(arr)) continue;
      arr.forEach((x, k) => {
        const ms = m.slots.get(`${sid}|${key}|${k}`);
        if (!ms) {
          if (x && (x.w || x.r || x.t || x.ok))
            throw new Error(
              `after ${step}: phantom set ${sid}/${key}[${k}] = ${JSON.stringify(x)}`,
            );
          return;
        }
        if (x.w !== ms.w || x.r !== ms.r || x.t !== ms.t || x.ok !== ms.ok)
          throw new Error(
            `after ${step}: set ${sid}/${key}[${k}] changed by itself: ${JSON.stringify(x)} vs ${JSON.stringify(ms)}`,
          );
      });
    }
  // PR table = what the model says
  const exp = {};
  for (const x of m.slots.values())
    if (x.name && +x.r > 0) {
      const e = (exp[x.name] = exp[x.name] || { n: 0, w: 0, e: 0, vol: 0 });
      const wv = Math.max(0, +x.w || 0);
      e.n++;
      e.w = Math.max(e.w, wv);
      e.e = Math.max(e.e, e1rm(wv, +x.r));
    }
  const prs = w.eval('prTable()');
  const got = Object.fromEntries(prs.map(p => [p.name, p]));
  for (const [name, e] of Object.entries(exp)) {
    const p = got[name];
    if (!p) throw new Error(`after ${step}: PR table is missing ${name}`);
    if (p.n !== e.n || Math.abs(p.w - e.w) > 1e-9 || Math.abs(p.e - e.e) > 1e-6)
      throw new Error(
        `after ${step}: PR for ${name} is ${p.w} lb / e1RM ${p.e} / ${p.n} sets, history says ${e.w} / ${e.e} / ${e.n}`,
      );
    if (!(p.vol >= 0) || !Number.isFinite(p.vol)) throw new Error(`after ${step}: volume ${p.vol}`);
  }
  for (const p of prs)
    if (!exp[p.name])
      throw new Error(`after ${step}: PR table has ${p.name}, which has no logged sets`);
  // done flags
  for (const id of Object.keys(state.done))
    if (!m.done.has(id)) throw new Error(`after ${step}: ${id} marked done without completing it`);
  for (const id of m.done)
    if (!state.done[id]) throw new Error(`after ${step}: completed ${id} lost its done mark`);
  // timers: never negative, never stuck, UI shows them
  const tot = w.eval('Clock.total()'),
    segEl = w.eval('Clock.segElapsed()');
  if (!Number.isFinite(tot) || tot < 0 || !Number.isFinite(segEl) || segEl < 0)
    throw new Error(`after ${step}: workout clock total ${tot}, segment ${segEl}`);
  if (state.bt && state.bt.done !== state.bt.i >= state.bt.segs.length)
    throw new Error(
      `after ${step}: clock done=${state.bt.done} at segment ${state.bt.i}/${state.bt.segs.length}`,
    );
  w.eval('Rest.draw()');
  const bar = w.document.querySelector('#restBar');
  if (!!state.timer === bar.hidden)
    throw new Error(
      `after ${step}: rest bar ${bar.hidden ? 'hidden' : 'shown'} but timer is ${state.timer ? 'running' : 'off'}`,
    );
  // UI alive: the current screen has content and shows no broken values
  if (!w.document.querySelector('#view').children.length)
    throw new Error(`after ${step}: blank screen`);
  const bad = brokenText(app);
  if (bad) throw new Error(`after ${step}: screen shows ${bad}`);
}

/** Run `runs` random sequences of 50–200 actions against one app instance. */
export async function runStateful(runs) {
  const app = await fuzzApp();
  const sids = app.get('Object.keys(SESS)').filter((s, i) => i % 3 === 0 || s.includes('-0-')); // a broad spread of sessions
  const r = { app, w: app.w, sids };
  let steps = 0;
  fc.assert(
    fc.property(
      fc.commands(commandArbs, { maxCommands: 200, size: 'max' }).filter(c => [...c].length >= 50),
      cmds => {
        app.reset();
        const m = { slots: new Map(), cur: null, units: 'lb', done: new Set() };
        let i = 0;
        for (const c of cmds) {
          if (!c.check(m)) continue;
          i++;
          steps++;
          try {
            c.run(m, r);
          } catch (e) {
            throw new Error(`step ${i} ${c}: ${e.message}`);
          }
          invariants(m, r, `step ${i} ${c}`);
        }
        // end of sequence: a full reload gives exactly the same data
        new Reload().run(m, r);
        invariants(m, r, 'final reload');
        return true;
      },
    ),
    { numRuns: runs },
  );
  app.close();
  return steps;
}
