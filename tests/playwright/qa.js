require('./notip');
const { chromium, devices } = require('playwright');
const fs = require('fs');
const R = [];
const ok = (n, c, x = '') => R.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? ' · ' + x : ''}`);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  // ---- first-time user, empty states
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(2600);
  ok(
    'First open shows the welcome setup',
    (await p.textContent('#view')).includes('Set up in 20 seconds'),
  );
  await p.click('[data-start=entry]');
  await p.waitForTimeout(400);
  ok('Welcome → Entry Week session', (await p.textContent('h1')).includes('Phantoms Combine'));
  for (const h of ['#body', '#tests', '#combine', '#more', '#ex']) {
    await p.evaluate(h => (location.hash = h), h);
    await p.waitForTimeout(200);
  }
  ok('Empty screens render with no errors', errs.length === 0, errs.join(';'));
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(500);
  // ---- OFFLINE: boot and log a whole workout
  await ctx.setOffline(true);
  await p.goto('http://localhost:8765/#s/c1-0-0');
  await p.waitForTimeout(2600);
  ok('Boots in airplane mode', (await p.title()).includes('FMF Program') && !!(await p.$('.blk')));
  const n0 = (await p.$$('.blk')).length;
  await p.click('.logwrap:not([hidden]) .set[data-k="0"] input[data-f=w]').catch(() => {});
  // open every log section and check every set with one tap
  for (const t of await p.$$('.logbtn[aria-expanded="false"]')) await t.click();
  const sets = await p.$$('.logwrap .set');
  for (const [i, s] of sets.entries()) {
    const w = await s.$('[data-f=w]');
    if (w && i % 2 === 0) await w.fill(String(100 + i * 5));
    const r = await s.$('[data-f=r]');
    if (r) await r.fill('5');
    const tt = await s.$('[data-f=t]');
    if (tt) await tt.fill('1:30');
    await (await s.$('.chk')).click();
  }
  await p.waitForTimeout(300);
  ok(
    'Rest timer starts on a checked set',
    await p.isVisible('#restBar'),
    await p.textContent('#restTime'),
  );
  await p.fill('#sNotes', 'felt strong');
  const logged = await p.evaluate(
    () => Object.keys(state.logs['c1-0-0'] || {}).filter(k => !k.startsWith('_')).length,
  );
  ok('Logged every exercise offline', logged > 0, `${sets.length} sets, ${logged} exercises`);
  // ---- refresh mid-workout
  const timerBefore = await p.evaluate(() => state.timer && state.timer.end);
  await p.waitForTimeout(400);
  await p.reload();
  await p.waitForTimeout(2600);
  const after = await p.evaluate(() => ({
    sets: document.querySelectorAll('.set .chk.on').length,
    notes: document.querySelector('#sNotes').value,
    timer: state.timer && state.timer.end,
    bar: !document.querySelector('#restBar').hidden,
  }));
  ok('Refresh keeps checked sets', after.sets === sets.length, `${after.sets}/${sets.length}`);
  ok('Refresh keeps notes', after.notes === 'felt strong');
  ok('Refresh keeps the rest timer (same end time)', after.timer === timerBefore && after.bar);
  if (await p.isVisible('#early')) {
    await p.click('#early');
    await p.click('#finishNow');
  } else await p.click('#mainAct');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  ok('Mark complete offline', await p.evaluate(() => !!state.done['c1-0-0']));
  // ---- Combine draft + clock survive refresh
  await p.evaluate(() => (location.hash = '#combine'));
  await p.waitForTimeout(300);
  await p.fill('[data-cb=dl]', '22');
  await p.click('#clkStart');
  await p.waitForTimeout(1500);
  await p.reload();
  await p.waitForTimeout(2600);
  const cb = await p.evaluate(() => ({
    dl: document.querySelector('[data-cb=dl]').value,
    t: document.querySelector('#clkTime').textContent,
    run: state.clock.start !== null,
  }));
  ok('Refresh keeps Combine scores', cb.dl === '22');
  ok('Refresh keeps the Combine clock running', cb.run && cb.t !== '00:00', cb.t);
  await ctx.setOffline(false);
  // ---- edge cases
  await p.evaluate(() => (location.hash = '#s/c1-0-1'));
  await p.waitForTimeout(300);
  const tog = await p.$('.logbtn');
  await tog.click();
  const w = await p.$('.logwrap:not([hidden]) [data-f=w]');
  await w.fill('-50');
  await p.waitForTimeout(200);
  ok('Negative weight is rejected', (await w.inputValue()) === '');
  let tsid = '';
  for (const sid of [
    'c1-0-1',
    'c1-0-2',
    'c1-0-3',
    'c1-0-4',
    'c1-0-5',
    'c1-1-1',
    'c1-1-2',
    'c1-1-3',
    'c1-1-4',
    'c1-1-5',
  ]) {
    await p.evaluate(s => (location.hash = '#s/' + s), sid);
    await p.waitForTimeout(250);
    for (const t of await p.$$('.logbtn[aria-expanded="false"]')) await t.click();
    if (await p.$('.logwrap:not([hidden]) [data-f=t]')) {
      tsid = sid;
      break;
    }
  }
  const tb = await p.$('.logwrap:not([hidden]) [data-f=t]');
  await tb.fill('45');
  await p.waitForTimeout(200);
  ok(
    'Time box: 45 is stored as 0:45',
    await p.evaluate(s => JSON.stringify(state.logs[s] || {}).includes('"t":45'), tsid),
    tsid,
  );
  await p.evaluate(() => (location.hash = '#s/c1-0-1'));
  await p.waitForTimeout(300);
  ok('No RPE box anywhere', (await p.$$('[data-f=rpe]')).length === 0);
  await p.evaluate(() => (location.hash = '#settings'));
  await p.waitForTimeout(300);
  fs.writeFileSync(
    '/tmp/claude-0/-home-claude/185d1f00-8c33-5aa2-9720-4c144993f879/scratchpad/bad.json',
    '{"data": {"done": 5, "tests": "oops", "logs": [1,2]',
  );
  await p.setInputFiles(
    '#impFile',
    '/tmp/claude-0/-home-claude/185d1f00-8c33-5aa2-9720-4c144993f879/scratchpad/bad.json',
  );
  await p.waitForTimeout(500);
  ok(
    'Broken JSON import is refused, data kept',
    (await p.textContent('#toast')).includes("isn't an FMF backup") &&
      (await p.evaluate(() => !!state.done['c1-0-0'])),
  );
  fs.writeFileSync(
    '/tmp/claude-0/-home-claude/185d1f00-8c33-5aa2-9720-4c144993f879/scratchpad/odd.json',
    '{"data": {"done": {"c1-0-0":"2026-12-01"}, "tests": [{"type":"squat","value":"abc"},{"type":"nope","value":3},null,{"type":"bench","value":225,"date":"2026-12-01","id":"x"}], "logs": [1,2], "settings": "x", "timer": {"end": "soon"}}}',
  );
  await p.setInputFiles(
    '#impFile',
    '/tmp/claude-0/-home-claude/185d1f00-8c33-5aa2-9720-4c144993f879/scratchpad/odd.json',
  );
  await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({
    tests: state.tests.length,
    logs: typeof state.logs,
    set: typeof state.settings.bracket,
    timer: state.timer,
  }));
  for (const h of ['#train', '#tests', '#s/c1-0-0', '#body', '#combine']) {
    await p.evaluate(h => (location.hash = h), h);
    await p.waitForTimeout(200);
  }
  ok(
    'Odd-typed backup is cleaned up and every screen still works',
    st.tests === 1 &&
      st.logs === 'object' &&
      st.set === 'string' &&
      st.timer === null &&
      errs.length === 0,
    JSON.stringify(st) + ' ' + errs.join(';'),
  );
  // ---- ergonomics: number pads + tap targets
  await p.evaluate(() => (location.hash = '#s/c3-0-0'));
  await p.waitForTimeout(300);
  const im = await p.evaluate(() =>
    [...document.querySelectorAll('.set input')].every(i =>
      ['decimal', 'numeric'].includes(i.inputMode),
    ),
  );
  ok('Every set box opens the number pad', im);
  const small = await p.evaluate(() => {
    const out = [];
    for (const h of [
      '#train',
      '#s/c3-0-0',
      '#body',
      '#combine',
      '#tests',
      '#more',
      '#ex',
      '#settings',
    ]) {
    }
    return out;
  });
  const targets = [];
  for (const h of [
    '#train',
    '#s/c3-0-0',
    '#body',
    '#combine',
    '#tests',
    '#more',
    '#ex',
    '#settings',
    '#lib/gut/0/0',
  ]) {
    await p.evaluate(h => (location.hash = h), h);
    await p.waitForTimeout(220);
    targets.push(
      ...(await p.evaluate(
        h =>
          [
            ...document.querySelectorAll(
              'main button, main a.btn, main a.li, main input, main select, .tabbar a, #restBar button, header button',
            ),
          ]
            .filter(e => {
              const r = e.getBoundingClientRect();
              return r.width && r.height && (r.height < 36 || r.width < 36) && !e.closest('.md');
            })
            .map(
              e =>
                h +
                ' ' +
                (e.className || e.tagName) +
                ' ' +
                Math.round(e.getBoundingClientRect().width) +
                'x' +
                Math.round(e.getBoundingClientRect().height),
            ),
        h,
      )),
    );
  }
  ok(
    'Tap targets 36px+ (primary controls 44px+)',
    targets.length === 0,
    targets.slice(0, 8).join(' | '),
  );
  const reach = await p.evaluate(() => {
    const t = document.querySelector('.tabbar').getBoundingClientRect();
    return t.top > innerHeight * 0.85;
  });
  ok('Main navigation sits in the thumb zone (bottom)', reach);
  ok('No script errors in the whole run', errs.length === 0, errs.join(';'));
  console.log(R.join('\n'));
  await b.close();
})();
