// Fast unit properties: every numeric parser and formula, 100,000 random inputs each.
import { describe, test, expect, beforeAll } from 'vitest';
import { fc, fuzzApp, advString, advNumber } from './lib/app.js';

import { scale } from './lib/app.js';
const RUNS = scale(100_000);
let app, f;
beforeAll(async () => {
  app = await fuzzApp();
  f =
    app.get(`({ parseTime, mmss, trimN, showW, fromW, e1rm, secsIn, detectTimer, buildSegs, cleanCfg, cbScore, cbPoints, esc, cleanSet, fmtVal, whtr, jumpTarget, cleanMeal, roundLoad, fmtLoad, restParse: Rest.parse, TESTS, KG,
    setUnits: u => { state.settings.units = u; } })`);
});
const anyText = fc.oneof(
  advString,
  fc.string({ maxLength: 40 }),
  fc.stringMatching(/^\d{1,6}([:.]\d{1,3})?$/),
  fc.stringMatching(/^-?\d{0,4}(\.\d{0,3})?(e[+-]?\d{1,3})?$/),
);
const anyNum = fc.oneof(advNumber, fc.double(), fc.integer({ min: -1e6, max: 1e6 }));
const opts = { numRuns: RUNS };

describe('time parsing and formatting', () => {
  test('parseTime: never throws; result is null, NaN, or a whole number of seconds ≥ 0', () => {
    fc.assert(
      fc.property(anyText, fc.boolean(), (s, bare) => {
        const t = f.parseTime(s, bare);
        return t === null || Number.isNaN(t) || (Number.isInteger(t) && t >= 0);
      }),
      opts,
    );
  });
  test('parseTime: m:ss round-trips through mmss', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 999 }), fc.integer({ min: 0, max: 59 }), (m, s) => {
        const txt = `${m}:${String(s).padStart(2, '0')}`;
        return f.parseTime(txt) === m * 60 + s && f.mmss(m * 60 + s) === txt;
      }),
      opts,
    );
  });
  test('mmss: always "—" or "m:ss", for any number including NaN, ±Infinity, negatives and huge values', () => {
    fc.assert(
      fc.property(
        fc.oneof(anyNum, fc.constantFrom(NaN, Infinity, -Infinity, null, undefined, '12', '')),
        x => /^(—|\d+:\d{2})$/.test(f.mmss(x)),
      ),
      opts,
    );
  });
  test('Rest.parse (also fed by the user-typed "rest" of custom workouts): null or whole seconds within 0..4 h', () => {
    fc.assert(
      fc.property(fc.oneof(anyText, fc.stringMatching(/^\d{1,400} ?(min|s|sec)$/)), s => {
        const t = f.restParse(s);
        return t === null || (Number.isInteger(t) && t >= 0 && t <= 14400);
      }),
      opts,
    );
  });
  test('secsIn: null or finite whole seconds ≥ 0', () => {
    fc.assert(
      fc.property(fc.oneof(anyText, fc.stringMatching(/^\d{1,400} ?(min|s)$/)), s => {
        const t = f.secsIn(s);
        return t === null || (Number.isFinite(t) && t >= 0);
      }),
      opts,
    );
  });
  test('detectTimer → buildSegs: never throws, never hangs (≤ 10,000 segments), every duration finite and ≥ 0', () => {
    const words = fc.constantFrom(
      'EMOM',
      'emom',
      'every',
      'minute on the minute for',
      'Tabata',
      'tabatas',
      'on',
      'off',
      'rounds',
      'min',
      'sec',
      's',
      'cap',
      'for time',
      'mile',
      'm',
      '×',
      'x',
      ':',
      '/',
      'Rest',
    );
    const text = fc
      .array(
        fc.oneof(
          words,
          fc.integer({ min: 0, max: 1e9 }).map(String),
          fc.constantFrom('0', '00', '99999999'),
        ),
        { maxLength: 10 },
      )
      .map(a => a.join(' '));
    fc.assert(
      fc.property(text, fc.option(fc.oneof(text, anyText)), (t, rest) => {
        const c = f.detectTimer(t, { rest, rounds: undefined });
        if (!c) return true;
        const segs = f.buildSegs(c);
        return (
          segs.length <= 10000 && segs.every(s => s.d == null || (Number.isFinite(s.d) && s.d >= 0))
        );
      }),
      opts,
    );
  });
});

describe('workout timer setups', () => {
  test('cleanCfg: any setup (saved, imported or typed) becomes null or a bounded setup; idempotent; ≤ 10,000 segments', () => {
    const field = fc.oneof(advNumber, advString, fc.constantFrom(null, undefined, true, [], {}));
    const cfg = fc.record(
      {
        mode: fc.oneof(fc.constantFrom('down', 'up', 'every', 'int', 'laps'), advString),
        secs: field,
        cap: field,
        every: field,
        work: field,
        rest: field,
        between: field,
        rounds: field,
        sets: field,
        reps: field,
        label: fc.oneof(advString, field),
      },
      { requiredKeys: ['mode'] },
    );
    fc.assert(
      fc.property(cfg, c => {
        const a = f.cleanCfg(c);
        if (a === null) return true;
        const b = f.cleanCfg(JSON.parse(JSON.stringify(a)));
        if (JSON.stringify(a) !== JSON.stringify(b)) return false;
        const segs = f.buildSegs(a);
        return (
          segs.length <= 10000 &&
          segs.every(s => s.d == null || (Number.isFinite(s.d) && s.d >= 0 && s.d <= 86400))
        );
      }),
      opts,
    );
  });
});

describe('weights, units and 1RM', () => {
  test('fromW / showW: "" or a finite numeric string, in both unit systems', () => {
    fc.assert(
      fc.property(fc.oneof(anyText, anyNum), fc.constantFrom('lb', 'kg'), (x, u) => {
        f.setUnits(u);
        const a = f.fromW(x),
          b = f.showW(x);
        return [a, b].every(
          v => v === '' || (typeof v === 'string' && Number.isFinite(+v) && v === String(+v)),
        );
      }),
      opts,
    );
    f.setUnits('lb');
  });
  test('kg round trip: showW(fromW(kg)) stays within 0.01 kg for every loggable weight', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 907, noNaN: true }), kg => {
        f.setUnits('kg');
        const back = +f.showW(f.fromW(kg));
        return Math.abs(back - kg) <= 0.0101;
      }),
      opts,
    );
    f.setUnits('lb');
  });
  test('e1rm: finite and ≥ 0 for any input; equals w for a single; grows with weight for 1–12 reps', () => {
    fc.assert(
      fc.property(anyNum, anyNum, (w, r) => {
        const e = f.e1rm(w, r);
        return Number.isFinite(e) && e >= 0;
      }),
      opts,
    );
    fc.assert(
      fc.property(
        fc.double({ min: 0.5, max: 2000, noNaN: true }),
        fc.double({ min: 0.5, max: 2000, noNaN: true }),
        fc.integer({ min: 1, max: 12 }),
        (a, b, r) => {
          if (r === 1 && f.e1rm(a, 1) !== a) return false;
          return a <= b ? f.e1rm(a, r) <= f.e1rm(b, r) : f.e1rm(a, r) >= f.e1rm(b, r);
        },
      ),
      opts,
    );
  });
  test('roundLoad / fmtLoad: finite plate-friendly loads for every finite weight', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 5000, noNaN: true }),
        fc.constantFrom('lb', 'kg'),
        (lb, u) => {
          f.setUnits(u);
          const r = f.roundLoad(lb);
          const step = u === 'kg' ? 2.5 : 5;
          return (
            Number.isFinite(r) &&
            Math.abs(r / step - Math.round(r / step)) < 1e-9 &&
            !/NaN|Infinity/.test(f.fmtLoad(lb))
          );
        },
      ),
      opts,
    );
    f.setUnits('lb');
  });
  test('fmtVal: never shows NaN / Infinity / undefined for any finite test value', () => {
    const types = Object.keys(f.TESTS);
    fc.assert(
      fc.property(
        fc.constantFrom(...types),
        fc.oneof(fc.double({ min: -1e6, max: 1e6, noNaN: true }), fc.integer()),
        fc.constantFrom('lb', 'kg'),
        (t, v, u) => {
          f.setUnits(u);
          return !/NaN|Infinity|undefined/.test(f.fmtVal(t, v));
        },
      ),
      opts,
    );
    f.setUnits('lb');
  });
});

describe('scoring and totals', () => {
  test('cbScore: total is a whole number 0–36 and every event scores null or 0–6, for any typed fields', () => {
    const field = fc.oneof(anyText, fc.constantFrom('', '3:10', '18', '-5', '1e9'));
    fc.assert(
      fc.property(
        fc.record({
          r1: field,
          r2: field,
          dl: field,
          carry: field,
          pp: field,
          gu: field,
          pu: field,
        }),
        fc.constantFrom('M', 'F'),
        (fields, br) => {
          const { p, tot } = f.cbScore(fields, br);
          return (
            Number.isInteger(tot) &&
            tot >= 0 &&
            tot <= 36 &&
            Object.values(p).every(x => x === null || (Number.isInteger(x) && x >= 0 && x <= 6))
          );
        },
      ),
      opts,
    );
  });
  test('cleanSet: weight, reps and time always end up blank or inside the typing limits', () => {
    const v = fc.oneof(anyText, anyNum, fc.constantFrom(null, undefined, true, false, [], {}, [5]));
    fc.assert(
      fc.property(fc.record({ w: v, r: v, t: v, ok: fc.anything() }, { requiredKeys: [] }), x => {
        const o = f.cleanSet(x);
        const ok = (val, hi) =>
          val === '' || val == null || (Number.isFinite(+val) && +val >= 0 && +val <= hi);
        return ok(o.w, 2000) && ok(o.r, 1000) && ok(o.t, 14400);
      }),
      opts,
    );
  });
  test('cleanMeal: a kept meal is four numbers, each null or finite and ≥ 0 (v1.8.0)', () => {
    const any = fc.oneof(
      fc.double(),
      fc.constant(null),
      fc.string(),
      fc.constant(Infinity),
      fc.integer(),
    );
    fc.assert(
      fc.property(fc.array(fc.array(any, { maxLength: 6 }), { maxLength: 40 }), rows => {
        return rows
          .map(f.cleanMeal)
          .filter(Boolean)
          .every(t => t.length === 4 && t.every(x => x === null || (Number.isFinite(x) && x >= 0)));
      }),
      opts,
    );
  });
  test('whtr and jumpTarget: never NaN, a ratio cut to 2 decimals, a jump target a half inch at most above the standard', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.double(), fc.string(), fc.constant(null)),
        fc.oneof(fc.double(), fc.string(), fc.constant(null)),
        (w, h) => {
          const r = f.whtr(w, h);
          return (
            r === null ||
            (Number.isFinite(r) && r > 0 && r < 2 && Math.abs(r * 100 - Math.round(r * 100)) < 1e-6)
          );
        },
      ),
      opts,
    );
    fc.assert(
      fc.property(
        fc.double({ min: 48, max: 96, noNaN: true }),
        fc.constantFrom(1.05, 1.2, 1.25, 1.3, 1.4, 1.5),
        (h, m) => {
          const t = f.jumpTarget(m, h);
          return (
            Number.isFinite(t) &&
            t * 2 === Math.round(t * 2) &&
            t >= m * h - 1e-6 &&
            t - m * h < 0.5
          );
        },
      ),
      opts,
    );
  });
  test('esc: output never contains a raw < > " \' and decodes back to the input', () => {
    const decode = s =>
      s.replace(
        /&lt;|&gt;|&quot;|&#39;|&amp;/g,
        m => ({ '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' })[m],
      );
    fc.assert(
      fc.property(fc.oneof(advString, fc.string({ unit: 'binary' })), s => {
        const e = f.esc(s);
        return !/[<>"']/.test(e) && decode(e) === s;
      }),
      opts,
    );
  });
});
