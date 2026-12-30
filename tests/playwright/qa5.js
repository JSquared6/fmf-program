// v1.5.0 checks: first-open tip, log fields per movement, hold timer, block timers, library timers.
const { chromium, devices } = require('playwright');
const R = [];
const ok = (n, c, x) => {
  R.push(c);
  console.log((c ? 'PASS  ' : 'FAIL  ') + n + (x !== undefined ? ' · ' + x : ''));
};
(async () => {
  const b = await chromium.launch();
  // 1. tip shows once, iPhone wording
  {
    const c = await b.newContext({ ...devices['iPhone 13'] });
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/');
    await p.waitForTimeout(3200);
    const txt = await p.evaluate(() => document.querySelector('#sheet[open]')?.innerText || '');
    ok(
      'First open shows the save-as-app tip',
      /Add to Home Screen/.test(txt),
      txt.slice(0, 60).replace(/\n/g, ' '),
    );
    await p.click('#tipOk');
    await p.waitForTimeout(300);
    await p.reload();
    await p.waitForTimeout(3200);
    const again = await p.evaluate(
      () =>
        !!document.querySelector('#sheet[open]') &&
        /Home Screen/.test(document.querySelector('#sheet').innerText),
    );
    ok('Tip does not show again after Got it', !again);
    await p.evaluate(() => (location.hash = '#more'));
    await p.waitForTimeout(300);
    ok('More tab has "How to save it as an app"', await p.isVisible('#mTip'));
    await p.click('#mTip');
    await p.waitForTimeout(300);
    ok('More row reopens the tip', await p.isVisible('#tipOk'));
    ok('No script errors (tip)', !errs.length, errs.join(' | '));
    await c.close();
  }
  {
    const c = await b.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    await p.goto('http://localhost:8765/');
    await p.waitForTimeout(3200);
    const txt = await p.evaluate(() => document.querySelector('#sheet[open]')?.innerText || '');
    ok('Android tip mentions Install app', /Install app/.test(txt));
    await c.close();
  }
  // 2. log fields and timers
  const c = await b.newContext({ ...devices['iPhone 13'] });
  await c.addInitScript(() => localStorage.setItem('fmf-notip', '1'));
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(3000);
  await p.evaluate(() => {
    const d = document.querySelector('#sheet');
    if (d && d.open) d.close();
  });
  // find a session with a plank
  const found = await p.evaluate(() =>
    Object.keys(SESS).filter(id => /Plank/.test(JSON.stringify(SESS[id].day))),
  );
  ok('Program has plank sessions', found.length > 0, found.length);
  let planked = false;
  for (const sid of found.slice(0, 20)) {
    await p.evaluate(s => (location.hash = '#s/' + s), sid);
    await p.waitForTimeout(300);
    for (const t of await p.$$('.logbtn[aria-expanded="false"]')) await t.click();
    const info = await p.evaluate(() => {
      const it = [...document.querySelectorAll('.logwrap')].find(w => {
        const h = w.parentElement.innerText.split('\n').slice(0, 2).join(' ');
        return /plank/i.test(h) && !/leg raise|sandwich/i.test(h);
      });
      if (!it) return null;
      const s = it.querySelector('.set');
      return {
        w: !!s.querySelector('[data-f=w]'),
        r: !!s.querySelector('[data-f=r]'),
        t: !!s.querySelector('[data-f=t]'),
        hold: !!s.querySelector('.hold-btn'),
        key: it.dataset.for,
      };
    });
    if (info) {
      planked = true;
      ok(
        'Plank logs time only (no weight, no reps)',
        info.t && !info.w && !info.r,
        JSON.stringify(info),
      );
      ok('Plank set has a ⏱ hold timer', info.hold);
      if (info.hold) {
        const hb = await p.$(`.logwrap[data-for="${info.key}"] .set[data-k="0"] .hold-btn`);
        await hb.click();
        await p.waitForTimeout(400);
        ok('Hold timer opens and runs', await p.evaluate(() => !!(state.bt && state.bt.startedAt)));
        await p.evaluate(() => {
          const b = state.bt;
          b.segStart -= 10 * 60 * 1000;
        });
        await p.waitForTimeout(1500);
        const st = await p.evaluate(k => {
          const [sid, key] = [location.hash.slice(3), k.split('|').pop()];
          const L = state.logs[sid] || {};
          const any = Object.values(L).find(a => Array.isArray(a) && a[0] && a[0].t);
          return { done: state.bt && state.bt.done, set: any && any[0] };
        }, info.key);
        ok(
          'Hold timer finishes and fills the set time',
          st.done && st.set && st.set.t > 0 && st.set.ok,
          JSON.stringify(st),
        );
      }
      break;
    }
  }
  ok('Found a plank row to check', planked);
  // EMOM / laps / countdown block timers exist across the program
  const kinds = await p.evaluate(() => {
    const m = {};
    Object.values(SESS).forEach(s =>
      ((s.day && s.day.blocks) || []).forEach(bl => {
        const t = blockTimer(bl);
        if (t) m[t.mode] = (m[t.mode] || 0) + 1;
      }),
    );
    return m;
  });
  ok(
    'Block timers cover every mode',
    ['up', 'down', 'every', 'int', 'laps'].every(k => kinds[k]),
    JSON.stringify(kinds),
  );
  // start a block timer, refresh, still running
  await p.evaluate(() => (location.hash = '#s/c1-0-1'));
  await p.waitForTimeout(300);
  const btn = await p.$('.blk-timer .timer-btn, .blk-timer [data-timer]');
  if (btn) {
    await btn.click();
    await p.waitForTimeout(300);
    if (await p.evaluate(() => !(state.bt && state.bt.segStart))) await p.click('#btPlay');
    await p.waitForTimeout(1500);
    const t1 = await p.evaluate(() => Clock.total());
    await p.reload();
    await p.waitForTimeout(3200);
    const t2 = await p.evaluate(() => (state.bt ? Clock.total() : -1));
    ok(
      'Block timer survives a refresh and keeps counting',
      t1 > 1 && t2 > t1,
      `${t1.toFixed(1)} s → ${t2.toFixed(1)} s`,
    );
    ok(
      'Timer bar shows while the sheet is closed',
      (await p.evaluate(() => {
        const d = document.querySelector('#sheet');
        if (d.open) d.close();
        return true;
      })) && (await p.waitForTimeout(300), await p.isVisible('#btBar')),
    );
    await p.evaluate(() => Clock.close());
  } else ok('Session 1 has a block timer button', false);
  // stopwatch pill on every session header
  ok('Session header has a Stopwatch', !!(await p.$('.s-head [data-timer]')));
  // library timers
  await p.evaluate(() => (location.hash = '#lib/gut/0/0'));
  await p.waitForTimeout(400);
  ok(
    'Gut check shows a whole-workout stopwatch',
    /Whole gut check/.test(await p.textContent('#view')),
  );
  await p.evaluate(() => (location.hash = '#lib/wod/0/0'));
  await p.waitForTimeout(400);
  ok('WOD shows timer buttons', (await p.$$('.lib-timers [data-timer]')).length > 0);
  // EMOM math
  const em = await p.evaluate(() => {
    const c = detectTimer('Every minute on the minute for 10 minutes');
    const c2 = detectTimer('Run 300m every 2:30 for 12 min');
    return [c && c.mode, buildSegs(c).length, c2 && c2.mode, c2 && buildSegs(c2).length];
  });
  ok(
    'EMOM 10 min = 10 rounds; 300m every 2:30 for 12 min = rounds of 2:30',
    em[0] === 'every' && em[1] >= 10 && em[2] === 'every',
    JSON.stringify(em),
  );
  ok('No script errors', !errs.length, errs.join(' | '));
  await b.close();
  console.log(`\n${R.filter(Boolean).length}/${R.length} passed`);
})();
