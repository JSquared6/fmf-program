// 23. v1.17.0: On-Ramp is remembered, one guiding session button, plain effort words, and weights without a test.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let app;
const $ = s => app.w.document.querySelector(s),
  $$ = s => [...app.w.document.querySelectorAll(s)];
const go = async h => {
  app.w.location.hash = h;
  await sleep(15);
};
const type = (el, v) => {
  el.value = v;
  for (const e of ['input', 'change']) el.dispatchEvent(new app.w.Event(e, { bubbles: true }));
};
const fresh = start =>
  app.get(
    `state.settings.welcomed = state.settings.guideSeen = true; state.settings.tips = false; state.settings.start = '${start}'; render()`,
  );
beforeEach(async () => {
  app = await boot();
});
afterEach(() => {
  expect(app.errors).toEqual([]);
  app.dom.window.close();
});

describe('the starting choice', () => {
  it('opens On-Ramp from the first tap, then the main program once it is done', () => {
    fresh('onramp');
    expect(app.get('pickup()')).toBe('onramp-0-0');
    expect($('#startBtn').getAttribute('href')).toBe('#s/onramp-0-0');
    app.get("trackOf('onramp').ids.forEach(id => state.done[id] = today())");
    expect(app.get('pickup()')).toBe(app.get('MAIN[0]'));
  });
  it('leaves Entry Week starters and people already in the program alone', () => {
    fresh('entry');
    expect(app.get('pickup()')).toBe(app.get('MAIN[0]'));
    fresh('onramp');
    app.get('state.done[MAIN[0]] = today()');
    expect(app.get('pickup()')).toBe(app.get('MAIN[1]'));
  });
});

describe("On-Ramp's four tests", () => {
  it('have one box each, and set the reps of the Grind, rounded up', async () => {
    fresh('onramp');
    await go('#s/onramp-0-0');
    const boxes = $$('[data-bk=C] [data-f=r]');
    expect(boxes.length).toBe(4);
    [30, 21, 40, 3].forEach((v, i) => type($$('[data-bk=C] [data-f=r]')[i], v));
    expect(
      app.get(
        "['In-Place Lunge','Hand-Release Push-Up','Sit-Up','Strict Pull-Up'].map(n => onrampTest(n, 'onramp-0-0').v)",
      ),
    ).toEqual([30, 21, 40, 3]);
    expect($$('[data-bk=D] .calc').map(x => x.textContent)).toEqual([
      '→ 9 reps',
      '→ 7 reps',
      '→ 12 reps',
      '→ 1 reps',
    ]);
    expect([...$$('[data-bk=D] [data-name="Sit-Up"] [data-f=r]')].map(x => x.dataset.ph)).toEqual([
      '12',
      '12',
      '12',
      '12',
    ]);
    type($$('[data-bk=C] [data-f=r]')[3], 0);
    expect($$('[data-bk=D] .calc')[3].textContent).toBe('→ 1 reps'); // no pull-up yet still counts as a result
    expect($$('[data-bk=D] [data-name="Sit-Up"] .set').length).toBe(4); // 4 rounds
    await go('#s/onramp-0-3');
    expect($('[data-bk=C]').textContent).toMatch(/35% of your test max→ 11 reps/); // 10.5 rounds up
    await go('#s/onramp-3-0');
    expect($('[data-bk=C]').textContent).toMatch(/Last test.*30 reps/);
    expect($('[data-bk=C] [data-f=r]').dataset.ph).toBe(''); // the old score is never filled in as the new one
  });
  it('a check without a number asks for the number', async () => {
    fresh('onramp');
    await go('#s/onramp-0-0');
    const c = $('[data-bk=C] .chk');
    c.click();
    expect(c.classList.contains('on')).toBe(false);
    expect(app.toast()).toMatch(/how many/);
  });
});

describe('the big button', () => {
  it('goes Start, Next block, Finish, and the page then says it is done and saved', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    const b = () => {
      app.get('mainTapAt = 0');
      return $('#mainAct');
    };
    expect(b().textContent).toBe('Start workout');
    b().click();
    const n = app.get("SESS['c1-0-0'].day.blocks.length") - 1; // the optional run at the end is never asked for (v1.27.0)
    for (let i = 1; i < n; i++) {
      expect(b().textContent).toMatch(/^Next block: [A-Z] · /);
      b().click();
    }
    expect(b().textContent).toBe('Finish workout');
    expect(app.get("isDone('c1-0-0')")).toBe(false);
    b().click();
    expect(app.get("isDone('c1-0-0')")).toBe(false);
    $('#finishNow').click(); // nothing checked off, so it asks (v1.19.0)
    expect(app.get("isDone('c1-0-0')")).toBe(true);
    expect($('#sheetBody').textContent).toMatch(/Done\. Saved on this phone\./);
    expect(b()).toBeNull();
    expect($('#view').textContent).toMatch(/Completed/);
    await sleep(80);
    expect(JSON.parse((await app.stored()).idb).done['c1-0-0']).toBeTruthy();
  });
  it('Finish early asks first', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    $('#mainAct').click();
    $('#early').click();
    expect(app.get("isDone('c1-0-0')")).toBe(false);
    expect($('#sheetBody').textContent).toMatch(/blocks aren't done/);
    $('#finishNow').click();
    expect(app.get("isDone('c1-0-0')")).toBe(true);
  });
  it('comes back to the block that was open, also from a backup', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    $('#mainAct').click();
    $('[data-bk=D] [data-open]').click();
    expect($('#mainAct').textContent).toMatch(/^Next block: E/);
    await go('#body');
    expect(app.get("sessStarted('c1-0-0')")).toBe(true);
    app.get('state = hydrate(JSON.parse(JSON.stringify(state)))');
    await go('#s/c1-0-0');
    expect($$('.blk.open').map(x => x.dataset.bk)).toEqual(['D']);
    app.get('mainTapAt = 0');
    $('#mainAct').click(); // finishes D, the open block, not A
    expect(app.get("state.logs['c1-0-0']._bd")).toEqual({ D: true });
    expect($$('.blk.open').map(x => x.dataset.bk)).toEqual(['E']);
    $('[data-bk=E] .blk-tick').click();
    await go('#body');
    await go('#s/c1-0-0');
    expect($$('.blk.open').map(x => x.dataset.bk)).toEqual(['A']);
  });
  it('a double tap moves one step, and a reset starts over', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    $('#mainAct').click();
    $('#mainAct').click();
    expect(app.get("own(state.logs, 'c1-0-0')")).toBe(false);
    app.get('mainTapAt = 0');
    $('#mainAct').click();
    $('#early').click();
    $('#finishNow').click();
    app.get('closeSheet()');
    $('#undo').click();
    $('#undo').click();
    expect($('#mainAct').textContent).toBe('Start workout');
    expect($$('.blk.done').length).toBe(0);
  });
  it('a block finished by its last set never skips the next one', async () => {
    fresh('onramp');
    await go('#s/onramp-0-0');
    const tap = () => {
      app.get('mainTapAt = 0');
      $('#mainAct').click();
    };
    for (let i = 0; i < 3; i++) tap(); // Start, then on to C, the tests
    $$('[data-bk=C] .set').forEach(r => {
      type(r.querySelector('[data-f=r]'), 8);
      r.querySelector('[data-f=ok]').click();
    });
    const C = $('[data-bk=C]'),
      D = () => $('[data-bk=D]'),
      says = () => $('#mainAct').textContent;
    expect(C.classList.contains('done')).toBe(true);
    expect($$('.blk.open').map(x => x.dataset.bk)).toEqual(['D']);
    expect(says()).toMatch(/^Next block: D/);
    tap();
    expect(D().classList.contains('done')).toBe(false);
    expect($$('.blk.open').map(x => x.dataset.bk)).toEqual(['D']);
    expect(says()).toMatch(/^Next block: E/);
    tap();
    expect(D().classList.contains('done')).toBe(true);
    expect(says()).toBe('Finish workout');
  });
  it('nor does a block ticked by hand', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    $('#mainAct').click();
    $('[data-bk=A] .blk-tick').click();
    expect($('#mainAct').textContent).toMatch(/^Next block: B/);
    app.get('mainTapAt = 0');
    $('#mainAct').click();
    expect(app.get("state.logs['c1-0-0']._bd")).toEqual({ A: true });
    expect($('#mainAct').textContent).toMatch(/^Next block: C/);
  });
  it('merging a backup keeps 5-rep weights from both', () => {
    expect(
      app.get(
        '(() => { const a = BLANK(), b = BLANK(); a.settings.est = { squat: 100 }; b.settings.est = { squat: 90, bench: 80 }; return mergeState(a, b, 2, 1).settings.est; })()',
      ),
    ).toEqual({ squat: 100, bench: 80 });
  });
  it('bad saved values are dropped', () => {
    expect(app.get("cleanUi({ sess: { id: '<b>', at: 1 } })").sess).toBeUndefined();
    expect(
      app.get(
        "hydrate({ done: {}, tests: [], settings: { est: { squat: 'x', bench: 135, dead: 1e9, evil: 5 } } }).settings.est",
      ),
    ).toEqual({ bench: 135 });
  });
});

describe('weights without a test', () => {
  it('asks for a 5-rep weight, suggests each set, and gives way to a tested max', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    const box = $('[data-ask=squat]');
    expect(box).not.toBeNull();
    const w = () => $$('[data-name="Back Squat"]')[0].querySelectorAll('[data-f=w]'),
      ph = () => [...w()].map(i => i.dataset.ph);
    expect(ph()).toEqual(['', '', '', '']);
    box.querySelector('input').value = '135';
    box.querySelector('[data-askok]').click();
    expect(ph()).toEqual(['80', '110', '125', '135']);
    expect($('[data-ask=squat]').hidden).toBe(true);
    app.get("state.tests.push({ id: uid(), type: 'squat', date: today(), value: 200 }); render()");
    expect(ph()).toEqual(['100', '140', '160', '170']);
    expect($('[data-reask=squat]')).toBeNull();
  });
  it('Change opens the question again', async () => {
    fresh('entry');
    app.get('state.settings.est.squat = 135');
    await go('#s/c1-0-0');
    expect($('[data-ask=squat]').hidden).toBe(true);
    $('[data-reask=squat]').click();
    expect($('[data-ask=squat]').hidden).toBe(false);
    expect($('[data-ask=squat] input').value).toBe('135');
  });
  it('your own workouts open with loads that need a max or a bodyweight', async () => {
    fresh('entry');
    app.get(
      "state.routines.push({ id: 'r1', name: 'Mine', notes: '', items: [{ name: 'Back Squat', sets: '3', reps: '5', rest: '', load: '70% of 1RM' }, { name: 'Goblet Squat', sets: '3', reps: '5', rest: '', load: '20% BW M / 15% BW F' }] })",
    );
    await go('#my/run/r1');
    expect($('.crash')).toBeNull();
    expect($$('[data-name="Back Squat"] .set').length).toBe(3);
  });
  it('hostile saved values stay text when the numbers are redrawn', async () => {
    fresh('onramp');
    const x = '<img src=x onerror=alert(1)>';
    app.get(
      `state.logs['onramp-0-0'] = { _date: '${x}', 'C:0': [{ r: '${x}' }], 'D:L1': [{ w: '${x}', r: '${x}' }] }; state.settings.est = { squat: '${x}' }`,
    );
    await go('#s/onramp-0-0');
    app.get("redrawBlocks('onramp-0-0')");
    expect($$('#view img').length).toBe(0);
    await go('#s/c1-0-0');
    app.get("redrawBlocks('c1-0-0')");
    expect($$('#view img').length).toBe(0);
  });
  it('asks for bodyweight where loads depend on it, and reads decimals', async () => {
    fresh('onramp');
    await go('#s/onramp-1-0');
    const box = $('[data-ask=bw]');
    box.querySelector('[data-askg=F]').click();
    box.querySelector('input').value = '200';
    box.querySelector('[data-askok]').click();
    expect(app.get('bodyweight()')).toBe(200);
    expect($('[data-name="Split Squat"] [data-f=w]').dataset.ph).toBe('15'); // 7.5% of 200, not 5%
  });
});

describe('plain words', () => {
  it('no workout shows RPE, 1RM or BW (session names keep 1RM, as Progress does)', async () => {
    fresh('entry');
    const bad = [];
    for (const id of app.get('Object.keys(SESS)')) {
      const t = app.get(
        `(() => { const d = document.createElement('div'); d.innerHTML = viewSession('${id}'); d.querySelector('.s-name').remove(); return d.textContent; })()`,
      );
      for (const m of t.match(/.{0,30}(?:\bRPE\b|\d% BW\b|\b1RMs?\b).{0,20}/g) || [])
        bad.push(`${id}: ${m}`);
    }
    expect(bad).toEqual([]);
  });
  it('effort shows on the workout itself', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    expect($('#view').textContent).toMatch(/Hard: 2 reps left on the last set/);
    await go('#s/onramp-0-2');
    expect($('#view').textContent).toMatch(/Fairly easy: you can talk in full sentences/);
  });
  it('says effort by what is being done', () => {
    const e = (r, k) => app.get(`effort('${r}', '${k}')`);
    expect(e('8', 'reps')).toBe('Hard: 2 reps left');
    expect(e('9', 'reps')).toBe('Very hard: 1 rep left');
    expect(e('6–7', 'reps')).toBe('Medium: 3–4 reps left');
    expect(e('8 on the last set', 'reps')).toBe('Hard: 2 reps left on the last set');
    expect(e('8–9', 'pace')).toBe('Very hard: no talking');
    expect(e('10', 'reps')).toBe('All out');
    expect(app.get("effortKind({ name: 'Broad Jump', reps: '2' })")).toBe('word');
    expect(app.get("effortKind({ name: 'Plank', reps: '45 s' })")).toBe('word');
  });
  it('Settings has no technical words', async () => {
    await go('#settings');
    expect($('#view').textContent).not.toMatch(/IndexedDB|json|Data version|\.gz/i);
  });
});
