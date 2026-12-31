// 19. v1.14.0: Train holds today's session, this week and at most one reminder. Progress opens its long lists on their
// own screens. Back is covered in a real browser by playwright/nav.js (jsdom's history is only a stand-in).
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const $ = (app, s) => app.w.document.querySelector(s);
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
async function show(app, hash) {
  app.w.location.hash = hash;
  await sleep(10);
  app.get('render()');
}

describe('Train', () => {
  test('on Combine day: one card, the week, nothing else to choose from', async () => {
    const app = keep(await boot());
    app.get('state.settings.welcomed = true; state.settings.remindWeigh = false; render()');
    expect(app.get('SESS[pickup()].day.session')).toMatch(/Combine/);
    expect($$(app, '#view a.btn.primary, #view button.primary')).toHaveLength(1);
    expect($$(app, '.next-test, .combine-card, .qlink, .nudge')).toHaveLength(0);
    // the clock and scorer open from inside the session
    await show(app, $(app, '#startBtn').getAttribute('href'));
    expect($(app, '.cb-open').getAttribute('href')).toBe('#combine');
  });
  test('every Combine session has the clock button, and no other session does', async () => {
    const app = keep(await boot());
    const r = app.get(
      `Object.keys(SESS).filter(id => /Phantoms Combine/.test(SESS[id].day.session) !== viewSession(id).includes('cb-open'))`,
    );
    expect([...r]).toEqual([]);
  });
  test('reminders: one at a time, and hiding one does not bring up the next', async () => {
    const app = keep(await boot());
    app.get(`state.settings.welcomed = true; state.done['entry-0-0'] = today(); save(); render()`);
    expect(app.get('dueReminders().length')).toBeGreaterThan(1);
    expect($$(app, '.nudge')).toHaveLength(1);
    expect($(app, '.nudge').dataset.k).toBe('backup');
    $(app, '.nudge .x').click();
    expect($$(app, '.nudge')).toHaveLength(0);
    expect(+app.lsDump()['fmf-quiet']).toBeGreaterThan(Date.now()); // the quiet spell outlives closing the app
    app.get('quietUntil = 0; render()');
    expect($(app, '.nudge').dataset.k).toBe('weigh'); // the backup one stays hidden until tomorrow
    await app.flush();
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(again.state.settings.nudged.backup).toBe(app.get('today()'));
  });
  test('Program map names the next test', async () => {
    const app = keep(await populated());
    await show(app, '#map');
    const want = app.get(
      `MAIN.slice(MAIN.indexOf(pickup())).find(id => !isDone(id) && /Phantoms Combine|Test|Retest/.test(SESS[id].day.session))`,
    );
    expect(want).toBeTruthy();
    expect($(app, '.next-test a').getAttribute('href')).toBe('#s/' + want);
  });
});

describe('Progress', () => {
  test('rows open their own screens, each with a Log button', async () => {
    const app = keep(await populated());
    await show(app, '#progress');
    expect($$(app, '.prog-menu a').map(a => a.getAttribute('href'))).toEqual([
      '#body',
      '#progress/tests',
      '#combine',
      '#progress/runs',
      '#progress/prs',
    ]);
    expect($(app, '.stat-grid')).toBeNull();
    for (const [h, btn, form] of [
      ['tests', '#tAddBtn', '#tForm'],
      ['runs', '#cAddBtn', '#cForm'],
      ['prs', '#logLift', '#xForm'],
    ]) {
      await show(app, '#progress');
      $(app, `.prog-menu a[href="#progress/${h}"]`).dispatchEvent(
        new app.w.MouseEvent('click', { bubbles: true, cancelable: true }),
      );
      await sleep(30);
      expect(app.w.location.hash).toBe('#progress/' + h);
      $(app, btn).click();
      expect($(app, form)).not.toBeNull();
      app.get('closeSheet()');
    }
    await show(app, '#progress/tests');
    expect($$(app, '.stat-grid a.stat').length).toBe(app.get('Object.keys(TESTS).length'));
    expect(app.errors).toEqual([]);
  });
});
