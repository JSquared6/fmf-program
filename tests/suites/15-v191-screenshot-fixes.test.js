// 15. v1.9.1: what Jon's phone screenshots showed. Folded block rows, PR rules, book text, dumbbell how-to links.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let apps = [];
afterEach(() => { apps.forEach(a => a.close()); apps = []; });
const keep = a => (apps.push(a), a);
const go = async (app, hash) => { app.w.location.hash = hash; await sleep(20); app.get('render()'); await sleep(5); };
const $ = (app, s) => app.w.document.querySelector(s);
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
const click = (app, el) => el.dispatchEvent(new app.w.MouseEvent('click', { bubbles: true }));

describe('session blocks', () => {
  test('two blocks with the same name are told apart by their exercises', async () => {
    const app = keep(await boot());
    await go(app, '#s/c1-0-1');
    const rows = $$(app, '.fold-blk').filter(b => b.querySelector('h3').textContent === 'Chest & Lats');
    expect(rows.map(b => b.querySelector('.blk-ex').textContent)).toEqual(['Bench Press + Pull-Up', 'Incline Bench Press (Barbell) + Lat Pulldown']);
  });

  test('every rest in the program reads on its own', async () => {
    const app = keep(await boot());
    const rests = app.get(`[...new Set(Object.values(SESS).flatMap(s => s.day.blocks.map(b => b.rest)).filter(Boolean))].map(restText)`);
    expect(rests.length).toBeGreaterThan(20);
    rests.forEach(r => expect(r).toMatch(/^(Rest (\d|only|for)|Walk back|Start (a|one)|No rest)/));
    await go(app, '#s/c1-0-0');
    expect($$(app, '.blk-pr').map(e => e.textContent)).toContain('4 rounds · Walk back to the start');
  });

  test('the Cool-Down says what to do', async () => {
    const app = keep(await boot());
    await go(app, '#s/c1-0-0');
    expect($(app, '#view').textContent).toMatch(/Cool-Down \(2 min\)Easy breathing/);
  });

  test('a flow opened from a session names this week\'s T-Spine Rotation', async () => {
    const app = keep(await boot());
    for (const [id, want] of [['c1-0-1', /This week: A\. Kneeling/], ['c1-1-1', /This week: B\. Thread the Needle/], ['c1-7-1', /This week: A\. Kneeling/]]) {
      await go(app, '#s/' + id);
      app.get(`showQuickFlow('Upper')`);
      expect($(app, '#sheetBody').textContent, id).toMatch(want);
    }
    await go(app, '#train'); app.get(`showQuickFlow('Upper')`);
    expect($(app, '#sheetBody').textContent).not.toMatch(/This week:/);
  });
});

describe('PRs', () => {
  const log = (d, w) => `{ _date: '${d}', _names: { D: 'Back Squat' }, D: [${w.map(x => `{ w: '${x}', r: '3', ok: true }`).join(',')}] }`;
  test('the ramp of the first workout is not a PR; beating an earlier workout is', async () => {
    const app = keep(await boot());
    app.get(`S.logs = { 'c1-0-0': ${log('2026-12-21', [160, 220, 250])} }`);
    expect(app.get(`checkPR('Back Squat', 250, 3, 'c1-0-0', 'D', 2)`)).toBe(null);
    expect(app.get('prEvents().length')).toBe(0);
    app.get(`S.logs['c1-1-0'] = ${log('2026-12-28', [165, 225, 255])}`);
    expect(app.get(`checkPR('Back Squat', 225, 3, 'c1-1-0', 'D', 1)`)).toBe(null);
    expect(app.get(`checkPR('Back Squat', 255, 3, 'c1-1-0', 'D', 2)`)).toMatch(/New PR/);
    expect(app.get('prEvents().map(e => e.w)')).toEqual([255]);
  });
});

describe('book text and links', () => {
  test('no line names an old tab or stops mid-sentence', async () => {
    const app = keep(await boot());
    const all = app.get('JSON.stringify(TY)');
    expect(all).not.toMatch(/Results tab|Combine tab|movement is\. |test days are\./);
    expect(all).toMatch(/Estimate your 1RM and record it on the Progress tab/);
    expect(all).toMatch(/\*\*Dose:\*\* 6 reps each side/);
    expect(all).toMatch(/\*\*Dose:\*\* 30 s each side/);
  });

  test('Dumbbell Thruster opens the Thruster page, and names in a line can wrap', async () => {
    const app = keep(await boot());
    await go(app, '#lib/hotel/0/0');
    const a = $$(app, '.card .ex-link').find(e => e.textContent === 'Dumbbell Thruster');
    expect(a.tagName).toBe('SPAN');
    click(app, a); await sleep(5);
    expect($(app, '#sheetBody h2').textContent).toBe('Thruster');
    await go(app, '#s/entry-0-1');
    const l = $$(app, 'ul.lines .ex-link').find(e => /^Kneeling T-Spine/.test(e.textContent));
    l.dispatchEvent(new app.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(5);
    expect($(app, '#sheetBody h2').textContent).toMatch(/T-Spine/);
  });
});
