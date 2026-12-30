require('./notip');
const { chromium, devices } = require('playwright');
const fs = require('fs');
const R = [];
const ok = (n, c, x = '') => R.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? ' · ' + x : ''}`);
const SW = '/mnt/user-data/outputs/tactically-yoked/pwa/sw.js';
(async () => {
  const b = await chromium.launch();
  // ---- migration from a v1 save (first release) keeps everything
  {
    const c = await b.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    const v1 = {
      v: 1,
      done: { 'entry-0-0': '2026-11-01' },
      logs: {
        'c1-0-0': {
          _date: '2026-11-02',
          _names: { D: 'Back Squat' },
          D: [{ w: '225', r: '5', ok: true }],
        },
      },
      notes: {},
      libDone: {},
      extra: [],
      tests: [{ id: 'a', ts: 1, type: 'squat', date: '2026-11-01', value: 315 }],
      combine: [],
      food: [],
      body: [],
      goals: { squat: '', hex: '', bench: '' },
      settings: { bracket: 'M', theme: 'system', maint: '' },
    };
    await c.addInitScript(s => {
      if (!sessionStorage.x) {
        localStorage.setItem('fmf-state', s);
        sessionStorage.x = 1;
      }
    }, JSON.stringify(v1));
    await p.addInitScript(() => {
      try {
        Object.defineProperty(window, 'indexedDB', { value: undefined });
      } catch (e) {}
    });
    await p.goto('http://localhost:8765/');
    await p.waitForTimeout(2600);
    const st = await p.evaluate(() => ({
      sv: state.schemaVersion,
      u: state.settings.units,
      w: state.settings.welcomed,
      done: Object.keys(state.done).length,
      logs: Object.keys(state.logs).length,
      t: state.tests.length,
      home: !!document.querySelector('.pickup'),
    }));
    ok(
      'v1 data migrates to schema 2 with nothing lost',
      st.sv === 2 &&
        st.u === 'lb' &&
        st.w &&
        st.done === 1 &&
        st.logs === 1 &&
        st.t === 1 &&
        st.home,
      JSON.stringify(st),
    );
    ok(
      'Runs with IndexedDB missing (private browsing)',
      errs.length === 0 && (await p.evaluate(() => DB.db === null)),
    );
    // kg units
    await p.evaluate(() => {
      state.settings.units = 'kg';
      save();
    });
    await p.evaluate(() => (location.hash = '#s/c1-0-0'));
    await p.waitForTimeout(400);
    const bl = await p.textContent('.blocks');
    ok('kg mode: worked-out loads in kg', /→ [\d. /]+ kg/.test(bl) && !/→ [\d. /]+ lb/.test(bl));
    const wbox = await p.$('.logwrap:not([hidden]) [data-f=w]');
    if (!wbox) {
      await p.click('.logbtn');
    }
    const w2 = await p.$('.logwrap:not([hidden]) [data-f=w]');
    await w2.fill('100');
    await p.waitForTimeout(300);
    const stored = await p.evaluate(() => {
      const o = state.logs['c1-0-0'];
      const k = Object.keys(o).find(
        k => !k.startsWith('_') && Array.isArray(o[k]) && o[k].some(x => x && x.w === '220.46'),
      );
      return k || JSON.stringify(o);
    });
    ok(
      'kg entry stored as pounds (100 kg → 220.46 lb)',
      !stored.startsWith('{'),
      stored.slice(0, 80),
    );
    await p.evaluate(() => {
      state.settings.units = 'lb';
      save();
    });
    await p.evaluate(() => (location.hash = '#tests'));
    await p.waitForTimeout(300);
    ok('Back in lb, nothing changed', (await p.textContent('#view')).includes('315 lb'));
    // decimal + zero reps PR rules
    const r = await p.evaluate(() => {
      state.logs.z = {
        _date: '2026-11-05',
        _names: { A: 'Curl' },
        A: [{ w: '27.5', r: '10', ok: true }],
      };
      const a = checkPR('Curl', 30, 0, 'q', 'A', 0),
        b2 = checkPR('Curl', 27.5, 12, 'q', 'A', 0),
        c = checkPR('Curl', 32.5, 8, 'q', 'A', 0),
        d = e1rm(100, 0),
        e = e1rm(0, 10);
      return { a, b2, c, d, e };
    });
    ok('Weight with 0 reps is never a PR', r.a === null);
    ok('Decimal weights: rep PR at 27.5', /Rep PR/.test(r.b2 || ''), r.b2);
    ok('Decimal weights: weight PR at 32.5', /New PR/.test(r.c || ''), r.c);
    ok('e1RM is 0 for 0 reps or 0 weight', r.d === 0 && r.e === 0);
    // bad links
    for (const h of ['#s/nope', '#my/run/zzz', '#lib/gut/9/9', '#info/xyz', '#body/x']) {
      await p.evaluate(h => (location.hash = h), h);
      await p.waitForTimeout(250);
    }
    ok(
      'Bad links fall back to Train with no errors',
      errs.length === 0 &&
        (await p.evaluate(() => location.hash === '#train' && state.runs.length === 0)),
    );
    // sheet closes when you navigate
    await p.evaluate(() => (location.hash = '#s/c1-0-0'));
    await p.waitForTimeout(300);
    await p.click('.ex-link[data-ex]');
    await p.waitForTimeout(200);
    await p.goBack();
    await p.waitForTimeout(300);
    ok(
      'Back button closes an open sheet',
      !(await p.evaluate(() => document.querySelector('#sheet').open)),
    );
    // combine double save
    await p.evaluate(() => (location.hash = '#combine'));
    await p.waitForTimeout(300);
    await p.fill('[data-cb=dl]', '-5');
    await p.waitForTimeout(100);
    ok(
      'Negative Combine reps score 0, not negative',
      (await p.textContent('#pt-dl')).includes('0 pt'),
    );
    await p.click('#cbSave');
    await p.click('#cbSave');
    await p.waitForTimeout(200);
    ok('Double tap on Save stores one Combine', await p.evaluate(() => state.combine.length === 1));
    await c.close();
  }
  // ---- iOS install tip, input font sizes
  {
    const c = await b.newContext({ ...devices['iPhone 13'] });
    const p = await c.newPage();
    await p.goto('http://localhost:8765/');
    await p.waitForTimeout(2600);
    await p.click('[data-start=pick]');
    await p.waitForTimeout(300);
    ok(
      'iPhone browser shows the Add to Home Screen tip',
      (await p.textContent('#view')).includes('Add to Home Screen'),
    );
    await p.click('#instBanner [data-dismiss]');
    await p.waitForTimeout(200);
    await p.reload();
    await p.waitForTimeout(2600);
    ok('Dismissed tip stays hidden', !(await p.$('#instBanner')));
    const small = [];
    for (const h of [
      '#s/c1-0-0',
      '#body',
      '#combine',
      '#tests',
      '#settings',
      '#my/edit/new',
      '#ex',
    ]) {
      await p.evaluate(h => (location.hash = h), h);
      await p.waitForTimeout(250);
      await p.$$eval('.logbtn', bs => bs.forEach(b => b.click()));
      small.push(
        ...(await p.$$eval(
          'input:not([type=checkbox]):not([type=file]):not([type=hidden]),select,textarea',
          els =>
            els
              .filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16)
              .map(e => e.id || e.dataset.f || e.className),
        )),
      );
    }
    ok('Every input is 16px+ (no iOS zoom)', small.length === 0, small.slice(0, 5).join(','));
    await p.evaluate(() => (location.hash = '#s/c1-0-0'));
    await p.waitForTimeout(300);
    await p.click('.logbtn');
    const inp = await p.$('.logwrap:not([hidden]) [data-f=w]');
    await inp.focus();
    await p.waitForTimeout(600);
    const vis = await p.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      return {
        typing: document.body.classList.contains('typing'),
        inView: r.top > 60 && r.bottom < innerHeight - 20,
        tab: getComputedStyle(document.querySelector('.tabbar')).display,
      };
    });
    ok(
      'Focused set row is centered; tab bar steps aside',
      vis.typing && vis.inView && vis.tab === 'none',
      JSON.stringify(vis),
    );
    const ic = await p.$$eval(
      'button',
      bs =>
        bs.filter(b => b.offsetParent && !b.textContent.trim() && !b.getAttribute('aria-label'))
          .length,
    );
    ok('Icon-only buttons all have labels', ic === 0, String(ic));
    await c.close();
  }
  // ---- update flow: deploy a new version while a workout is open
  {
    const c = await b.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    await p.goto('http://localhost:8765/');
    await p.waitForTimeout(2600);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload();
    await p.waitForTimeout(2600);
    await p.evaluate(() => {
      state.settings.welcomed = true;
      save();
      location.hash = '#s/c1-0-0';
    });
    await p.waitForTimeout(400);
    await p.click('.logbtn');
    const w = await p.$('.logwrap:not([hidden]) [data-f=w]');
    await w.fill('135');
    await p.waitForTimeout(300);
    const orig = fs.readFileSync(SW, 'utf8');
    fs.writeFileSync(SW, orig.replace(/fmf-v[\d.]+/, 'fmf-vTEST'));
    try {
      await p.evaluate(() => swReg.update());
      await p.waitForTimeout(2500);
      ok(
        'New version shows the update banner, workout untouched',
        (await p.isVisible('#updBanner')) &&
          (await p.evaluate(() => location.hash === '#s/c1-0-0')),
      );
      await p.click('#updBanner');
      await p.waitForTimeout(3000);
      const st = await p.evaluate(async () => ({
        v: (await caches.keys()).join(','),
        w:
          document.querySelector('.logwrap [data-f=w]') &&
          [...document.querySelectorAll('.logwrap [data-f=w]')]
            .map(i => i.value)
            .filter(Boolean)
            .join(','),
      }));
      ok(
        'Tap to update reloads on the new version, logged set kept',
        st.v.includes('fmf-vTEST') && (st.w || '').includes('135'),
        JSON.stringify(st),
      );
    } finally {
      fs.writeFileSync(SW, orig);
    }
    // reset cache keeps data
    await p.evaluate(() => (location.hash = '#settings'));
    await p.waitForTimeout(300);
    await p.click('#resetCache');
    await p.click('#resetCache');
    await p.waitForTimeout(3500);
    ok(
      'Reset app files keeps training data',
      await p.evaluate(() => Object.keys(state.logs).length > 0),
    );
    await c.close();
  }
  console.log(R.join('\n'));
  await b.close();
})();
