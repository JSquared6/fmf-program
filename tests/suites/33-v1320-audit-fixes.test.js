// 33. v1.32.0: typed sets that were not checked off, the big button during rest, and the pinned Combine clock.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { APP, boot, sleep } from './harness.js';

let app;
const $ = s => app.w.document.querySelector(s),
  $$ = s => [...app.w.document.querySelectorAll(s)];
const go = async h => {
  app.w.location.hash = h;
  await sleep(15);
};
const main = () => {
  app.get('mainTapAt = 0');
  $('#mainAct').click();
};
const type = (el, v) => {
  el.value = v;
  el.dispatchEvent(new app.w.Event('input', { bubbles: true }));
};
const asked = () => ($('#sheet').open && $('#typedYes') ? $('#sheetBody h2').textContent : '');
const sets = id => app.get(`sessVolume('${id}').sets`);
// Opens a session at its first block of weights and returns that block's rows.
const lift = async (id = 'c1-0-0') => {
  await go('#s/' + id);
  main();
  for (let i = 0; i < 12 && !$('.blk.open .sets[data-kind=wr]'); i++) main();
  return $$('.blk.open .sets[data-kind=wr] .set');
};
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

describe('typed but not checked off', () => {
  it('Next block asks, and Yes counts the sets with the reps the app suggested', async () => {
    const rows = await lift(),
      bk = rows[0].closest('.blk').dataset.bk,
      next = $('#mainAct').textContent;
    type(rows[0].querySelector('[data-f=w]'), '135');
    type(rows[1].querySelector('[data-f=w]'), '145');
    main();
    expect(asked()).toBe('Count these 2 sets?');
    expect($(`[data-bk=${bk}]`).classList.contains('done')).toBe(false);
    $('#typedYes').click();
    expect($('#sheet').open).toBe(false);
    expect(sets('c1-0-0')).toBe(2);
    const x = app.state.logs['c1-0-0'][rows[0].closest('.sets').dataset.key][0];
    expect(x.w).toBe('135');
    expect(+x.r).toBeGreaterThan(0);
    expect(x.at).toBeGreaterThan(0);
    expect($(`[data-bk=${bk}]`).classList.contains('done')).toBe(true);
    expect(next).toContain($('.blk.open').dataset.bk);
    expect(app.state.timer).toBe(null); // counting them later starts no rest
  });
  it('No leaves them out and the finish does not ask again, until the number is typed over', async () => {
    const rows = await lift(),
      w = rows[0].querySelector('[data-f=w]');
    type(w, '135');
    main();
    expect(asked()).toBe('Count this set?');
    $('#typedNo').click();
    expect(sets('c1-0-0')).toBe(0);
    $('#early').click();
    expect(asked()).toBe('');
    expect($('#finishNow')).toBeTruthy();
    app.get('closeSheet()');
    type(w, '140');
    $('#early').click();
    expect(asked()).toBe('Count this set?');
  });
  it('a reset, of the session or of everything, asks again about sets and weights', async () => {
    const keep =
        "leftOut.add('c1-0-0|A|0'); leftOut.add('c1-0-1|A|0'); weightAsked.add('c1-0-0|A'); weightAsked.add('c1-0-1|A')",
      left = () => app.get('[...leftOut, ...weightAsked].join()');
    app.get(keep);
    app.get("clearProgress('c1-0-0')");
    expect(left()).toBe('c1-0-1|A|0,c1-0-1|A');
    app.get(keep);
    app.get('clearAllDone()');
    expect(left()).toBe('');
  });
  it('closing the question goes nowhere', async () => {
    const rows = await lift();
    type(rows[0].querySelector('[data-f=w]'), '135');
    main();
    app.get('closeSheet()');
    expect($('.blk.open').dataset.bk).toBe(rows[0].closest('.blk').dataset.bk);
    expect(app.get("isDone('c1-0-0')")).toBe(false);
    main();
    expect(asked()).toBe('Count this set?');
  });
  it('finishing asks about every block, and the summary counts them', async () => {
    const rows = await lift();
    type(rows[0].querySelector('[data-f=w]'), '135');
    app.get(
      "SESS['c1-0-0'].day.blocks.forEach((b, i) => { const k = blockKey(b, i); (state.logs['c1-0-0']._bd ||= {})[k] = true; }); sessMark('c1-0-0'); refreshBlocks('c1-0-0')",
    );
    expect($('#mainAct').textContent).toBe('Finish workout');
    main();
    expect(asked()).toBe('Count this set?');
    $('#typedYes').click();
    expect(app.get("isDone('c1-0-0')")).toBe(true);
    expect($('#sheetBody').textContent).toMatch(/Done\. Saved[\s\S]*1Sets/);
  });
  it('checked sets and suggestions ask nothing', async () => {
    const rows = await lift();
    type(rows[0].querySelector('[data-f=w]'), '135');
    rows[0].querySelector('.chk').click();
    main();
    expect(asked()).toBe('');
  });
  it('your own workout asks too', async () => {
    app.get(
      "state.routines.push({ id: 'r1', name: 'Mine', notes: '', items: [{ name: 'Back Squat', sets: '2', reps: '5', load: '', rest: '90 s' }] }); save()",
    );
    await go('#my/run/r1');
    const r = $('.sets .set');
    type(r.querySelector('[data-f=w]'), '135');
    $('#runDone').click();
    expect(asked()).toBe('Count this set?');
    $('#typedYes').click();
    await sleep(15);
    expect(Object.values(app.state.logs)[0].A[0].ok).toBe(true);
    expect(app.w.location.hash).toBe('#my');
  });
});

describe('a barbell set with no weight', () => {
  const mine = async name => {
    app.get(
      `state.routines.push({ id: 'r1', name: 'Mine', notes: '', items: [{ name: '${name}', sets: '3', reps: '5', load: '', rest: '90 s' }] }); save()`,
    );
    await go('#my/run/r1');
    return $$('.sets .set');
  };
  const on = r => r.querySelector('.chk').classList.contains('on');
  it('asks once per lift, and a second tap checks it without one', async () => {
    const r = await mine('Back Squat');
    r[0].querySelector('.chk').click();
    expect(on(r[0])).toBe(false);
    expect(app.toast()).toMatch(/What weight/);
    r[0].querySelector('.chk').click();
    expect(on(r[0])).toBe(true);
    r[1].querySelector('.chk').click();
    expect(on(r[1])).toBe(true);
  });
  it('dumbbells ask nothing', async () => {
    const r = await mine('Hammer Curl');
    r[0].querySelector('.chk').click();
    expect(on(r[0])).toBe(true);
  });
});

describe('rest', () => {
  const css = fs.readFileSync(path.join(APP, 'styles.css'), 'utf8');
  it('no rule hides the big button while the rest timer runs', () => {
    expect(css).not.toMatch(/body\.resting \.complete-bar\s*\{[^}]*display:\s*none/);
  });
  it('rest runs between sets and after a block, but not after the last set of the workout', async () => {
    const rows = await lift(),
      box = rows[0].closest('.sets'),
      bk = rows[0].closest('.blk').dataset.bk;
    box
      .closest('.blk')
      .querySelectorAll('.sets')
      .forEach(b => {
        b.dataset.rest = '90 s';
      });
    const all = [...box.closest('.blk').querySelectorAll('.chk')],
      tap = c => {
        c.click();
        if (!c.classList.contains('on')) c.click();
      };
    all.slice(0, -1).forEach(tap);
    expect(app.state.timer).toBeTruthy();
    app.get('Rest.stop(true)');
    tap(all.at(-1));
    expect(app.state.timer).toBeTruthy();
    expect($('#mainAct').textContent).toMatch(/^Next block/);
    tapOff(all.at(-1));
    app.get(
      `SESS['c1-0-0'].day.blocks.forEach((b, i) => { const k = blockKey(b, i); if (k !== '${bk}') (state.logs['c1-0-0']._bd ||= {})[k] = true; })`,
    );
    app.get("Rest.start(60, 'Earlier')");
    tap(all.at(-1));
    expect($('#mainAct').textContent).toBe('Finish workout');
    expect(app.state.timer).toBe(null);
    expect($('#restBar').hidden).toBe(true);
  });
  it('moving on during a rest keeps it running, for the first set of the new block', async () => {
    const rows = await lift();
    app.get("Rest.start(90, 'Old set')");
    const old = rows[0].closest('.blk');
    main();
    expect($('.blk.open')).not.toBe(old);
    expect(app.state.timer.label).not.toBe('Old set');
    expect($('#sNow').hidden || $('#sNow').textContent === 'Now: ' + app.state.timer.label).toBe(
      true,
    );
  });
  const tapOff = c => {
    if (c.classList.contains('on')) c.click();
  };
});

describe('the Combine clock', () => {
  it('is pinned only while the test is on, with the time and the event in the pinned part', async () => {
    await go('#combine');
    const c = $('#clkCard');
    expect(c.classList.contains('pinned')).toBe(false);
    $('#clkStart').click();
    expect(c.classList.contains('pinned')).toBe(true);
    expect(
      c.contains($('#clkTime')) && c.contains($('#clkEvent')) && c.contains($('#clkLeft')),
    ).toBe(true);
    expect(c.contains($('#clkStart'))).toBe(false);
    expect(c.parentNode.id).toBe('view'); // sticky holds only inside its parent
    app.get('state.clock.start -= 2701e3; clockDraw()');
    expect($('#clkBlock').textContent).toBe('Done');
    expect(c.classList.contains('pinned')).toBe(false);
    app.get('clockReset()');
    expect(c.classList.contains('pinned')).toBe(false);
  });
});
