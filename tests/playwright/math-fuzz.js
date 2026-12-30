require('./notip');
// Randomized property tests for the app's math and data handling. Runs inside the real app page,
// so it tests the shipped code. Each property runs thousands of random cases.
// Usage: node math-fuzz.js [casesPerProperty]
const { chromium } = require('playwright');
const N = +process.argv[2] || 5000;
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext()).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(2300);
  const res = await p
    .evaluate(N => {
      let s = 12345;
      const R = () => {
        s = (s * 1103515245 + 12345) % 2147483648;
        return s / 2147483648;
      };
      const int = (a, b) => a + Math.floor(R() * (b - a + 1)),
        pick = a => a[Math.floor(R() * a.length)];
      const out = [];
      const prop = (name, fn) => {
        let fails = 0,
          ex = null;
        for (let i = 0; i < N; i++) {
          try {
            const r = fn(i);
            if (r !== true) {
              fails++;
              ex = ex || r;
            }
          } catch (e) {
            fails++;
            ex = ex || 'threw: ' + e.message;
          }
        }
        out.push({ name, cases: N, fails, ex });
      };
      const keep = JSON.stringify(state);
      const fresh = () => {
        state = hydrate(JSON.parse(keep));
      };

      prop('r5 rounds to the nearest 5 and is within 2.5', () => {
        const x = R() * 1000;
        const y = roundTo5(x);
        return (y % 5 === 0 && Math.abs(y - x) <= 2.5) || `${x}→${y}`;
      });
      prop('kg loads round to 2.5 kg and stay within 1.25 kg', () => {
        state.settings.units = 'kg';
        const lb = R() * 800;
        const y = roundLoad(lb);
        const ok =
          Math.abs(y / 2.5 - Math.round(y / 2.5)) < 1e-9 &&
          Math.abs(y - lb * KG_PER_LB) <= 1.25 + 1e-9;
        state.settings.units = 'lb';
        return ok || `${lb}→${y}`;
      });
      prop('lb ↔ kg entry round-trips to 0.01', () => {
        state.settings.units = 'kg';
        const kg = +(R() * 300).toFixed(2);
        const lb = fromW(kg);
        const back = +showW(lb);
        state.settings.units = 'lb';
        return Math.abs(back - kg) <= 0.011 || `${kg}kg→${lb}lb→${back}`;
      });
      prop('e1RM: never NaN, 0 for 0 reps or 0 weight, never below the weight lifted', () => {
        const w = pick([0, R() * 600, 2.5, 1e6]),
          r = pick([0, int(1, 30), -1, 0.5]);
        const e = e1rm(w, r);
        if (!isFinite(e)) return 'NaN ' + w + 'x' + r;
        if ((w <= 0 || r < 1) && e !== 0) return `${w}x${r}→${e}`;
        if (e && e < w) return `below weight ${w}x${r}→${e}`;
        return true;
      });
      prop('e1RM rises with reps at a fixed weight (1–12)', () => {
        const w = 50 + R() * 400,
          r = int(1, 11);
        return e1rm(w, r + 1) > e1rm(w, r) || `${w} ${r}`;
      });
      prop('parseTime: m:ss and digit forms are right; junk is NaN or null, never a crash', () => {
        const m = int(0, 99),
          sec = int(0, 59);
        const a = parseTime(`${m}:${String(sec).padStart(2, '0')}`);
        if (a !== m * 60 + sec) return `${m}:${sec}→${a}`;
        const junk = parseTime(pick(['abc', '1:2:3', '', '  ', '-5', '::', '9x']));
        return junk == null || Number.isNaN(junk) || 'junk parsed to ' + junk;
      });
      prop('Time box: bare numbers are seconds, 3–4 digits are m:ss', () => {
        const n = int(1, 59);
        const a = parseTime(String(n), true);
        const m = int(1, 9),
          sx = int(0, 59);
        const b2 = parseTime(`${m}${String(sx).padStart(2, '0')}`, true);
        return (a === n && b2 === m * 60 + sx) || `${n}→${a}, ${m}${sx}→${b2}`;
      });
      prop('mmss never shows NaN or negative', () => {
        const v = pick([R() * 10000, -5, null, NaN, 0, 59.6]);
        const t = mmss(v);
        return !/NaN|-/.test(t) || `${v}→${t}`;
      });
      prop('Combine points are 0–6 and never drop as you do more reps', () => {
        const br = pick(['M', 'F']),
          k = pick(['dl', 'pp', 'gu', 'pu']);
        const r = int(0, 60);
        const a = cbPoints(k, r, br),
          b2 = cbPoints(k, r + 1, br);
        return (a >= 0 && a <= 6 && b2 >= a) || `${k} ${r}:${a} ${r + 1}:${b2}`;
      });
      prop('Combine points never drop as you get faster', () => {
        const br = pick(['M', 'F']),
          k = pick(['run', 'carry']);
        const t = int(30, 900);
        const a = cbPoints(k, t, br),
          b2 = cbPoints(k, t - 1, br);
        return (b2 >= a && a >= 0 && a <= 6) || `${k} ${t}:${a} ${t - 1}:${b2}`;
      });
      prop('Combine total is 0–36 for any input, never NaN', () => {
        const f = {
          r1: pick(['3:20', '', 'x', '9:59', '-1']),
          r2: pick(['3:30', '', '0:01']),
          dl: pick(['', '-3', '25', 'abc', '1000']),
          carry: pick(['2:00', '', '99']),
          pp: pick(['', '12', '-1']),
          gu: pick(['20', '']),
          pu: pick(['3', '', '100']),
        };
        const { tot } = cbScore(f, pick(['M', 'F']));
        return (Number.isFinite(tot) && tot >= 0 && tot <= 36) || JSON.stringify(f) + '→' + tot;
      });
      prop(
        'Load rules: every "% of 1RM" result is a multiple of 5 lb and close to the math',
        () => {
          fresh();
          state.tests.push({
            id: 'z',
            ts: 9e15,
            type: 'squat',
            date: '2099-01-01',
            value: int(95, 700),
          });
          const pc = int(30, 100);
          const html = annotate(`${pc}% of 1RM`, { missing: new Set(), wi: 0, lift: 'squat' });
          const m = html.match(/→ ([\d.]+) lb/);
          if (!m) return 'no number: ' + html;
          const want = (oneRM('squat') * pc) / 100;
          return (
            (+m[1] % 5 === 0 && Math.abs(+m[1] - want) <= 2.5) ||
            `${pc}% of ${oneRM('squat')} → ${m[1]}`
          );
        },
      );
      prop('Load rules with no data leave the rule text and add no number', () => {
        fresh();
        state.tests = [];
        state.goals = { squat: '', hex: '', bench: '' };
        state.body = [];
        state.combine = [];
        const ctx = {
          missing: new Set(),
          wi: int(0, 6),
          lift: pick(['squat', 'bench', 'hex', null]),
        };
        const txt = pick([
          '75% of 1RM',
          '65 / 75 / 82% of Ladder Max',
          '86% of G',
          '40% of your Combine pull-up max (round up)',
          '50% BW M / 35% BW F',
          '800m pace',
          'Combine pace',
          'ruck interval pace',
        ]);
        const h = annotate(txt, ctx);
        return (!h.includes('calc') && h.includes(esc(txt).slice(0, 8))) || txt + ' → ' + h;
      });
      prop('Ladder loads climb week by week (weeks 1–6)', () => {
        fresh();
        state.goals.squat = String(int(150, 600));
        const w = int(0, 4);
        const g = k =>
          +annotate('90% of Ladder Max', { missing: new Set(), wi: k, lift: 'squat' }).match(
            /→ ([\d.]+)/,
          )[1];
        return g(w + 1) >= g(w) || `week ${w}`;
      });
      prop('Paces: 800m pace < 1-mile pace < current pace < threshold', () => {
        fresh();
        state.tests.push({
          id: 'p',
          ts: 9e15,
          type: 'two',
          date: '2099-01-01',
          value: int(600, 1800),
        });
        const q = paces();
        return (
          (q.m800 < q.mile && q.mile < q.cur && q.cur < q.thrLo && q.thrLo < q.thrHi) ||
          JSON.stringify(q)
        );
      });
      prop('Ruck interval pace is never faster than 11:00/mile', () => {
        fresh();
        state.tests.push({
          id: 'k',
          ts: 9e15,
          type: 'ruck',
          date: '2099-01-01',
          value: int(1800, 6000),
        });
        return ruckPace() >= 660 || ruckPace();
      });
      prop('PR check: never a PR with 0 reps; a heavier set with reps always is', () => {
        fresh();
        state.logs = {
          a: { _date: '2026-01-01', _names: { A: 'X' }, A: [{ w: '100', r: '5', ok: true }] },
        };
        state.extra = [];
        const w = 100 + int(1, 200) + (R() < 0.5 ? 0.5 : 0);
        const p0 = checkPR('X', w, 0, 'n', 'A', 0),
          p1 = checkPR('X', w, int(1, 10), 'n', 'A', 0);
        return (p0 === null && /New PR/.test(p1 || '')) || `${w}: ${p0} / ${p1}`;
      });
      prop('Fuel totals add only what was logged; blanks stay blank', () => {
        const es = Array.from({ length: int(0, 6) }, () => ({
          cal: pick([null, int(0, 1500)]),
          p: pick([null, int(0, 80)]),
          c: pick([null, int(0, 150)]),
          f: pick([null, int(0, 60)]),
        }));
        const t = dayTotals(es);
        for (const k of ['cal', 'p', 'c', 'f']) {
          const vals = es.map(e => e[k]).filter(v => v != null);
          const want = vals.length ? vals.reduce((a, b) => a + b, 0) : null;
          if (t[k] !== want) return `${k}: ${t[k]} vs ${want}`;
        }
        return true;
      });
      prop('hydrate never throws on random garbage and always returns a usable state', () => {
        const junk = () =>
          pick([
            null,
            undefined,
            0,
            -1,
            NaN,
            'x',
            '',
            [],
            {},
            [null],
            { a: 1 },
            true,
            1e309,
            '2026-13-45',
          ]);
        const d = {
          schemaVersion: pick([undefined, 0, 1, 2, 99, 'x']),
          v: pick([undefined, 1]),
          done: pick([junk(), { 'c1-0-0': '2026-01-01' }]),
          logs: pick([
            junk(),
            { a: [1, null] },
            { s: { _names: junk(), A: [null, { w: 'x' }, 5] } },
          ]),
          tests: pick([
            junk(),
            [
              junk(),
              { type: 'squat', value: junk() },
              { type: 'bench', value: 200, date: '2026-01-01' },
            ],
          ]),
          food: pick([junk(), [junk(), { date: '2026-01-01', cal: junk(), p: '5' }]]),
          body: pick([junk(), [{ date: '2026-01-01', bw: junk(), waist: 30 }]]),
          settings: pick([junk(), { units: junk(), bracket: 'F' }]),
          goals: junk(),
          routines: pick([
            junk(),
            [
              { id: 'r', items: junk() },
              { id: 'q', items: [{ name: 'A' }, null] },
            ],
          ]),
          runs: junk(),
          timer: pick([junk(), { end: 'soon' }, { end: Date.now() + 9999, total: 60 }]),
          clock: junk(),
          combine: junk(),
          extra: pick([junk(), [{ name: 'A', sets: junk() }]]),
        };
        const h = hydrate(d);
        const okShape =
          typeof h.done === 'object' &&
          Array.isArray(h.tests) &&
          Array.isArray(h.food) &&
          Array.isArray(h.routines) &&
          ['lb', 'kg'].includes(h.settings.units) &&
          h.schemaVersion === SCHEMA_VERSION &&
          h.clock &&
          typeof h.clock === 'object';
        if (!okShape) return 'bad shape: ' + JSON.stringify(h).slice(0, 120);
        const bad =
          h.tests.some(t => !isFinite(+t.value)) ||
          h.food.some(f => ['cal', 'p', 'c', 'f'].some(k => f[k] != null && !(f[k] >= 0)));
        if (bad) return 'bad values kept';
        // and the app's own math must not crash on it
        state = h;
        prTable();
        allSets();
        bodyweight();
        pullMax();
        paces();
        combinePace();
        ruckPace();
        Object.keys(TESTS).forEach(k => latest(k));
        return true;
      });
      prop('Migration from v1 keeps every done session, log, and test', () => {
        const n = int(0, 30);
        const done = {};
        for (let i = 0; i < n; i++) done['c1-0-' + i] = '2026-01-01';
        const d = {
          v: 1,
          done,
          logs: { a: { _date: '2026-01-01', _names: { A: 'B' }, A: [{ w: '1', r: '1' }] } },
          tests: [{ id: 't', type: 'squat', value: 300, date: '2026-01-01' }],
          settings: {},
        };
        const h = hydrate(d);
        return (
          (Object.keys(h.done).length === n &&
            h.logs.a &&
            h.tests.length === 1 &&
            h.schemaVersion === SCHEMA_VERSION &&
            h.settings.units === 'lb') ||
          'lost data'
        );
      });
      prop('Every view renders with random data and shows no NaN/undefined', () => {
        fresh();
        if (R() < 0.5) state = hydrate(buildSample());
        state.settings.units = pick(['lb', 'kg']);
        state.settings.bracket = pick(['M', 'F']);
        const ids = Object.keys(SESS);
        const v = pick([
          ['train', []],
          ['s', [pick(ids)]],
          ['food', []],
          ['combine', []],
          ['tests', []],
          ['more', []],
          ['settings', []],
          ['ex', []],
          ['lib', ['wod']],
          ['lib', ['gut', '0', '1']],
          ['glossary', []],
        ]);
        const html = {
          train: viewTrain,
          s: viewSession,
          food: viewFood,
          combine: viewCombine,
          tests: viewTests,
          more: viewMore,
          settings: viewSettings,
          ex: viewExercises,
          lib: viewLib,
          glossary: viewGlossary,
        }[v[0]](...v[1]);
        const d = document.createElement('div');
        d.innerHTML = html;
        const txt = d.textContent;
        const m = txt.match(/\b(NaN|undefined|Infinity)\b|\[object /);
        return !m || `${v[0]} ${v[1]}: ${txt.slice(Math.max(0, m.index - 40), m.index + 10)}`;
      });
      state = hydrate(JSON.parse(keep));
      return out;
    }, N)
    .catch(e => [{ name: 'harness', fails: 1, ex: e.message }]);
  let total = 0,
    bad = 0;
  res.forEach(r => {
    total += r.cases || 0;
    if (r.fails) bad++;
    console.log(
      `${r.fails ? 'FAIL' : 'PASS'}  ${r.name}  (${r.cases} cases${r.fails ? `, ${r.fails} failed, e.g. ${r.ex}` : ''})`,
    );
  });
  console.log(
    `\n${res.length} properties, ${total.toLocaleString()} random cases, ${bad} failing properties, script errors: ${errs.length ? errs.join(' | ') : 'none'}`,
  );
  await b.close();
})();
