require('./notip');
const { chromium, devices } = require('playwright');
const R = [];
const ok = (n, c, x = '') => R.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? ' · ' + x : ''}`);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#my');
  await p.waitForTimeout(2600);
  await p.evaluate(() => {
    state.settings.welcomed = true;
    save();
  });
  ok('My Workouts empty state', (await p.textContent('#view')).includes('Build my first workout'));
  await p.click('text=Build my first workout');
  await p.waitForTimeout(300);
  await p.click('button:has-text("Save workout")');
  await p.waitForTimeout(200);
  ok('Save without a name is blocked', (await p.textContent('#toast')).includes('name'));
  await p.fill('#rName', 'Upper Pump');
  await p.fill('.ritem[data-i="0"] input[data-k=name]', 'Bench Press');
  await p.click('#rAdd');
  await p.fill('.ritem[data-i="1"] input[data-k=name]', 'Strict Pull-Up');
  await p.fill('.ritem[data-i="1"] input[data-k=reps]', '6');
  await p.click('#rAdd');
  await p.fill('.ritem[data-i="2"] input[data-k=name]', 'Hammer Curl');
  await p.click('.ritem[data-i="2"] [data-mv="-1"]');
  const order = await p.$$eval('.ritem input[data-k=name]', a => a.map(x => x.value));
  ok(
    'Reorder works',
    order.join('|') === 'Bench Press|Hammer Curl|Strict Pull-Up',
    order.join('|'),
  );
  await p.click('button:has-text("Save workout")');
  await p.waitForTimeout(300);
  ok('Workout saved and listed', (await p.textContent('#view')).includes('Upper Pump'));
  await p.click('a:has-text("Start")');
  await p.waitForTimeout(400);
  const sets = await p.$$('.set');
  for (const s of sets.slice(0, 3)) {
    const w = await s.$('[data-f=w]');
    if (w) await w.fill('185');
    const r = await s.$('[data-f=r]');
    if (r) await r.fill('5');
    await (await s.$('.chk')).click();
  }
  ok('Run logs sets and starts rest', await p.isVisible('#restBar'));
  await p.reload();
  await p.waitForTimeout(2600);
  ok('Run survives refresh', (await p.$$('.set .chk.on')).length === 3);
  console.log('after reload', await p.evaluate(() => Object.keys(state.logs)));
  await p.click('#runDone');
  await p.waitForTimeout(300);
  console.log('after done', await p.evaluate(() => Object.keys(state.logs)));
  ok('Finish workout records it', (await p.textContent('#view')).includes('1× done'));
  await p.click('a:has-text("Start")');
  await p.waitForTimeout(400);
  console.log(
    await p.evaluate(() => [
      JSON.stringify(state.logs),
      document.querySelector('.blk').innerText.slice(0, 300),
      location.hash,
      JSON.stringify(state.runs),
      Object.keys(state.logs),
      document.querySelectorAll('.set').length,
    ]),
  );
  ok(
    'Next run shows last time',
    ((await p.$('.last')) ? await p.textContent('.last') : '').includes('185×5'),
  );
  await p.evaluate(() => (location.hash = '#tests'));
  await p.waitForTimeout(300);
  ok('PRs include custom workout lifts', (await p.textContent('#view')).includes('Bench Press'));
  await p.click('[data-prog="Bench Press"]');
  await p.waitForTimeout(300);
  ok('Progress sheet opens', await p.isVisible('#sheet'));
  await p.keyboard.press('Escape');
  await p.evaluate(() => (location.hash = '#my/edit/' + state.routines[0].id));
  await p.waitForTimeout(300);
  await p.click('#rDel');
  await p.click('#rDel');
  await p.waitForTimeout(300);
  ok('Delete workout', await p.evaluate(() => state.routines.length === 0));
  ok('No script errors', errs.length === 0, errs.join(';'));
  console.log(R.join('\n'));
  await b.close();
})();
