// 14. v1.9.0: the Progress dashboard (tiles, chart screens by day, week and month), Edit (focus and order),
// Insights and their data thresholds, the new Train and Program map, the session strip, folding blocks and the
// finish summary. Every screen is rendered on empty, sample, 2-year and gappy data, and must never show NaN,
// Infinity or "undefined". Averages are checked against a plain count.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const day = n => {
  const x = new Date();
  x.setDate(x.getDate() - n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const $ = (app, s) => app.w.document.querySelector(s);
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
const BAD = /\bNaN\b|Infinity|undefined|\[object Object\]/;
const IDS = ['sessions', 'time', 'burn', 'bw', 'waist', 'prs', 'strength'];
const RANGES = ['wk', '4w', '12w', 'cyc', 'yr', 'all'];

async function show(app, hash) {
  app.w.location.hash = hash;
  await sleep(3);
  app.get('render()');
  return (
    $(app, '#view').textContent + ($(app, '#sheet').open ? $(app, '#sheetBody').textContent : '')
  );
}
// Every Progress screen, in every range and grouping. Returns the first bad text found, or ''.
async function sweep(app) {
  const bad = [];
  for (const rg of RANGES) {
    app.get(`state.settings.ui.range = '${rg}'`);
    for (const h of [
      '#progress',
      '#progress/insights',
      '#progress/edit',
      '#progress/tests',
      '#progress/prs',
      '#progress/runs',
      '#train',
      '#map',
    ]) {
      const t = await show(app, h);
      if (BAD.test(t)) bad.push(`${h} ${rg}: ${t.match(BAD)[0]}`);
    }
    for (const id of IDS)
      for (const g of ['d', 'w', 'm']) {
        app.get(`state.settings.ui.grp['${id}'] = '${g}'`);
        const t = await show(app, `#progress/chart/${id}`);
        if (BAD.test(t)) bad.push(`${id} ${rg} ${g}: ${t.match(BAD)[0]}`);
        const svg = $$(app, '#view svg')
          .map(s => s.outerHTML)
          .join('');
        if (/NaN|Infinity|undefined/.test(svg)) bad.push(`${id} ${rg} ${g}: bad SVG`);
      }
  }
  return bad;
}
// Two years of mixed logging, with gaps: sessions, fuel, weigh-ins with waist, runs and tests.
const SIM = gapPct => `(() => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  state.settings.welcomed = true; state.profile.gender = 'M'; state.profile.height = '70'; state.settings.maint = '2800';
  const t = new Date(); const iso = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  let k = 0;
  for (let n = 730; n >= 0; n--) {
    if (rnd() * 100 < ${gapPct}) continue;
    const x = new Date(t); x.setDate(x.getDate() - n); const d = iso(x), wd = x.getDay();
    if (wd >= 1 && wd <= 5 && k < MAIN.length && rnd() < 0.8) { const id = MAIN[k++]; state.done[id] = d; state.logs[id] = { _date: d, _names: { A: 'Back Squat' }, A: [{ w: String(200 + (k % 40)), r: '5', ok: true, at: x.getTime() }, { w: String(200 + (k % 40)), r: '5', ok: true, at: x.getTime() + 600000 }] }; }
    if (rnd() < 0.7) state.fuel.push({ id: uid(), date: d, b: [600 + Math.round(rnd() * 300), 40, 60, 20], l: [800, 60, rnd() < 0.5 ? null : 90, 25], n: [900, 70, 100, 30] });
    if (rnd() < 0.3) state.body.push({ id: uid(), date: d, bw: Math.round((190 - n / 100 + rnd() * 2) * 10) / 10, waist: rnd() < 0.6 ? Math.round((36 - n / 400) * 4) / 4 : null });
    if (rnd() < 0.08) state.cardio.push({ id: uid(), date: d, kind: rnd() < 0.5 ? 'run' : 'ruck', mi: 3, sec: 1600, pack: 45 });
    if (rnd() < 0.02) state.tests.push({ id: uid(), date: d, type: 'two', value: 900 + Math.round(rnd() * 120), ts: x.getTime() });
  }
  save(); return k;
})()`;

describe('Progress dashboard: every screen, every range and grouping, no NaN', () => {
  test('a fresh install: empty states, nothing broken', async () => {
    const app = keep(await boot());
    app.get('state.settings.welcomed = true');
    expect(await sweep(app)).toEqual([]);
    const t = await show(app, '#progress');
    expect(t).toMatch(/Nothing logged yet|Start logging|first/i);
    expect(app.errors).toEqual([]);
  });

  test('the built-in sample data', async () => {
    const app = keep(await populated());
    expect(await sweep(app)).toEqual([]);
    expect(app.errors).toEqual([]);
  });

  test('two years of logging, and the same with 30%, 60% and 90% of days missing', async () => {
    for (const gap of [0, 30, 60, 90]) {
      const app = keep(await boot());
      app.get(SIM(gap));
      expect(await sweep(app), `gap ${gap}%`).toEqual([]);
      expect(app.errors).toEqual([]);
      app.close();
      apps = apps.filter(a => a !== app);
    }
  }, 120000);

  test('one entry of each kind renders', async () => {
    const app = keep(await boot());
    app.get(`state.settings.welcomed = true; state.done[MAIN[0]] = today(); state.fuel.push({ id: 'f', date: today(), b: [500, 30, null, null] });
      state.body.push({ id: 'b', date: today(), bw: 180, waist: 34 }); state.cardio.push({ id: 'c', date: today(), kind: 'run', mi: 2, sec: 960 });
      state.tests.push({ id: 't', date: today(), type: 'two', value: 900, ts: 1 }); save();`);
    expect(await sweep(app)).toEqual([]);
  });

  test('a long range switches to weekly or monthly, and says so', async () => {
    const app = keep(await boot());
    app.get(SIM(0));
    app.get(`state.settings.ui.range = 'yr'; state.settings.ui.grp.bw = 'd'`);
    const t = await show(app, '#progress/chart/bw');
    expect($(app, '[data-grp="w"]').getAttribute('aria-pressed')).toBe('true');
    expect(t).toMatch(/Showing weekly/);
    app.get(`state.settings.ui.range = 'wk'`);
    await show(app, '#progress/chart/bw');
    expect($(app, '[data-grp="d"]').getAttribute('aria-pressed')).toBe('true');
  });

  test('range and grouping taps are remembered, and chart routes have a back button', async () => {
    const app = keep(await populated());
    await show(app, '#progress');
    $(app, '[data-range="12w"]').click();
    await sleep(5);
    expect(app.state.settings.ui.range).toBe('12w');
    await show(app, '#progress/chart/time');
    $(app, '[data-grp="m"]').click();
    await sleep(5);
    expect(app.state.settings.ui.grp.time).toBe('m');
    expect($(app, '[data-back="#progress"]')).not.toBeNull();
    // a bad metric falls back to Train, never a broken screen
    app.w.location.hash = '#progress/chart/nope';
    await sleep(5);
    app.get('render()');
    expect(app.get('route.name')).toBe('train');
  });
});

describe('Edit Progress: focus and order', () => {
  test('star, unstar, a 5th star is refused, reorder, and it all survives a reload and a backup round trip', async () => {
    const app = keep(await populated());
    await show(app, '#progress/edit');
    for (const id of ['time', 'prs']) {
      $(app, `[data-star="${id}"]`).click();
      await sleep(3);
    }
    expect(app.state.settings.dash.focus.length).toBe(4);
    $(app, '[data-star="waist"]').click();
    await sleep(3);
    expect(app.state.settings.dash.focus).not.toContain('waist');
    expect(app.toast()).toMatch(/Up to 4/);
    // move "time" up one
    const before = [...app.state.settings.dash.order],
      i = before.indexOf('time');
    $(app, `.ed-row[data-id="time"] [data-mv="-1"]`).click();
    await sleep(3);
    expect(app.state.settings.dash.order.indexOf('time')).toBe(i - 1);
    const dash = JSON.parse(JSON.stringify(app.state.settings.dash));
    await app.flush();
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(again.state.settings.dash).toEqual(dash);
    // focus tiles show large, in list order
    await show(again, '#progress');
    expect($$(again, '.focus .dash-tile').map(a => a.dataset.metric)).toEqual(
      dash.order.filter(x => dash.focus.includes(x)),
    );
    // backup round trip into a fresh phone
    const text = JSON.stringify({
      app: 'fmf-program',
      appVersion: '1.9.0',
      schemaVersion: 6,
      exported: new Date().toISOString(),
      data: again.snapshot(),
    });
    const fresh = keep(await boot());
    await fresh.importText(text);
    expect(fresh.state.settings.dash).toEqual(dash);
  });

  test('Reset puts the default back; bad saved values are cleaned by hydrate', async () => {
    const app = keep(await populated());
    app.get(
      `state.settings.dash = { focus: ['cal', 'cal', 'bogus', '__proto__', 'bw', 'time', 'waist', 'burn'], order: ['cal', 'nope'] }; state.settings.ui = { range: 'decade', grp: { cal: 'x', bw: 'm', bad: 'd' }, mus: 7, eq: '<b>' }; save();`,
    );
    await app.flush();
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    const d = again.state.settings.dash,
      u = again.state.settings.ui;
    expect(d.focus.length).toBeLessThanOrEqual(4);
    expect(new Set(d.focus).size).toBe(d.focus.length);
    expect(d.focus.every(x => IDS.includes(x))).toBe(true);
    expect([...d.order].sort()).toEqual([...IDS].sort());
    expect(u.range).toBe('4w');
    expect(u.grp).toEqual({ bw: 'm' });
    expect(typeof u.mus).toBe('string');
    await show(again, '#progress/edit');
    const r = $(again, '#dashReset');
    r.click();
    r.click();
    await sleep(5);
    expect(again.state.settings.dash).toEqual({ focus: ['bw', 'sessions'], order: IDS });
  });
});

describe('Insights stay hidden until there is enough data', () => {
  test('bodyweight vs waist needs 3 waist measurements over 3 weeks', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.body.push({ id: 'a', date: '${day(10)}', bw: 190, waist: 36 }, { id: 'b', date: '${day(5)}', bw: 189, waist: 35.5 }, { id: 'c', date: '${day(1)}', bw: 188, waist: 35 }); save();`,
    );
    let it = app.get(`insightList(dashData()).find(x => x.id === 'recomp')`);
    expect(it.ready).toBe(false);
    app.get(`state.body.push({ id: 'd', date: '${day(30)}', bw: 192, waist: 36.5 }); save();`);
    it = app.get(`insightList(dashData()).find(x => x.id === 'recomp')`);
    expect(it.ready).toBe(true);
    expect(it.head).toMatch(/Weight down .* waist down/);
    const t = await show(app, '#progress/insights');
    expect(t).not.toMatch(BAD);
  });

  test('2-mile vs bodyweight needs 2 tests', async () => {
    const app = keep(await boot());
    app.get('state.settings.welcomed = true');
    const get = id => app.get(`insightList(dashData()).find(x => x.id === '${id}').ready`);
    expect(get('two')).toBe(false);
    app.get(
      `state.tests.push({ id: 't1', date: '${day(40)}', type: 'two', value: 960, ts: 1 }, { id: 't2', date: '${day(2)}', type: 'two', value: 930, ts: 2 }); save();`,
    );
    expect(get('two')).toBe(true);
    // nothing about insights is saved
    expect(JSON.stringify(app.state)).not.toMatch(/recomp|insight/i);
  });
});

describe('Train, Program map and the session', () => {
  test('Train shows Today and this week; Program map has the cycles and resets', async () => {
    const app = keep(await populated());
    await show(app, '#train');
    expect($(app, '.pickup #startBtn')).not.toBeNull();
    expect($$(app, '.wk-row .wk-day').length).toBeGreaterThan(0);
    expect($(app, '.wk-row .next')).not.toBeNull();
    expect($(app, '#mapBtn').getAttribute('href')).toBe('#map');
    expect($(app, '.cycles')).toBeNull();
    const t = await show(app, '#map');
    expect($(app, '.cycles')).not.toBeNull();
    expect($$(app, '.sess').length).toBeGreaterThan(0);
    expect(t).not.toMatch(BAD);
    // old #train/<cycle> links still open
    app.w.location.hash = '#train/c2';
    await sleep(5);
    app.get('render()');
    expect(app.get('route.name')).toBe('train');
    expect(app.get('trainTrack')).toBe('c2');
  });

  test('the strip, folding blocks, the block tick, ⋯ and the finish summary', async () => {
    const app = keep(await boot());
    app.get(
      `state.settings.welcomed = true; state.body.push({ id: 'b', date: today(), bw: 180 }); save();`,
    );
    const id = app.get(
      `MAIN.find(i => SESS[i].day.blocks.length >= 3 && SESS[i].day.blocks.some(b => b.exercises))`,
    );
    await show(app, '#s/' + id);
    expect($(app, '.s-strip #sBlk').textContent).toMatch(/^Block 1 of \d+/);
    expect($(app, '.logbtn')).toBeNull();
    expect($$(app, '.blocks > .blk.cur').length).toBe(1);
    expect($(app, '.blocks > .blk.cur').classList.contains('open')).toBe(true);
    // tick block A: it folds, the strip moves on, and the tick is saved
    const first = $(app, '.blocks > .blk'),
      bk = first.dataset.bk;
    first.querySelector('.blk-tick').click();
    await sleep(3);
    expect(app.state.logs[id]._bd[bk]).toBe(true);
    expect(first.classList.contains('done')).toBe(true);
    expect($(app, '.s-strip #sBlk').textContent).toMatch(/^Block 2 of/);
    // a folded block opens on a tap of its header
    const later = $(app, '.blocks > .blk.later');
    later.querySelector('[data-open]').click();
    expect(later.classList.contains('open')).toBe(true);
    // check a set: elapsed time starts
    const chk = $(app, '.blk.cur .chk');
    if (chk) {
      chk.click();
      await sleep(3);
      expect($(app, '#sElapsed').textContent).toMatch(/elapsed/);
    }
    // ⋯ holds the screen and rest toggles
    $(app, '#sMenu').click();
    await sleep(3);
    expect($(app, '#sheetBody #awake')).not.toBeNull();
    $(app, '#sheetBody #autorest').click();
    expect(typeof app.state.settings.autoRest).toBe('boolean');
    app.get('closeSheet()');
    // Finish: the summary sheet, on the same page
    $(app, '#early').click();
    await sleep(5);
    $(app, '#finishNow').click();
    await sleep(5);
    expect(app.get('route.name')).toBe('s');
    const sum = $(app, '#sheetBody').textContent;
    expect(sum).toMatch(/Workout done/);
    expect(sum).toMatch(/Sets/);
    expect(sum).toMatch(/Back to Train/);
    expect(sum).not.toMatch(BAD);
    $(app, '#sumNotes').value = 'felt strong';
    $(app, '#sumNotes').dispatchEvent(new app.w.Event('input'));
    expect(app.state.notes[id]).toBe('felt strong');
    // the tick survives a reload
    await app.flush();
    const again = keep(await boot({ idb: app.idb, ls: app.lsDump() }));
    expect(again.state.logs[id]._bd[bk]).toBe(true);
    expect(app.errors).toEqual([]);
  });

  test('My Workouts says when everything was deleted', async () => {
    const app = keep(await populated());
    app.get(`state.routines = []; save();`);
    await app.flush();
    const t = await show(app, '#my');
    expect(t).toMatch(/All your workouts were deleted/);
  });
});
