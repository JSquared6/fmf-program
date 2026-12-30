require('./notip');
// Monte Carlo stress test for the FMF Program app.
// Each run: a random phone, random start state, then a long random sequence of real user actions.
// After every action the app must pass the invariants. Every failure is logged with its seed and the last actions.
// Usage: node monte-carlo.js <runs> <actionsPerRun> <parallel> <outFile>
const { chromium, devices } = require('playwright');
const fs = require('fs');
const RUNS = +process.argv[2] || 60,
  STEPS = +process.argv[3] || 60,
  PAR = +process.argv[4] || 6,
  OUT = process.argv[5] || 'mc-results.json';
const URL = 'http://localhost:8765/';
const DEVICES = [
  'iPhone SE',
  'iPhone 13',
  'iPhone 15 Pro Max',
  'Pixel 7',
  'Galaxy S9+',
  'iPad Mini',
  'iPhone 13 landscape',
  'Pixel 7 landscape',
  'FOLD',
];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const stats = {
  runs: 0,
  actions: 0,
  reloads: 0,
  offline: 0,
  byAction: {},
  failures: [],
  devices: {},
};

async function oneRun(browser, seed) {
  const R = rng(seed),
    pick = a => a[Math.floor(R() * a.length)],
    chance = p => R() < p,
    int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const dev = pick(DEVICES);
  const opts =
    dev === 'FOLD'
      ? {
          viewport: { width: 280, height: 653 },
          deviceScaleFactor: 3,
          isMobile: true,
          hasTouch: true,
        }
      : { ...devices[dev] };
  const ctx = await browser.newContext({
    ...opts,
    colorScheme: chance(0.7) ? 'dark' : 'light',
    acceptDownloads: true,
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e =>
    errs.push(
      e.message +
        ' @ ' +
        String(e.stack || '')
          .split('\n')
          .slice(1, 3)
          .join(' ')
          .replace(/http:\/\/localhost:8765\//g, ''),
    ),
  );
  const trace = [];
  let offline = false;
  const fail = async (why, extra) => {
    let shot = null;
    try {
      shot = `mc-fail-${seed}-${stats.failures.length}.png`;
      await p.screenshot({ path: shot });
    } catch (e) {
      shot = null;
    }
    stats.failures.push({
      seed,
      device: dev,
      why,
      extra: extra || '',
      hash: await p.evaluate(() => location.hash).catch(() => '?'),
      last: trace.slice(-8),
      shot,
    });
  };
  const val = () =>
    pick([
      '',
      '0',
      '5',
      '8',
      '12',
      '45',
      '135',
      '185.5',
      '2.5',
      '315',
      '-20',
      '99999',
      '1e3',
      'abc',
      '3:30',
      '130',
      ' 7 ',
      '0.0001',
    ]);
  const nav = h =>
    p.evaluate(h => {
      location.hash = h;
    }, h);
  const click = async sel => {
    const els = await p.$$(sel);
    const vis = [];
    for (const e of els) if (await e.isVisible().catch(() => false)) vis.push(e);
    if (!vis.length) return false;
    await pick(vis)
      .click({ timeout: 1500 })
      .catch(() => {});
    return true;
  };

  const ACTIONS = {
    navTab: async () =>
      nav(
        pick([
          '#train',
          '#food',
          '#combine',
          '#tests',
          '#more',
          '#settings',
          '#my',
          '#ex',
          '#glossary',
          '#flows',
          '#info/tests',
          '#info/subs',
          '#info/nutrition',
          '#lib/gut',
          '#lib/hotel',
          '#lib/wod',
        ]),
      ),
    badLink: async () =>
      nav(
        pick([
          '#s/zzz',
          '#my/run/nope',
          '#lib/gut/99/1',
          '#lib/x',
          '#food/garbage',
          '#train/c9',
          '#%E0%A4%A',
          '#s/',
          '#my/edit/',
          '#info/../../',
        ]),
      ),
    openSession: async () => {
      const ids = await p.evaluate(() => Object.keys(SESS));
      await nav('#s/' + pick(ids));
    },
    pickupOpen: async () => {
      await nav('#train');
      await p.waitForTimeout(60);
      await click('.pickup a.btn');
    },
    cycleTab: async () => {
      await nav('#map');
      await p.waitForTimeout(60);
      await click('.cyc');
    },
    gridSession: async () => {
      await nav('#map');
      await p.waitForTimeout(60);
      await click('.sess');
    },
    toggleLog: async () => click('.blk-h[data-open]'), // v1.9.0: fold or open a block
    typeSet: async () => {
      const f = pick(['w', 'r', 't']);
      const els = await p.$$(`.logwrap:not([hidden]) [data-f=${f}]`);
      if (els.length)
        await pick(els)
          .fill(val())
          .catch(() => {});
    },
    checkSet: async () => click('.logwrap:not([hidden]) .chk'),
    complete: async () => {
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      await click('#early');
      await click('#finishNow');
      await p.keyboard.press('Escape');
    },
    resetSession: async () => {
      await click('#undo');
      await click('#undo');
    },
    resetCycle: async () => {
      await nav('#map');
      await p.waitForTimeout(60);
      if (await click('#resetTrack')) await click('#resetTrack');
    },
    nextPrev: async () => click('.s-nav a'),
    restButtons: async () => click('#restBar button'),
    toggles: async () => click('#awake, #autorest'),
    howTo: async () => {
      if (await click('.ex-link')) await p.keyboard.press('Escape');
    },
    notes: async () => {
      const n = await p.$('#sNotes, #runNotes');
      if (n)
        await n
          .fill(pick(['', 'felt strong', '💪 heavy day', '<b>x</b>', 'a'.repeat(300)]))
          .catch(() => {});
    },
    food: async () => {
      await nav('#food');
      await p.waitForTimeout(60);
      for (const k of ['cal', 'p', 'c', 'f'])
        if (chance(0.5)) await p.fill('#f_' + k, val()).catch(() => {});
      if (chance(0.3)) await p.fill('#fL', pick(['Lunch', '', '🍗']));
      await click('#fAdd button');
    },
    foodDelete: async () => {
      await nav('#food');
      await p.waitForTimeout(60);
      if (await click('[data-delf]')) await click('[data-delf]');
    },
    weighIn: async () => {
      await nav('#food');
      await p.waitForTimeout(60);
      if (chance(0.6)) await p.fill('#bW', val()).catch(() => {});
      if (chance(0.6)) await p.fill('#bWa', val()).catch(() => {});
      await click('#bAdd button');
    },
    foodDay: async () =>
      nav(
        '#food/2026-' +
          String(int(1, 12)).padStart(2, '0') +
          '-' +
          String(int(1, 28)).padStart(2, '0'),
      ),
    logTest: async () => {
      await nav('#progress/tests');
      await p.waitForTimeout(60);
      await click('#tAddBtn');
      await p.waitForTimeout(60);
      const opts = await p.$$eval('#tType option', o => o.map(x => x.value));
      if (!opts.length) return;
      await p.selectOption('#tType', pick(opts)).catch(() => {});
      await p.fill('#tVal', val()).catch(() => {});
      if (chance(0.3)) await p.check('#tSet3').catch(() => {});
      await click('#tForm button.primary');
      await p.keyboard.press('Escape');
    },
    goals: async () => {
      await nav('#progress');
      await p.waitForTimeout(60);
      const g = await p.$$('[data-g]');
      if (g.length)
        await pick(g)
          .fill(val())
          .catch(() => {});
    },
    progress: async () => {
      await nav('#progress/prs');
      await p.waitForTimeout(60);
      if (await click('[data-prog]')) await p.keyboard.press('Escape');
    },
    liftForm: async () => {
      await nav('#progress/prs');
      await p.waitForTimeout(60);
      await click('#logLift');
      await p.waitForTimeout(60);
      await p
        .fill('#xName', pick(['Bench Press', 'Back Squat', 'Made Up Lift', '']))
        .catch(() => {});
      const ins = await p.$$('#xSets input');
      for (const i of ins) if (chance(0.6)) await i.fill(val()).catch(() => {});
      await click('#xForm button.primary');
      await p.keyboard.press('Escape');
    },
    combine: async () => {
      await nav('#combine');
      await p.waitForTimeout(60);
      const f = await p.$$('[data-cb]');
      for (const i of f)
        if (chance(0.4)) await i.fill(pick([val(), '3:20', '2:05', '25'])).catch(() => {});
      if (chance(0.3)) await click('#clkStart');
      if (chance(0.4)) await click('#cbSave');
      if (chance(0.2)) await click('.seg button');
    },
    combineReset: async () => {
      await nav('#combine');
      await p.waitForTimeout(60);
      await click('#clkReset');
      await click('#clkReset');
    },
    settings: async () => {
      await nav('#settings');
      await p.waitForTimeout(60);
      await click(pick(['#setU button', '#setBr button', '#setTheme button']));
    },
    units: async () =>
      p.evaluate(
        u => {
          state.settings.units = u;
          save();
          render();
        },
        pick(['lb', 'kg']),
      ),
    builder: async () => {
      await nav('#my/edit/new');
      await p.waitForTimeout(80);
      await p.fill('#rName', pick(['Upper', '', 'Leg Day 🔥', 'x'.repeat(70)])).catch(() => {});
      const n = int(0, 3);
      for (let i = 0; i < n; i++) await click('#rAdd');
      const names = await p.$$('#rItems input[data-k=name]');
      for (const x of names)
        await x
          .fill(pick(['Bench Press', 'Hammer Curl', 'Strict Pull-Up', 'Back Squat', '']))
          .catch(() => {});
      const sets = await p.$$('#rItems input[data-k=sets]');
      for (const x of sets)
        if (chance(0.4)) await x.fill(pick(['0', '3', '12', '-1', ''])).catch(() => {});
      if (chance(0.4)) await click('#rItems [data-mv]');
      if (chance(0.2)) await click('#rItems [data-rm]');
      await click('#rForm button.primary');
    },
    runWorkout: async () => {
      const ids = await p.evaluate(() => state.routines.map(r => r.id));
      if (!ids.length) return;
      await nav('#my/run/' + pick(ids));
      await p.waitForTimeout(80);
      for (let i = 0; i < int(1, 4); i++) {
        const w = await p.$$('.logwrap:not([hidden]) [data-f=w]');
        if (w.length)
          await pick(w)
            .fill(val())
            .catch(() => {});
        await click('.logwrap:not([hidden]) .chk');
      }
      if (chance(0.4)) {
        await p.evaluate(() => document.activeElement && document.activeElement.blur());
        await click('#runDone');
      }
    },
    deleteWorkout: async () => {
      const ids = await p.evaluate(() => state.routines.map(r => r.id));
      if (!ids.length) return;
      await nav('#my/edit/' + pick(ids));
      await p.waitForTimeout(80);
      await click('#rDel');
      await click('#rDel');
    },
    library: async () => {
      const k = pick(['gut', 'hotel', 'wod']);
      await nav('#lib/' + k);
      await p.waitForTimeout(60);
      if (await click('#view a.li')) {
        await p.waitForTimeout(60);
        if (chance(0.5)) await click('#libDone');
      }
    },
    exFilter: async () => {
      await nav('#ex');
      await p.waitForTimeout(60);
      for (let i = 0; i < int(0, 3); i++) await click('.chip');
      if (chance(0.5))
        await p.fill('#exQ', pick(['squat', 'zzz', '', 'kettle', 'PULL'])).catch(() => {});
      if (chance(0.3)) {
        if (await click('#exList .li:not([hidden])')) await p.keyboard.press('Escape');
      }
    },
    glossary: async () => {
      await nav('#glossary');
      await p.waitForTimeout(60);
      await p.fill('#gQ', pick(['pace', 'zz', '', 'G'])).catch(() => {});
    },
    share: async () => {
      await nav('#train');
      await p.waitForTimeout(60);
      await click('#shareBtn');
      await p.waitForTimeout(80);
      await p.keyboard.press('Escape');
    },
    restartAll: async () => {
      await nav('#settings');
      await p.waitForTimeout(60);
      await click('#clrDone');
      await click('#clrDone');
    },
    sample: async () => {
      if (await p.evaluate(() => !!document.querySelector('#wSample'))) await click('#wSample');
      else if (chance(0.3)) {
        await nav('#settings');
        await p.waitForTimeout(60);
        if (await click('#clrSample')) await click('#clrSample');
      }
    },
    welcome: async () => {
      if (await p.$('#wStart')) await click('#wStart .li');
    },
    importBad: async () => {
      await nav('#settings');
      await p.waitForTimeout(60);
      const f = `mc-bad-${seed}.json`;
      fs.writeFileSync(
        f,
        pick([
          '{',
          'null',
          '[]',
          '{"data":{"done":"x","tests":5}}',
          JSON.stringify({
            data: {
              done: { 'c1-0-0': '2026-01-01' },
              tests: [
                { type: 'squat', value: 'NaN' },
                { type: 'bench', value: 225, date: '2026-01-01', id: 'q' },
              ],
              logs: 'bad',
              food: [{ date: '2026-01-01', cal: -5, p: 'x' }],
              body: [{ date: '2026-01-01', bw: -1 }],
              settings: { units: 'stone' },
              routines: [{ id: 'r', items: 'no' }],
            },
          }),
        ]),
      );
      await p.setInputFiles('#impFile', f).catch(() => {});
      await p.waitForTimeout(150);
      fs.unlinkSync(f);
    },
    exportImport: async () => {
      await nav('#settings');
      await p.waitForTimeout(60);
      const [dl] = await Promise.all([
        p.waitForEvent('download', { timeout: 3000 }).catch(() => null),
        p.click('#exp').catch(() => {}),
      ]);
      if (!dl) return;
      const path = await dl.path();
      const before = await p.evaluate(() =>
        JSON.stringify([
          Object.keys(state.done).length,
          state.tests.length,
          state.food.length,
          state.body.length,
          state.routines.length,
        ]),
      );
      await p.setInputFiles('#impFile', path).catch(() => {});
      await p.waitForTimeout(250);
      const after = await p.evaluate(() =>
        JSON.stringify([
          Object.keys(state.done).length,
          state.tests.length,
          state.food.length,
          state.body.length,
          state.routines.length,
        ]),
      );
      if (before !== after)
        await fail('Export then import changed the data', before + ' → ' + after);
    },
    timerOpen: async () => {
      await p.keyboard.press('Escape');
      await click('#view [data-timer]');
    },
    timerCtl: async () => {
      for (let i = 0; i < int(1, 4); i++)
        await click(
          pick([
            '#btPlay',
            '#btPlay',
            '#btLap',
            '#btSkip',
            '#btReset',
            '#btEnd',
            '#btEnd',
            '#sheet [data-mode]',
          ]),
        );
      if (chance(0.5)) await p.keyboard.press('Escape');
    },
    timerFast: async () =>
      p.evaluate(
        s => {
          if (state.bt && state.bt.segStart) {
            state.bt.segStart -= s * 1000;
          }
        },
        pick([5, 30, 90, 600, 3600]),
      ),
    holdTimer: async () => {
      await click('.logwrap:not([hidden]) .hold-btn');
    },
    timerBar: async () => {
      await click('#btBar');
      if (chance(0.5)) await p.keyboard.press('Escape');
    },
    tip: async () => {
      await nav('#more');
      await p.waitForTimeout(60);
      if (await click('#mTip')) await click('#tipOk');
    },
    // Back only inside the app; at the first screen a real phone would leave the app, which isn't a bug
    back: async () => {
      const n = await p.evaluate(() => history.length);
      if (n > 2) {
        await p.goBack().catch(() => {});
        if (!p.url().startsWith(URL)) await p.goForward().catch(() => {});
      }
    },
    rotate: async () => {
      const v = p.viewportSize();
      await p.setViewportSize({ width: v.height, height: v.width });
    },
    offline: async () => {
      offline = !offline;
      stats.offline++;
      await ctx.setOffline(offline);
    },
    reload: async () => {
      stats.reloads++;
      const snap = () =>
        p.evaluate(() => {
          flush();
          return JSON.stringify({
            d: state.done,
            l: state.logs,
            t: state.tests.length,
            f: state.food.length,
            b: state.body.length,
            r: state.routines.length,
            u: state.settings.units,
            c: state.combine.length,
            timer: state.timer && state.timer.end,
          });
        });
      const before = await snap();
      await p.reload().catch(() => {});
      await p.waitForTimeout(400);
      const after = await p
        .evaluate(() =>
          JSON.stringify({
            d: state.done,
            l: state.logs,
            t: state.tests.length,
            f: state.food.length,
            b: state.body.length,
            r: state.routines.length,
            u: state.settings.units,
            c: state.combine.length,
            timer: state.timer && state.timer.end,
          }),
        )
        .catch(() => 'ERR');
      const strip = s => {
        try {
          const o = JSON.parse(s);
          if (o.timer && o.timer < Date.now()) o.timer = null;
          return JSON.stringify(o);
        } catch (e) {
          return s;
        }
      };
      if (strip(before) !== strip(after))
        await fail(
          'Data changed across a reload',
          before.slice(0, 200) + ' ⇢ ' + after.slice(0, 200),
        );
    },
  };
  const W = {
    timerOpen: 5,
    timerCtl: 6,
    timerFast: 3,
    holdTimer: 3,
    timerBar: 2,
    tip: 1,
    navTab: 8,
    badLink: 2,
    openSession: 8,
    pickupOpen: 3,
    cycleTab: 3,
    gridSession: 4,
    toggleLog: 8,
    typeSet: 14,
    checkSet: 12,
    complete: 4,
    resetSession: 2,
    resetCycle: 1,
    nextPrev: 3,
    restButtons: 3,
    toggles: 1,
    howTo: 2,
    notes: 2,
    food: 5,
    foodDelete: 1,
    weighIn: 3,
    foodDay: 1,
    logTest: 4,
    goals: 2,
    progress: 2,
    liftForm: 2,
    combine: 4,
    combineReset: 1,
    settings: 2,
    units: 2,
    builder: 2,
    runWorkout: 3,
    deleteWorkout: 1,
    library: 3,
    exFilter: 2,
    glossary: 1,
    share: 1,
    restartAll: 1,
    sample: 2,
    welcome: 2,
    importBad: 1,
    exportImport: 1,
    back: 3,
    rotate: 2,
    offline: 2,
    reload: 4,
  };
  const bag = Object.entries(W).flatMap(([k, n]) => Array(n).fill(k));

  try {
    await p.goto(URL);
    await p.waitForTimeout(2300);
    if (offline) await ctx.setOffline(true);
    for (let i = 0; i < STEPS; i++) {
      const a = pick(bag);
      trace.push(a);
      stats.byAction[a] = (stats.byAction[a] || 0) + 1;
      stats.actions++;
      const before = errs.length;
      try {
        await Promise.race([
          ACTIONS[a](),
          new Promise((_, rej) => setTimeout(() => rej(new Error('action timed out')), 15000)),
        ]);
      } catch (e) {
        if (!/Target closed|timed out/.test(e.message))
          await fail('Action threw', a + ': ' + e.message.slice(0, 160));
      }
      await p.waitForTimeout(int(20, 120));
      if (errs.length > before)
        await fail('Script error', errs.slice(before).join(' | ').slice(0, 300));
      const inv = await p
        .evaluate(() => {
          const out = [];
          const v = document.querySelector('#view');
          if (!v) return ['no #view'];
          const txt = v.innerText || '';
          const bad = txt.match(/\b(NaN|undefined|Infinity)\b|\[object |null lb|null kg/);
          if (bad)
            out.push(
              'Bad text on screen: "' +
                bad[0] +
                '" near "' +
                txt.slice(Math.max(0, bad.index - 40), bad.index + 20).replace(/\s+/g, ' ') +
                '"',
            );
          const W = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > W + 1) out.push('Page scrolls sideways');
          const walk = (o, path) => {
            if (typeof o === 'number' && !isFinite(o))
              out.push('Non-finite number in data at ' + path);
            else if (o && typeof o === 'object') for (const k in o) walk(o[k], path + '.' + k);
          };
          walk(state, 'S');
          try {
            const h = hydrate(JSON.parse(JSON.stringify(state)));
            if (
              Object.keys(h.done).length !== Object.keys(state.done).length ||
              h.tests.length !== state.tests.length
            )
              out.push('Data does not survive a save/load round trip');
          } catch (e) {
            out.push('hydrate threw: ' + e.message);
          }
          if (!document.querySelector('.tabbar')) out.push('Tab bar missing');
          return out;
        })
        .catch(e => ['evaluate failed: ' + e.message.slice(0, 80)]);
      for (const x of inv) await fail(x);
    }
  } catch (e) {
    await fail('Run crashed', e.message.slice(0, 200));
  }
  stats.runs++;
  stats.devices[dev] = (stats.devices[dev] || 0) + 1;
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const BASE = +process.argv[6] || 1000;
  const seeds = Array.from({ length: RUNS }, (_, i) => BASE + i * 7919);
  let next = 0;
  const t0 = Date.now();
  await Promise.all(
    Array.from({ length: PAR }, async () => {
      while (next < seeds.length) {
        const s = seeds[next++];
        await oneRun(browser, s);
        if (stats.runs % 10 === 0)
          console.log(
            `${stats.runs}/${RUNS} runs, ${stats.actions} actions, ${stats.failures.length} failures, ${Math.round((Date.now() - t0) / 1000)} s`,
          );
      }
    }),
  );
  await browser.close();
  stats.seconds = Math.round((Date.now() - t0) / 1000);
  // collapse duplicate failures
  const groups = {};
  stats.failures.forEach(f => {
    const k = f.why + ' | ' + String(f.extra).replace(/\d+/g, '#').slice(0, 120);
    (groups[k] = groups[k] || []).push(f);
  });
  stats.groups = Object.entries(groups).map(([k, v]) => ({
    kind: k,
    count: v.length,
    example: v[0],
  }));
  fs.writeFileSync(OUT, JSON.stringify(stats, null, 1));
  console.log(
    `DONE ${stats.runs} runs · ${stats.actions} actions · ${stats.reloads} reloads · ${stats.failures.length} failures in ${stats.groups.length} kinds · ${stats.seconds} s`,
  );
  stats.groups.forEach(g =>
    console.log(
      `  ${g.count}× ${g.kind}\n     e.g. seed ${g.example.seed} ${g.example.device} ${g.example.hash} after [${g.example.last.join(', ')}]`,
    ),
  );
})();
