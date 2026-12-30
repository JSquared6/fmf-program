// 29. v1.24.0: "How do you feel today?" and the small moments after a set, a block, a record and a workout.
import { describe, test, expect, beforeEach } from 'vitest';
import { boot, sleep } from './harness.js';

let app, w;
const $ = s => w.document.querySelector(s),
  $$ = s => [...w.document.querySelectorAll(s)];
const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const open = async id => {
  w.location.hash = `#s/${id}`;
  await sleep(10);
  w.eval('render()');
};
const rounds = () => $$('#view .blocks > .blk').map(b => b.querySelectorAll('.sets .set').length);
const DAY = 'c1-1-0'; // Hypertrophy, Week 2, Monday
beforeEach(async () => {
  app = await boot();
  w = app.w;
  app.get(`state.settings.welcomed = true; state.settings.units = 'lb'; save()`);
});

describe('how do you feel today', () => {
  test('the question is optional: with no answer, or Good, the workout is as written', async () => {
    await open(DAY);
    const full = rounds();
    expect($$('#feel [data-feel]').map(b => b.textContent)).toEqual(['Good', 'Worn out', 'Sick']);
    click($('#feel [data-feel="good"]'));
    expect(rounds()).toEqual(full);
    click($('#mainAct'));
    await open(DAY);
    expect($('#feel')).toBe(null);
    expect(rounds()).toEqual(full);
  });
  test('Worn out: fewer sets, the same weights, and the climb to the top set stays whole', async () => {
    app.get(
      `state.tests.push({ id: uid(), ts: 1, type: 'squat', date: today(), value: 300 }); save()`,
    );
    await open(DAY);
    const W = () =>
      $$('#view [data-name="Back Squat"]').map(b =>
        [...new Set([...b.querySelectorAll('[data-f=w]')].map(i => i.placeholder))].join(),
      );
    const was = W(),
      full = rounds(),
      sum = a => a.reduce((x, y) => x + y);
    click($('#feel [data-feel="worn"]'));
    expect(W()).toEqual(was);
    expect(sum(rounds())).toBeLessThan(sum(full));
    expect($$('#view [data-name="Back Squat"]')[0].querySelectorAll('.set')).toHaveLength(4);
    expect($('#view').textContent).toContain('Was 5 rounds');
    click($('#feel [data-feel="worn"]'));
    expect(rounds()).toEqual(full); // a second tap takes the answer back
  });
  test('it stays for that workout, and one tap brings the full workout back without losing a set', async () => {
    await open(DAY);
    const full = rounds();
    click($('#feel [data-feel="worn"]'));
    const light = rounds();
    click($('#mainAct'));
    click($('#view .chk'));
    await app.flush();
    expect($('#feel').textContent).toContain('about a third less work');
    expect($$('#feel [data-feel]')).toHaveLength(1);
    app = await boot({ idb: app.idb, ls: app.lsDump() });
    w = app.w;
    await open(DAY);
    expect(rounds()).toEqual(light);
    click($('#feel [data-feel=""]'));
    expect(rounds()).toEqual(full);
    expect($$('#view .chk.on')).toHaveLength(1);
  });
  test('sets logged past the lighter count still show', async () => {
    await open(DAY);
    const key = $$('#view .sets').find(b => b.querySelectorAll('.set').length === 5).dataset.key;
    app.get(
      `state.logs['${DAY}'] = { _date: today(), _names: {}, '${key}': Array.from({ length: 5 }, () => ({ r: '5', ok: true })) }; state.settings.feel['${DAY}'] = { v: 'worn', d: today() }; render()`,
    );
    expect($(`#view .sets[data-key="${key}"]`).querySelectorAll('.set')).toHaveLength(5);
  });
  test("yesterday's answer is forgotten unless the workout was started", () => {
    app.get(`state.settings.feel['${DAY}'] = { v: 'worn', d: '2026-01-01' }`);
    expect(app.get(`feelOf('${DAY}')`)).toBe('');
    app.get(`state.settings.ui.sess = { id: '${DAY}', at: 1 }`);
    expect(app.get(`feelOf('${DAY}')`)).toBe('worn');
  });
  test('Sick: the fever rule in words, and hard runs say to skip them', async () => {
    await open('c1-1-2');
    click($('#feel [data-feel="sick"]'));
    expect($('#feel').textContent).toMatch(/Rest until you've had a full day with no fever/);
    expect(
      $$('#view .blk')
        .filter(b => /skip this one/.test(b.textContent))
        .map(b => b.querySelector('h3').textContent),
    ).toEqual(['400m Intervals']);
    click($('#mainAct'));
    expect($('#feel').textContent).toMatch(/Skip hard runs\. If you have a fever, stop and rest/); // still said once the workout is under way
  });
  test('not asked on test days, Transition Weeks, Lighter Weeks or Entry Week', () => {
    const asked = app.get(`Object.keys(SESS).filter(id => lighterDay(id))`);
    for (const id of [
      'entry-0-0',
      'c1-7-0',
      'c4-5-2',
      'c5-2-0',
      'c7-4-1',
      'onramp-0-0',
      'onramp-1-2',
    ])
      expect(asked, id).not.toContain(id);
    for (const id of ['c1-1-0', 'c1-3-0', 'c6-1-1', 'c7-1-1', 'onramp-1-0'])
      expect(asked, id).toContain(id);
  });
  test('a "for time" circuit gets shorter too', () => {
    const [id, i] = app.get(
      `(() => { for (const id in SESS) { const i = SESS[id].day.blocks.findIndex(b => /Circuit: For Time/.test(b.title)); if (i >= 0) return [id, i]; } })()`,
    );
    expect(app.get(`lighterDay('${id}').blocks[${i}].lines[0]`)).toBe(
      '4 rounds for time. Record your time.',
    );
  });
  test('a merged backup brings the answers this phone does not have', () => {
    const o = app.get(
      `(() => { const a = hydrate({ schemaVersion: 6, settings: { feel: { '${DAY}': { v: 'worn', d: '2026-12-25' } } } }), b = hydrate({ schemaVersion: 6, settings: { feel: { '${DAY}': { v: 'sick', d: '2026-12-24' }, 'c1-1-1': { v: 'sick', d: '2026-12-24' } } } }); const f = mergeState(a, b).settings.feel; return f['${DAY}'].v + f['c1-1-1'].v; })()`,
    );
    expect(o).toBe('wornsick');
  });
  test('every lighter day keeps its blocks in place and is never longer; the program itself is untouched', () => {
    expect(
      app.get(`(() => { const before = JSON.stringify(TY.cycles), out = [];
      const sec = x => x.blocks.reduce((a, b) => a + (blockKind(b) ? blockPlanSec(b, blockKind(b)) : 0), 0);
      for (const id in SESS) { const L = lighterDay(id); if (!L) continue; const d = SESS[id].day;
        if (L.blocks.map(b => b.id).join() !== d.blocks.map(b => b.id).join() || !(sec(L) <= sec(d))) out.push(id); }
      if (JSON.stringify(TY.cycles) !== before) out.push('changed'); return out; })()`),
    ).toHaveLength(0);
  });
  test('reset clears the answer, and a damaged one is dropped on import', () => {
    app.get(`setFeel('${DAY}', 'worn'); clearProgress('${DAY}')`);
    expect(Object.keys(app.state.settings.feel)).toHaveLength(0);
    const o = app.get(
      `JSON.stringify(hydrate({ schemaVersion: 6, settings: { feel: { '${DAY}': { v: 'worn', d: '2026-12-25', x: 1 }, nope: { v: 'worn', d: '2026-12-25' }, 'c1-1-1': { v: '<b>', d: '2026-12-25' }, 'c1-1-2': { v: 'worn', d: 'x' } } } }).settings.feel)`,
    );
    expect(JSON.parse(o)).toEqual({ [DAY]: { v: 'worn', d: '2026-12-25' } });
  });
});

describe('moments', () => {
  const rec = () => ($('#record').classList.contains('on') ? $('#record').textContent : '');
  const set = (row, wt, r) => {
    row.querySelector('[data-f=w]').value = wt;
    row.querySelector('[data-f=r]').value = r;
    click(row.querySelector('.chk'));
  };
  test('a record shows the new number and the old one, once per lift per workout; a tap puts it away', async () => {
    app.get(
      `state.logs['c1-0-0'] = { _date: '2026-01-05', _names: { Z: 'Back Squat' }, Z: [{ w: 235, r: '3', ok: true }] }; save()`,
    );
    await open(DAY);
    const rows = [...$('#view [data-name="Back Squat"]').querySelectorAll('.set')];
    set(rows[0], '135', '5');
    expect(rec()).toBe('');
    set(rows[1], '245', '3');
    expect(rec()).toBe('New record245 lb × 3Back SquatHeaviest yet. Last best: 235 lb');
    click($('#record'));
    expect(rec()).toBe('');
    set(rows[2], '255', '3');
    expect(rec()).toBe('');
    expect(rows[2].classList.contains('pr')).toBe(true);
  });
  test('a reload does not show the same banner twice; marking a block done by hand flashes', async () => {
    app.get(
      `state.logs['c1-0-0'] = { _date: '2026-01-05', _names: { Z: 'Back Squat' }, Z: [{ w: 235, r: '3', ok: true }] }; save()`,
    );
    await open(DAY);
    set($('#view [data-name="Back Squat"] .set'), '245', '3');
    expect(rec()).toMatch(/245/);
    await app.flush();
    app = await boot({ idb: app.idb, ls: app.lsDump() });
    w = app.w;
    await open(DAY);
    const row = $$('#view [data-name="Back Squat"] .set')[1];
    set(row, '255', '3');
    expect(row.classList.contains('pr')).toBe(true);
    expect(rec()).toBe('');
    click($('#view [data-bd]'));
    expect($('#view .blk-tick').classList.contains('hit')).toBe(true);
  });
  test('a better test result is a record; a slower run is not', () => {
    app.get(
      `state.tests.push({ id: uid(), ts: 1, type: 'two', date: '2026-01-05', value: 900 }, { id: uid(), ts: 2, type: 'two', date: today(), value: 930, sid: 'c1-7-0' }); announceBest('c1-7-0', 'two')`,
    );
    expect(rec()).toBe('');
    app.get(`testOf('c1-7-0', 'two').value = 870; announceBest('c1-7-0', 'two')`);
    expect(rec()).toMatch(/14:30.*Last best: 15:00/);
  });
  test('a check flashes on the tap, not on a redraw', async () => {
    await open(DAY);
    click($('#mainAct'));
    click($('#view .chk'));
    expect($('#view .chk').classList.contains('hit')).toBe(true);
    w.eval('render()');
    expect($('#view .chk').className).toBe('chk on');
  });
  test('the summary shows the week, and says when it is done', () => {
    app.get(`state.done['c1-1-0'] = today(); celebrate('c1-1-0')`);
    expect($('.wk-fin').textContent).toContain('1 of 5 this week');
    app.get(
      `SESS['c1-1-0'].week.ids.forEach(x => { state.done[x] = today(); }); celebrate('c1-1-4')`,
    );
    expect($('.wk-fin').textContent).toContain('Week done');
  });
});
