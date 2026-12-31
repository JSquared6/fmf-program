#!/usr/bin/env node
/* FMF Program · browser chaos suite (real Chrome via playwright-core).
   Serves the app under /fmf-program/ like GitHub Pages, then on six screen sizes runs seeded random "monkey" chains:
   taps, typing (hostile text included), hostile links, back, reload, Escape, file imports.
   Fails on: console errors, uncaught errors, CSP violations, any script injection, broken text (NaN / undefined / Infinity / [object Object]),
   saved data that hydrate() would change, data that doesn't survive a reload, offline relaunch failing, or a crash under a full storage quota.

   node tests/suites/e2e-chaos/chaos.cjs [--chains 1020] [--steps 15] [--seed 1] [--chrome /usr/bin/google-chrome]
   Exit code 0 = all clean. A JSON report is written next to this file (report.json). */
'use strict';
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const { chromium } = require('../../playwright/browser');

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i > 0 ? process.argv[i + 1] : d;
};
const CHAINS = +arg('chains', 1020),
  STEPS = +arg('steps', 15),
  SEED = +arg('seed', 1),
  SELFTEST = process.argv.includes('--selftest');
const CHROME = arg('chrome', process.env.CHROME || '/usr/bin/google-chrome');
const APP = path.resolve(__dirname, '../../..');
const OUT = path.join(__dirname, 'report.json');

const DEVICES = [
  {
    name: 'iphone-se',
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  },
  {
    name: 'iphone-15',
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'light',
  },
  {
    name: 'pixel-7',
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.6,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  },
  { name: 'laptop-1366', viewport: { width: 1366, height: 768 }, colorScheme: 'light' },
  { name: 'display-1920', viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' },
  { name: 'tv-3840', viewport: { width: 3840, height: 2160 }, colorScheme: 'dark' },
];

/* ---------- static server, like GitHub Pages ---------- */
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.epub': 'application/epub+zip',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
};
function serve() {
  return new Promise(res => {
    const srv = http
      .createServer((q, r) => {
        const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
        if (!u.startsWith('/fmf-program/')) {
          r.writeHead(404);
          return r.end();
        }
        let f = path.join(APP, u.slice('/fmf-program/'.length) || 'index.html');
        if (!f.startsWith(APP)) {
          r.writeHead(403);
          return r.end();
        }
        if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
        if (!fs.existsSync(f)) {
          r.writeHead(404);
          return r.end();
        }
        r.writeHead(200, {
          'content-type': TYPES[path.extname(f)] || 'application/octet-stream',
          'cache-control': 'no-cache',
        });
        fs.createReadStream(f).pipe(r);
      })
      .listen(0, '127.0.0.1', () => res(srv));
  });
}

/* ---------- seeded randomness, so any failure replays exactly ---------- */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
const XSS = [
  '<img src=x onerror="window.__xss=1">',
  '"><svg onload=window.__xss=1>',
  "'-alert(1)-'",
  '<script>window.__xss=1</script>',
  'javascript:window.__xss=1',
  '{{constructor.constructor("window.__xss=1")()}}',
  '${window.__xss=1}',
];
const TEXT = [
  '',
  ' ',
  '0',
  '-1',
  '-0',
  '1e309',
  '1e-320',
  'NaN',
  'Infinity',
  '999999999999',
  '3.14159',
  '0.5',
  '225',
  '5',
  '12:30',
  '99:99',
  'abc',
  '١٢٣',
  '२२५',
  '🏋️‍♀️💪',
  'Ünïcödé 体力',
  'a'.repeat(300),
  '__proto__',
  'constructor',
  'toString',
  '‮evil',
  '\u0000',
  ...XSS,
];
const HASHES = [
  '#train',
  '#map',
  '#progress/chart/bw',
  '#progress/chart/burn',
  '#progress/edit',
  '#progress/insights',
  '#body',
  '#combine',
  '#tests',
  '#progress',
  '#more',
  '#more/manuals',
  '#more/workouts',
  '#more/learn',
  '#more/info',
  '#settings',
  '#settings/profile',
  '#my',
  '#my/edit/new',
  '#ex',
  '#flows',
  '#glossary',
  '#info/tests',
  '#info/nutrition',
  '#info/subs',
  '#lib/gut',
  '#lib/hotel',
  '#lib/wod',
  '#lib/gut/1',
  '#guide',
  '#guide/3',
  '#welcome',
  '#welcome/6',
  '#s/entry-0-0',
  '#s/c1-0-0',
  '#s/onramp-0-0',
  '#s/c4-2-3',
  '#s/__proto__',
  '#s/constructor',
  '#lib/__proto__',
  '#lib/gut/99/99',
  '#my/run/nope',
  '#food/2026-02-31',
  '#food/<img>',
  '#%E0%A4%A',
  '#' + encodeURIComponent('<svg onload=window.__xss=1>'),
  '#guide/9',
  '#welcome/-1',
  '#nope',
  '#',
];
const BROKEN = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]/;

/* ---------- checks that run inside the page ---------- */
const PAGE_CHECKS = `(() => {
  const vis = e => e && e.getClientRects().length > 0;
  const roots = [document.querySelector('#view'), document.querySelector('#sheet[open] #sheetBody'), document.querySelector('#coach'), ...document.querySelectorAll('#restBar:not([hidden]), #btBar:not([hidden])')].filter(vis);
  // the person's own typed name (say, "NaN") is their text, not broken output: blank it before scanning
  const own = typeof state === 'object' && state && state.profile ? ['first', 'middle', 'last', 'preferred'].map(k => state.profile[k]).filter(v => typeof v === 'string' && v.trim()) : [];
  const text = own.reduce((t, v) => t.split(v.trim()).join(' '), roots.map(r => r.innerText).join('\\n'));
  const m = text.match(${BROKEN});
  const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
  const strip = o => { const c = JSON.parse(JSON.stringify(o)); delete c._saved; return c; };
  let hyd = null;
  try { const a = canon(strip(state)), b = canon(strip(hydrate(JSON.parse(JSON.stringify(state))))); if (a !== b) { let i = 0; while (a[i] === b[i]) i++; hyd = 'hydrate changes saved data at …' + a.slice(Math.max(0, i - 60), i + 40); } } catch (e) { hyd = 'hydrate threw: ' + e.message; }
  if (typeof state === 'undefined' || typeof hydrate !== 'function') return { notRunning: location.href };
  return { broken: m ? m[0] + ' in: …' + text.slice(Math.max(0, m.index - 60), m.index + 30).replace(/\\s+/g, ' ') : null, xss: window.__xss || null, injected: !!document.querySelector('#view script, #view svg[onload], #view img[onerror], #sheetBody img[onerror]'), hyd };
})()`;

async function runDevice(browser, base, dev, chains, seedBase, files) {
  const R = rng(seedBase),
    pick = a => a[Math.floor(R() * a.length)],
    chance = p => R() < p;
  const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce', acceptDownloads: false });
  const page = await ctx.newPage();
  const fails = [],
    log = [],
    stats = {};
  let chainNo = 0,
    current = [];
  const fail = (kind, msg) => {
    fails.push({
      device: dev.name,
      chain: chainNo,
      kind,
      msg: String(msg).slice(0, 400),
      steps: current.slice(-8),
    });
  };
  page.on('console', m => {
    if (m.type() === 'error') fail(/^CSP /.test(m.text()) ? 'csp' : 'console', m.text());
  });
  page.on('pageerror', e => fail('pageerror', e.stack || e.message));
  page.on('dialog', d => d.dismiss().catch(() => {}));
  page.on('filechooser', fc => fc.setFiles(pick(files)).catch(() => {}));
  ctx.on('page', p => {
    if (p !== page) p.close().catch(() => {});
  });
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem('fmf-gate', '1');
    } catch (e) {} // go straight to the app, not the welcome page
    document.addEventListener('securitypolicyviolation', e =>
      console.error(
        'CSP ' +
          e.violatedDirective +
          ' ' +
          (e.sample || '') +
          ' @' +
          e.sourceFile +
          ':' +
          e.lineNumber,
      ),
    );
    try {
      navigator.share = undefined;
    } catch (e) {} // the desktop share window would block a headless run
  });
  await page.goto(base);
  await page.waitForTimeout(2200);
  await page
    .evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready)
    .catch(() => {});

  const step = async () => {
    if (!page.url().startsWith(base)) {
      await page.goto(base);
      await page.waitForTimeout(400);
      return 'reopened (a late back left the app)';
    }
    const r = R();
    if (r < 0.55) {
      // tap something that's on screen (inside the open sheet or tip first, like a person would)
      const n = await page.evaluate(seed => {
        const scope =
          document.querySelector('#coach') || document.querySelector('#sheet[open]') || document;
        const els = [
          ...scope.querySelectorAll(
            'a[href^="#"], button:not([disabled]), summary, label.tgl-row, .chk, [role="button"], input[type=checkbox]',
          ),
        ].filter(e => e.getClientRects().length && !e.closest('[hidden]') && !e.closest('#splash'));
        document.querySelectorAll('[data-chaos]').forEach(e => e.removeAttribute('data-chaos'));
        if (!els.length) return null;
        const e = els[Math.floor(seed * els.length)];
        e.setAttribute('data-chaos', '1');
        return (
          (e.id ? '#' + e.id : e.tagName.toLowerCase()) +
          ' "' +
          (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30) +
          '"'
        );
      }, R());
      if (!n) return 'tap: nothing';
      await page.click('[data-chaos="1"]', { timeout: 1500 }).catch(() => {});
      return 'tap ' + n;
    }
    if (r < 0.75) {
      // type into a field
      const t = pick(TEXT);
      const n = await page.evaluate(seed => {
        const scope = document.querySelector('#sheet[open]') || document;
        const els = [
          ...scope.querySelectorAll(
            'input:not([type=checkbox]):not([type=file]):not([readonly]), textarea, select',
          ),
        ].filter(e => e.getClientRects().length && !e.disabled);
        document.querySelectorAll('[data-chaos]').forEach(e => e.removeAttribute('data-chaos'));
        if (!els.length) return null;
        const e = els[Math.floor(seed * els.length)];
        e.setAttribute('data-chaos', '1');
        return (
          e.tagName.toLowerCase() +
          (e.id ? '#' + e.id : '') +
          (e.dataset.f ? '[' + e.dataset.f + ']' : '')
        );
      }, R());
      if (!n) return 'type: no field';
      if (n.startsWith('select')) {
        await page.evaluate(seed => {
          const s = document.querySelector('[data-chaos="1"]');
          if (s && s.options.length) {
            s.selectedIndex = Math.floor(seed * s.options.length);
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }, R());
        return 'select ' + n;
      }
      await page.fill('[data-chaos="1"]', t, { timeout: 1500 }).catch(() => {});
      if (chance(0.5)) await page.keyboard.press(chance(0.5) ? 'Enter' : 'Tab').catch(() => {});
      return `type ${n} ${JSON.stringify(t).slice(0, 40)}`;
    }
    if (r < 0.87) {
      const h = pick(HASHES);
      await page.evaluate(h => {
        location.hash = h;
      }, h);
      return 'go ' + h;
    }
    if (r < 0.92) {
      // back; if that leaves the app (back past the first page), come straight back in like a person would
      await page.goBack({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(150); // the page can change just after goBack returns
      if (!page.url().startsWith(base)) {
        await page.goto(base);
        await page.waitForTimeout(400);
        return 'back (left the app, reopened)';
      }
      return 'back';
    }
    if (r < 0.97) {
      await page.keyboard.press('Escape');
      return 'escape';
    }
    await page.evaluate(() => {
      try {
        flush();
      } catch (e) {}
    });
    await page.waitForTimeout(60);
    await page.reload();
    await page.waitForTimeout(400);
    return 'reload';
  };

  for (chainNo = 1; chainNo <= chains; chainNo++) {
    current = [];
    // start each chain from: what's there now, the sample data, or a brand-new phone
    const start = R();
    // "Clear app files" reloads the app 700 ms after the tap, so a reload can land here: wait for it and try once more
    const calm = async fn => {
      try {
        await page.evaluate(fn);
      } catch (e) {
        if (!/context was destroyed/.test(e.message)) throw e;
        await page.waitForLoadState();
        await page.waitForTimeout(500);
        await page.evaluate(fn);
      }
    };
    if (start < 0.15) {
      await calm(() => {
        localStorage.clear();
        indexedDB.deleteDatabase('fmf-program');
      });
      await page.reload();
      await page.waitForTimeout(500);
      current.push('fresh phone');
    } else if (start < 0.45) {
      await calm(() => {
        try {
          closeSheet();
          loadSample();
        } catch (e) {}
      });
      current.push('sample');
    }
    for (let s = 0; s < STEPS; s++) {
      let what;
      try {
        what = await step();
      } catch (e) {
        what = 'step error: ' + e.message.split('\n')[0];
      }
      current.push(what);
      const kind = what.split(' ')[0].replace(/:$/, '');
      stats[kind] = (stats[kind] || 0) + 1;
      if (SELFTEST && s === 3)
        await page
          .evaluate(n => {
            const v = document.querySelector('#view');
            if (n % 3 === 0) v.append(' NaN ');
            else if (n % 3 === 1) window.__xss = 1;
            else state.settings.units = 'stone';
          }, chainNo)
          .catch(() => {});
      await page.waitForTimeout(30);
      const c = await page
        .evaluate(PAGE_CHECKS)
        .catch(e => ({ evalErr: e.message.split('\n')[0] }));
      if (c.evalErr) {
        if (!/context was destroyed|navigation/i.test(c.evalErr)) fail('harness', c.evalErr);
        continue;
      }
      if (c.notRunning && !page.url().startsWith(base)) continue; // a late Back past the first screen left the app: the next step reopens it
      if (c.notRunning) {
        fail('not-running', 'app not running at ' + c.notRunning);
        continue;
      }
      if (c.broken) fail('broken-text', c.broken);
      if (c.xss || c.injected) fail('xss', 'script injection ran or was inserted');
      if (c.hyd) fail('state', c.hyd);
    }
    // every chain ends with a save + reload: nothing in memory may be lost
    // tipShown is the one-time install card's flag, set on its own timer after launch: not user data
    // Not user data, so not compared: the install card's one-time flag (own timer), a rest timer that runs out
    // during the reload (the app clears finished timers), and the blank Combine draft the Combine screen sets up when it opens.
    const norm = `(() => { const c = JSON.parse(JSON.stringify(state)); delete c._saved; delete c.settings.tipShown;
      if (c.timer && c.timer.end < Date.now() + 3000) c.timer = null;
      if (c.cbDraft && Object.entries(c.cbDraft).every(([k, v]) => k === 'date' || v === '')) c.cbDraft = null;
      const so = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, so(v[k])])) : Array.isArray(v) ? v.map(so) : v;   // key order is not data (v1.8.0: a new meal lands after u in memory, in slot order after a load)
      for (const k of ['fuel', 'body', 'extra', 'runs', 'tests', 'combine', 'routines', 'cardio', 'tombs']) c[k] = c[k].map(x => JSON.stringify(so(x))).sort();   // v1.7.0: lists come back grouped by month
      return JSON.stringify(c); })()`;
    await page.waitForTimeout(350); // let a pending screen change finish before the snapshot
    const before = await page.evaluate(`flush(), ${norm}`).catch(() => null);
    await page.waitForTimeout(120);
    await page.reload();
    await page.waitForTimeout(450);
    const after = await page.evaluate(norm).catch(() => null);
    if (before && after) {
      const canon = s => {
        const o = JSON.parse(s);
        const so = v =>
          v && typeof v === 'object' && !Array.isArray(v)
            ? Object.fromEntries(
                Object.keys(v)
                  .sort()
                  .map(k => [k, so(v[k])]),
              )
            : Array.isArray(v)
              ? v.map(so)
              : v;
        return JSON.stringify(so(o));
      };
      if (canon(before) !== canon(after)) {
        const a = canon(before),
          b = canon(after);
        let i = 0;
        while (a[i] === b[i]) i++;
        fail(
          'persistence',
          'reload changed data at …' +
            a.slice(Math.max(0, i - 80), i + 40) +
            ' → ' +
            b.slice(Math.max(0, i - 10), i + 40),
        );
      }
    }
    if (chainNo % 50 === 0)
      log.push(`${dev.name}: ${chainNo}/${chains} chains, ${fails.length} failures`);
    if (fails.length > 40) {
      fail('abort', 'too many failures, stopping this device');
      break;
    }
  }

  // offline relaunch: the service worker must serve the whole app with no network
  current = ['offline relaunch'];
  chainNo = 'offline';
  try {
    await page.goto(base + '#train');
    await page.waitForTimeout(800);
    const ctrl = await page.evaluate(() => !!navigator.serviceWorker.controller);
    if (!ctrl) {
      await page.reload();
      await page.waitForTimeout(800);
    }
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForTimeout(900);
    const ok = await page.evaluate(() => ({
      v: typeof APP_VERSION === 'string' && APP_VERSION,
      view: document.querySelector('#view').children.length,
      css: getComputedStyle(document.body).backgroundColor,
    }));
    if (!ok.v || !ok.view || ok.css === 'rgba(0, 0, 0, 0)')
      fail('offline', 'app did not load offline: ' + JSON.stringify(ok));
    for (const h of ['#body', '#tests', '#more', '#s/c1-0-0', '#settings']) {
      await page.evaluate(h => {
        location.hash = h;
      }, h);
      await page.waitForTimeout(150);
    }
    await ctx.setOffline(false);
  } catch (e) {
    fail('offline', e.message);
    await ctx.setOffline(false).catch(() => {});
  }

  // storage full: localStorage throws on every write; the app must keep working (IndexedDB still saves) and never crash
  current = ['quota'];
  chainNo = 'quota';
  try {
    await page.evaluate(() => {
      const real = Storage.prototype.setItem;
      window.__realSet = real;
      Storage.prototype.setItem = function () {
        const e = new DOMException('full', 'QuotaExceededError');
        throw e;
      };
    });
    for (const h of ['#body', '#tests', '#train']) {
      await page.evaluate(h => {
        location.hash = h;
      }, h);
      await page.waitForTimeout(150);
      await page.evaluate(() => {
        try {
          state.extra.push({
            id: uid(),
            name: 'quota',
            date: today(),
            sets: [{ w: '95', r: '5' }],
          });
          save();
          flush();
        } catch (e) {
          console.error('quota crash ' + e.message);
        }
      });
    }
    await page.evaluate(() => {
      Storage.prototype.setItem = window.__realSet;
    });
  } catch (e) {
    fail('quota', e.message);
  }

  await ctx.close();
  return { device: dev.name, chains, fails, log, stats };
}

(async () => {
  const t0 = Date.now();
  const srv = await serve(),
    base = `http://127.0.0.1:${srv.address().port}/fmf-program/`;
  // files offered to the import picker: a good backup, junk, an attack, and a newer-schema file
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fmf-chaos-'));
  const W = (n, s) => {
    const f = path.join(tmp, n);
    fs.writeFileSync(f, s);
    return f;
  };
  const files = [
    W(
      'good.json',
      JSON.stringify({
        app: 'fmf-program',
        schemaVersion: 2,
        data: {
          done: { 'entry-0-0': '2026-11-01' },
          tests: [],
          settings: { units: 'kg', welcomed: true },
        },
      }),
    ),
    W('junk.json', 'not json {{{'),
    W(
      'attack.json',
      JSON.stringify({
        data: {
          done: {},
          tests: [
            {
              id: '<img src=x onerror="window.__xss=1">',
              type: 'squat',
              value: 300,
              date: '2026-01-01',
            },
          ],
          __proto__: { polluted: 1 },
          routines: [{ id: 'x', name: XSS[0], items: [{ name: XSS[1] }] }],
          profile: { preferred: XSS[0] },
        },
      }),
    ),
    W('future.json', JSON.stringify({ schemaVersion: 99, data: { done: {}, tests: [] } })),
  ];
  const browser = await chromium.launch({ showTips: true, executablePath: CHROME, headless: true });
  const per = Math.ceil(CHAINS / DEVICES.length);
  const results = await Promise.all(
    DEVICES.map((d, i) => runDevice(browser, base, d, per, SEED * 1000 + i, files)),
  );
  await browser.close();
  srv.close();
  const fails = results.flatMap(r => r.fails);
  const report = {
    when: new Date().toISOString(),
    seed: SEED,
    chainsPerDevice: per,
    steps: STEPS,
    totalChains: per * DEVICES.length,
    seconds: Math.round((Date.now() - t0) / 1000),
    devices: results.map(r => ({ device: r.device, failures: r.fails.length, actions: r.stats })),
    fails,
  };
  fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
  console.log(
    `chaos: ${report.totalChains} chains × ${STEPS} steps on ${DEVICES.length} devices in ${report.seconds}s — ${fails.length} failures`,
  );
  for (const r of results)
    console.log(
      `  ${r.device}: ${r.fails.length} failures · ${Object.entries(r.stats)
        .map(([k, v]) => k + ' ' + v)
        .join(', ')}`,
    );
  if (SELFTEST) {
    const k = new Set(fails.map(f => f.kind));
    const ok = ['broken-text', 'xss', 'state'].every(x => k.has(x));
    console.log(
      ok
        ? 'selftest: planted faults were all caught'
        : 'selftest: MISSED planted faults, caught only ' + [...k],
    );
    process.exit(ok ? 0 : 1);
  }
  const kinds = {};
  for (const f of fails) kinds[f.kind] = (kinds[f.kind] || 0) + 1;
  if (fails.length) {
    console.log('  by kind:', kinds);
    for (const f of fails.slice(0, 12))
      console.log(
        `  - [${f.device} #${f.chain} ${f.kind}] ${f.msg}\n      after: ${f.steps.join(' → ')}`,
      );
  }
  process.exit(fails.length ? 1 : 0);
})();
