// 26. v1.20.0: results typed where the test is done, a retyped number that never turns into 0, and the next set pointed out.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

const blobText = (w, blob) =>
  new Promise((res, rej) => {
    const r = new w.FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsText(blob);
  });
let app;
const $ = s => app.w.document.querySelector(s),
  $$ = s => [...app.w.document.querySelectorAll(s)];
const go = async h => {
  app.w.location.hash = h;
  await sleep(15);
};
const fire = (el, n) => el.dispatchEvent(new app.w.Event(n, { bubbles: true }));
const main = () => {
  app.get('mainTapAt = 0');
  $('#mainAct').click();
};
const box = t => $(`.tres[data-type=${t}]`);
const put = (t, ...v) =>
  box(t)
    .querySelectorAll('input')
    .forEach((i, k) => {
      i.value = v[k] ?? '';
    });
const ok = t => box(t).querySelector('.chk').click();
const leave = t =>
  box(t)
    .querySelector('input')
    .dispatchEvent(new app.w.FocusEvent('focusout', { bubbles: true }));
const vals = t => [...box(t).querySelectorAll('input')].map(i => i.value);
const T = () => app.state.tests.map(t => [t.type, t.value]);
beforeEach(async () => {
  app = await boot();
  app.get(
    "state.settings.welcomed = state.settings.guideSeen = true; state.settings.tips = false; state.settings.start = 'entry'; render()",
  );
});
afterEach(() => {
  expect(app.errors).toEqual([]);
  app.dom.window.close();
});

describe('results in the workout', () => {
  it('every block that says to record a test has a box, and no workout still sends you to the Progress tab', () => {
    const r = JSON.parse(
      app.get(`(() => { const bad = [], seen = new Set(); let n = 0;
      for (const id in SESS) { const d = document.createElement('div'); d.innerHTML = viewSession(id);
        if (/on the (Progress|Results) tab/.test(d.textContent)) bad.push(id);
        d.querySelectorAll('.tres').forEach(b => { n++; seen.add(b.dataset.type); });
        SESS[id].day.blocks.forEach((b, i) => { if (b.type === 'test' && !b.exercises && !isCombineBlk(b) && !blockTests(b).length) bad.push(id + ' ' + b.title); if (/Progress tab/.test(JSON.stringify(b.lines || '')) && !blockTests(b).length) bad.push(id + ' ' + b.title); }); }
      return JSON.stringify({ bad, n, seen: [...seen].sort() }); })()`),
    );
    expect(r.bad).toEqual([]);
    expect(r.n).toBeGreaterThan(50);
    expect(r.seen).toEqual(
      [
        'bench',
        'broad',
        'dead',
        'hex',
        'pullups',
        'plank',
        'pushups',
        'ruck',
        'run400',
        'situps',
        'snatch',
        'squat',
        'two',
      ].sort(),
    );
  });
  it('one tap saves it to Progress and folds the block; typing over it corrects it; emptying it removes it', async () => {
    await go('#s/entry-0-1');
    main();
    main();
    expect($('#sNow').textContent).toBe('Now: 2-Min Push-Ups');
    ok('pushups');
    expect(app.toast()).toMatch(/Type your result first/);
    expect(T()).toEqual([]);
    put('pushups', '40');
    ok('pushups');
    expect(T()).toEqual([['pushups', 40]]);
    expect($('[data-bk=B]').classList.contains('done')).toBe(true);
    expect($('#sNow').textContent).toBe('Now: 2-Min Sit-Ups');
    put('pushups', '42');
    ok('pushups');
    expect(T()).toEqual([['pushups', 42]]);
    await app.flush();
    const again = await boot({ idb: app.idb });
    again.w.location.hash = '#s/entry-0-1';
    await sleep(15);
    expect(again.w.document.querySelector('.tres[data-type=pushups] input').value).toBe('42');
    expect(again.w.document.querySelector('[data-bk=B]').classList.contains('done')).toBe(true);
    again.dom.window.close();
    put('pushups', '');
    leave('pushups');
    expect(T()).toEqual([]);
    expect(box('pushups').querySelector('.chk').classList.contains('on')).toBe(false);
  });
  it('leaving the box saves it, without the check mark tap', async () => {
    await go('#s/entry-0-1');
    main();
    main();
    put('pushups', '51');
    leave('pushups');
    expect(T()).toEqual([['pushups', 51]]);
    leave('pushups');
    expect(app.state.tests).toHaveLength(1);
    main();
    expect($('#sNow').textContent).toMatch(/Sit-Ups/);
  });
  it('minutes and seconds: 2 and 05 is 2:05, 90 seconds is 1:30, 75 seconds after minutes is refused', async () => {
    await go('#s/entry-0-1');
    put('plank', '2', '05');
    ok('plank');
    expect(T()).toEqual([['plank', 125]]);
    put('plank', '', '90');
    ok('plank');
    expect(T()).toEqual([['plank', 90]]);
    expect(vals('plank')).toEqual(['1', '30']);
    put('plank', '2', '75');
    ok('plank');
    expect(app.toast()).toMatch(/seconds from 0 to 59/);
    expect(T()).toEqual([['plank', 90]]);
    expect(vals('plank')).toEqual(['1', '30']);
    await go('#s/entry-0-2');
    put('two', '14', '30');
    ok('two');
    expect(app.get('paces().cur')).toBe(435);
  });
  it('feet and inches, and a single box in centimeters', async () => {
    await go('#s/entry-0-4');
    put('broad', '7', '3');
    ok('broad');
    expect(T()).toEqual([['broad', 87]]);
    app.get("state.settings.units = 'kg'; render()");
    expect(vals('broad')).toEqual(['221']);
    ok('broad');
    expect(T()).toEqual([['broad', 87]]);
  });
  it('a hard set of 3 saves the same estimate as Log a test, in both units, and shows the weight lifted', async () => {
    await go('#s/entry-0-1');
    put('bench', '185');
    ok('bench');
    const t = app.state.tests[0];
    expect([t.type, t.value, t.note]).toEqual([
      'bench',
      200,
      'Estimated from a set of 3 at 185 lb',
    ]);
    expect(box('bench').textContent).toMatch(/one-rep max is about 200 lb/);
    expect(vals('bench')).toEqual(['185']);
    app.get("state.settings.units = 'kg'; render()");
    const kg = vals('bench')[0];
    ok('bench');
    expect(app.state.tests).toHaveLength(1);
    expect(app.state.tests[0].value).toBe(200);
    expect(vals('bench')).toEqual([kg]);
    await go('#s/entry-0-4');
    expect($$('[data-bk=E] .tres').map(b => b.dataset.type)).toEqual(['squat', 'dead']);
  });
  it('nonsense is refused and changes nothing', async () => {
    await go('#s/entry-0-1');
    for (const v of ['abc', '-5', '1e3', '9999']) {
      put('pushups', v);
      ok('pushups');
      expect(app.state.tests).toEqual([]);
    }
  });
  it('a result logged from the Log button that day is not saved twice; a reset keeps the history and empties the box', async () => {
    app.get(
      "state.tests.push({ id: uid(), ts: Date.now(), type: 'pushups', date: today(), value: 40, note: '' })",
    );
    await go('#s/entry-0-1');
    expect(box('pushups').textContent).toMatch(/Last test: 40/);
    put('pushups', '40');
    ok('pushups');
    expect(app.state.tests).toHaveLength(1);
    app.get("clearProgress('entry-0-1'); render()");
    expect(T()).toEqual([['pushups', 40]]);
    expect(vals('pushups')).toEqual(['']);
    put('pushups', '44');
    ok('pushups');
    expect(app.state.tests).toHaveLength(2);
  });
  it('survives a real backup and restore', async () => {
    await go('#s/entry-0-1');
    put('bench', '185');
    ok('bench');
    await app.get('exportData()');
    const text = await blobText(app.w, app.urls.created.get(app.urls.clicks[0].href));
    const dst = await boot();
    await dst.importText(text);
    const t = dst.state.tests[0];
    expect([t.type, t.value, t.sid, +t.from3]).toEqual(['bench', 200, 'entry-0-1', 185]);
    dst.w.location.hash = '#s/entry-0-1';
    await sleep(15);
    expect(dst.w.document.querySelector('.tres[data-type=bench] input').value).toBe('185');
    dst.dom.window.close();
  });
  it('emptying the box lets go of a result that was logged elsewhere, and a hard set of 3 shows the weight lifted', async () => {
    app.get(
      "state.tests.push({ id: 'form1', ts: 1, type: 'pushups', date: today(), value: 40, note: 'mine' }, { id: 'form2', ts: 1, type: 'bench', date: today(), value: 200, note: 'mine' })",
    );
    await go('#s/entry-0-1');
    put('pushups', '40');
    ok('pushups');
    put('pushups', '');
    leave('pushups');
    expect(app.state.tests.map(t => [t.id, t.note, t.sid])).toEqual([
      ['form1', 'mine', undefined],
      ['form2', 'mine', undefined],
    ]);
    put('bench', '185');
    ok('bench');
    expect(app.state.tests).toHaveLength(2);
    expect(vals('bench')).toEqual(['185']);
  });
  it('a result still in the box when the phone locks is written to storage at once', async () => {
    await go('#s/entry-0-1');
    put('pushups', '0');
    box('pushups').querySelector('input').focus();
    Object.defineProperty(app.w.document, 'hidden', { value: true, configurable: true });
    app.w.document.dispatchEvent(new app.w.Event('visibilitychange'));
    await sleep(40);
    expect(T()).toEqual([['pushups', 0]]);
    const again = await boot({ idb: app.idb });
    expect(again.state.tests).toHaveLength(1);
    again.dom.window.close();
  });
  it('an emptied box when the phone locks may be half-way through an edit: the saved result stays', async () => {
    await go('#s/entry-0-1');
    put('pushups', '40');
    ok('pushups');
    put('pushups', '');
    box('pushups').querySelector('input').focus();
    Object.defineProperty(app.w.document, 'hidden', { value: true, configurable: true });
    app.w.document.dispatchEvent(new app.w.Event('visibilitychange'));
    expect(T()).toEqual([['pushups', 40]]);
  });
});

describe('finishing', () => {
  it('Combine day: the big button opens the clock, and saving the score finishes the workout', async () => {
    await go('#s/entry-0-0');
    main();
    main();
    expect($('#mainAct').textContent).toBe('Open the Combine clock');
    main();
    await sleep(30);
    expect(app.w.location.hash).toBe('#combine');
    expect($('#cbSave').textContent).toBe('Save and finish');
    $('#cbSave').click();
    expect(app.state.combine).toEqual([]);
    expect(app.toast()).toMatch(/Type your scores first/);
    for (const [k, v] of Object.entries({
      r1: '3:20',
      r2: '3:35',
      dl: '20',
      carry: '2:30',
      pp: '18',
      gu: '15',
    })) {
      const i = $(`[data-cb=${k}]`);
      i.value = v;
      fire(i, 'input');
    }
    $('#cbSave').click();
    expect(app.state.combine).toEqual([]);
    expect($('#cbSave').textContent).toMatch(/1 blank/);
    $('#cbSave').click();
    expect(app.state.combine).toHaveLength(1);
    expect(app.get("isDone('entry-0-0')")).toBe(true);
    expect($('#sheetBody').textContent).toMatch(/Phantoms Combine\s*\d+ \/ 36/);
    expect(app.get('pickup()')).toBe('entry-0-1');
    expect(app.state.combine[0].fields.dl).toBe('20');
    expect($('[data-cb=dl]').value).toBe('');
  });
  it('a Combine from the Log menu finishes no workout', async () => {
    await go('#combine');
    expect($('#cbSave').textContent).toBe('Save result');
    const i = $('[data-cb=dl]');
    i.value = '20';
    fire(i, 'input');
    $('#cbSave').click();
    expect(app.state.combine).toHaveLength(1);
    expect(app.state.done).toEqual({});
  });
  it('nothing to check off: it asks only if you did it', async () => {
    const id = app.get(
      `Object.keys(SESS).find(id => { const d = document.createElement('div'); d.innerHTML = viewSession(id); return !d.querySelector('.blocks .chk') && !isCombineDay(id); })`,
    );
    await go('#s/' + id);
    $('#early').click();
    const t = $('#sheetBody').textContent;
    expect(t).toMatch(/Did you do this workout\?/);
    expect(t).not.toMatch(/checked off|blocks? (isn|aren)/);
    $('#finishNow').click();
    expect(app.get(`isDone('${id}')`)).toBe(true);
  });
  it('a test day with no result says so', async () => {
    await go('#s/entry-0-3');
    $('#early').click();
    expect($('#sheetBody').textContent).toMatch(/haven't saved a result/);
  });
});

describe('retyping a number', () => {
  const first = async () => {
    await go('#s/c1-0-0');
    return $('.sets[data-kind=wr] .set');
  };
  const keys = (i, s) => {
    for (const c of s) {
      i.value += c;
      fire(i, 'input');
    }
  };
  it('tapping a number selects it', async () => {
    const r = await first(),
      w = r.querySelector('[data-f=w]');
    w.value = '115';
    let n = 0;
    w.select = () => n++;
    w.focus();
    w.click();
    expect(n).toBe(2);
    w.click();
    expect(n).toBe(2);
  });
  it('a number past the limit goes back to the old one, and 0 is never saved', async () => {
    const r = await first(),
      w = r.querySelector('[data-f=w]'),
      box = r.closest('.sets'),
      log = () => app.state.logs['c1-0-0'][box.dataset.key][0];
    w.focus();
    keys(w, '115');
    fire(w, 'change');
    r.querySelector('[data-f=r]').focus();
    r.querySelector('[data-f=ok]').click();
    w.focus();
    keys(w, '120');
    expect(+log().w).toBe(115); // 115120, typed after the old number
    fire(w, 'change');
    expect(w.value).toBe('115');
    expect(+log().w).toBe(115);
    expect(log().ok).toBe(true);
    expect(app.toast()).toMatch(/Back to 115/);
    const reps = r.querySelector('[data-f=r]');
    reps.focus();
    reps.value = '8';
    fire(reps, 'input');
    fire(reps, 'change');
    reps.blur();
    reps.focus();
    keys(reps, '888');
    fire(reps, 'change');
    expect(reps.value).toBe('8');
    expect(log().r).toBe('8');
  });
});

describe('the next set', () => {
  it('goes back and forth in a superset, and survives a reload', async () => {
    app.get(
      "state.tests.push({ id: 't1', ts: 1, type: 'squat', date: today(), value: 300, note: '' }, { id: 't2', ts: 1, type: 'dead', date: today(), value: 400, note: '' })",
    ); // with weights suggested, no lift asks for one
    await go('#s/c1-0-0');
    expect($('#sNow').hidden).toBe(true);
    const i = app.get("SESS['c1-0-0'].day.blocks.findIndex(b => b.type === 'superset')"),
      sec = $$('.blocks > .blk')[i];
    main();
    for (let k = 0; k < 20 && !sec.classList.contains('open'); k++) main();
    const names = [...sec.querySelectorAll('.sets')].map(b => b.dataset.name),
      say = () => $('#sNow').textContent,
      tick = () => $('.set.now .chk').click();
    expect(say()).toBe(`Now: ${names[0]}, set 1`);
    tick();
    expect(say()).toBe(`Now: ${names[1]}, set 1`);
    tick();
    expect(say()).toBe(`Now: ${names[0]}, set 2`);
    expect(app.state.timer.label).toBe(`${names[0]}, set 2`);
    expect($$('.now')).toHaveLength(1);
    app.get('render()');
    expect(say()).toBe(`Now: ${names[0]}, set 2`);
  });
  it('goes down the sets of a single exercise, back to one that was skipped, and stops when the workout is done', async () => {
    await go('#s/c1-0-0');
    const r = JSON.parse(
      app.get(`(() => { const d = document.createElement('div'), row = (n, k, on) => '<div class="set" data-k="' + k + '"><button class="chk' + (on ? ' on' : '') + '"></button></div>';
      const mk = (rr, s) => { d.innerHTML = s.map((x, i) => '<div class="sets" data-name="' + 'AB'[i] + '">' + x.map((on, k) => row(0, k, on)).join('') + '</div>').join(''); if (rr) d.dataset.rr = 1; else delete d.dataset.rr; const n = nextSet(d); return n && setName(n); };
      return JSON.stringify([mk(0, [[1, 0, 0], [0, 0]]), mk(0, [[1, 1, 1], [0, 0]]), mk(1, [[1, 1, 0], [1, 0, 0]]), mk(1, [[1, 0], [1, 1]]), mk(1, [[1], [1]])]); })()`),
    );
    expect(r).toEqual(['A, set 2', 'B, set 1', 'B, set 2', 'A, set 2', null]);
    app.get("finishSession('c1-0-0')");
    expect($('#sNow').hidden).toBe(true);
    expect($$('.now')).toHaveLength(0);
  });
});
