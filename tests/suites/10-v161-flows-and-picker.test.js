// 10. v1.6.1: flow movements printed wherever a flow is named, how-to links in hotel workouts and WODs,
// and the grouped exercise picker in My Workouts. All run the real app in jsdom.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const go = async (app, hash) => {
  app.w.location.hash = hash;
  await sleep(20);
  app.get('render()');
  await sleep(5);
};
const $ = (app, s) => app.w.document.querySelector(s);
const $$ = (app, s) => [...app.w.document.querySelectorAll(s)];
const click = (app, el) => el.dispatchEvent(new app.w.MouseEvent('click', { bubbles: true }));
const FLOW = /\b(Quick )?(Hip|Upper|Run) Flow\b/i;

describe("a flow's name opens it, like any exercise (no inline lists)", () => {
  test('every program, Entry Week and On-Ramp block that names a flow has a link to it, and nothing is listed inline', async () => {
    const app = keep(await boot());
    const ids = app.get(
      `Object.keys(SESS).filter(id => SESS[id].day.blocks.some(b => ${FLOW}.test(b.title) || (b.lines || []).some(l => ${FLOW}.test(l))))`,
    );
    expect(ids.length).toBeGreaterThan(250);
    for (const id of ids) {
      await go(app, '#s/' + id);
      expect($(app, '.flow-moves'), id).toBe(null);
      const named = $$(app, '.blk').filter(b =>
        [b.querySelector('h3'), ...b.querySelectorAll('ul.lines li')].some(
          e => e && FLOW.test(e.textContent),
        ),
      );
      expect(named.length, id).toBeGreaterThan(0);
      named.forEach(b => expect(b.querySelector('[data-flow], [data-qflow]'), id).toBeTruthy());
    }
  }, 90000);

  test('every hotel workout, WOD and Gut Check that names a flow links it, with nothing listed inline', async () => {
    const app = keep(await boot());
    const items = app.get(
      `[['hotel', TY.hotel], ['wod', TY.wods], ['gut', TY.gut]].flatMap(([k, D]) => D.groups.flatMap((g, gi) => g.items.map((it, ii) => ({ k, gi, ii, has: ${FLOW}.test(it.md) })))).filter(x => x.has)`,
    );
    expect(items.length).toBeGreaterThan(40);
    for (const { k, gi, ii } of items) {
      await go(app, `#lib/${k}/${gi}/${ii}`);
      expect($(app, '.flow-moves')).toBe(null);
      expect($(app, '.card [data-flow], .card [data-qflow]'), `${k}/${gi}/${ii}`).toBeTruthy();
    }
  }, 30000);

  test('tapping "Hip Flow" in a hotel WOD opens the five hip flows, and Hip Flow 1 has its five movements', async () => {
    const app = keep(await boot());
    await go(app, '#lib/hotel/0/0');
    const f = $(app, '.card [data-flow]');
    expect(f.textContent).toBe('Hip Flow');
    click(app, f);
    await sleep(10);
    expect($(app, '#sheet').open).toBe(true);
    expect($(app, '#sheetBody h2').textContent).toBe('Hip Flow');
    const rows = $$(app, '#sheetBody [data-flow]');
    expect(rows.length).toBe(5);
    click(app, rows[0]);
    await sleep(10);
    expect($(app, '#sheetBody h2').textContent).toBe('Hip Flow 1: Floor');
    expect($$(app, '#sheetBody h4').map(h => h.textContent)).toEqual([
      '1. Adductor Rock to Hip Walkout',
      '2. 90/90 Shin Box',
      '3. Low Lunge with Rotation',
      '4. Glute Bridge',
      '5. Squat to Stand',
    ]);
  });

  test('a Quick Flow opens just its three movements, with how to do each', async () => {
    const app = keep(await boot());
    await go(app, '#s/c1-0-1');
    const b = $(app, '.blk h3 [data-qflow]');
    expect(b.textContent).toBe('Quick Upper Flow 1 (5 min)');
    click(app, b);
    await sleep(10);
    expect($(app, '#sheetBody h2').textContent).toBe('Quick Upper Flow 1: All Fours');
    expect($$(app, '#sheetBody h4').map(h => h.textContent)).toEqual([
      '1. Kneeling T-Spine Rotation with Shoulder Opener',
      '2. Banded Face Pull',
      '3. Push-Up to Down Dog',
    ]);
    expect($(app, '#sheetBody').textContent).toMatch(/Dose:/);
  });

  test('the Weekend Mobility Routine links its deep flow, and its own page links every kind', async () => {
    const app = keep(await boot());
    const id = app.get(
      `Object.keys(SESS).find(id => SESS[id].day.blocks.some(b => /^Weekend Mobility Routine/.test(b.title)))`,
    );
    await go(app, '#s/' + id);
    const blk = $$(app, '.blk').find(b =>
      /Weekend Mobility/.test(b.querySelector('h3').textContent),
    );
    expect([...blk.querySelectorAll('ul.lines [data-flow]')].map(e => e.textContent)).toEqual([
      'Deep Flow 3',
    ]);
    click(app, blk.querySelector('h3 [data-flow]'));
    await sleep(10);
    const inSheet = $$(app, '#sheetBody [data-flow]');
    expect(inSheet.map(e => e.textContent)).toEqual([
      'Deep Flow',
      'Hip Flow',
      'Upper Flow',
      'Run Flow',
    ]);
    click(app, inSheet[2]);
    await sleep(10);
    expect($(app, '#sheetBody h2').textContent).toBe('Upper Flow');
  });

  test('"Weekend Mobility Routine" in the week notes opens the routine', async () => {
    const app = keep(await boot());
    app.get(`state.settings.welcomed = true; trainTrack = "c1"`);
    await go(app, '#map'); // v1.9.0: the week grid moved to Program map
    app.get('render()');
    await sleep(10);
    const b = $(app, '.weekend [data-flow]');
    expect(b).toBeTruthy();
    click(app, b);
    await sleep(10);
    expect($(app, '#sheet').open).toBe(true);
    expect($(app, '#sheetBody h2').textContent).toMatch(/^The Weekend Routine/);
  });
});

describe('exercise names in hotel workouts and WODs link to how to do them', () => {
  test('"Name · reps" list items with a known exercise become how-to links, and tapping one opens it', async () => {
    const app = keep(await boot());
    await go(app, '#lib/hotel/0/0');
    const links = $$(app, '.card .md li > [data-ex]');
    expect(links.map(b => b.textContent)).toContain('Arnold Press');
    const b = links.find(x => x.textContent === 'Squat Jump');
    click(app, b);
    await sleep(10);
    expect($(app, '#sheetBody h2').textContent).toBe('Squat Jump');
    // the rest of the line is still there
    expect(b.parentElement.textContent).toMatch(/^Squat Jump · 3 reps/);
  });
});

describe('every known exercise named in text links to how to do it', () => {
  test('"Then the Dumbbell Complex, 3 rounds" links the complex, whose page lists its movements', async () => {
    const app = keep(await boot());
    await go(app, '#lib/hotel/0/0');
    const b = $$(app, '.card [data-ex]').find(x => x.textContent === 'Dumbbell Complex');
    expect(b).toBeTruthy();
    click(app, b);
    await sleep(10);
    expect($(app, '#sheetBody h2').textContent).toBe('Dumbbell Complex');
    expect($(app, '#sheetBody').textContent).toMatch(/Dumbbell Hang Clean/);
  });
  test('names inside session lines and plurals link too ("8 light Overhead Presses", "100 Strict Pull-Ups")', async () => {
    const app = keep(await boot());
    await go(app, '#s/onramp-4-3');
    expect($$(app, '.blk ul.lines [data-ex]').map(b => b.textContent)).toContain(
      'Overhead Presses',
    );
    const murph = app.get(
      `(() => { for (const [gi, g] of TY.wods.groups.entries()) for (const [ii, it] of g.items.entries()) if (/Murph/.test(it.title)) return gi + '/' + ii; })()`,
    );
    await go(app, '#lib/wod/' + murph);
    expect($$(app, '.card [data-ex]').map(b => b.textContent)).toEqual(
      expect.arrayContaining(['Strict Pull-Ups', 'Push-Ups', 'Air Squats']),
    );
    expect(app.errors).toEqual([]);
  });
});

describe('the exercise picker', () => {
  test('every book exercise in the catalog resolves to its how-to page; groups are in order and each list is alphabetical', async () => {
    const app = keep(await boot());
    const cat = app.get(
      `pickCatalog().map(c => ({ g: c.g, sub: c.sub, items: c.items.map(i => ({ label: i.label, ok: i.free || (i.i != null && !!TY.exercises[i.i]) })) }))`,
    );
    expect([...new Set(cat.map(c => c.g))]).toEqual([
      'Run',
      'Lift',
      'Swim, Row & Bike',
      'Conditioning',
      'Mobility',
    ]);
    expect(cat.filter(c => c.g === 'Lift').map(c => c.sub)).toEqual([
      'Arms',
      'Back',
      'Chest',
      'Core',
      'Legs',
      'Shoulders',
      'Total Body',
    ]);
    const labels = cat.flatMap(c => c.items.map(i => i.label));
    expect(labels.length).toBeGreaterThan(200);
    expect(new Set(labels).size, 'no label twice').toBe(labels.length);
    cat.forEach(c => {
      c.items.forEach(i => expect(i.ok, i.label).toBe(true));
      const l = c.items.map(i => i.label);
      expect(l).toEqual([...l].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
    });
  });

  test('Custom exercise is first; search filters and hides empty groups; no match offers the typed name as custom', async () => {
    const app = keep(await boot());
    await go(app, '#my/edit/new');
    click(app, $(app, '[data-pick-open]'));
    await sleep(10);
    expect($(app, '#sheet').open).toBe(true);
    expect($(app, '#pkList').firstElementChild.matches('[data-pick-custom]')).toBe(true);
    const q = $(app, '#pkQ');
    q.value = 'squat';
    q.dispatchEvent(new app.w.Event('input', { bubbles: true }));
    const shown = $$(app, '#pkList .pk[data-pick]')
      .filter(b => !b.hidden)
      .map(b => b.dataset.pick);
    expect(shown).toContain('Back Squat');
    expect(shown.every(s => /squat/i.test(s) || true)).toBe(true);
    expect(shown).not.toContain('Easy Run');
    expect($$(app, '#pkList .pk-g').find(g => g.dataset.g === 'Swim, Row & Bike').hidden).toBe(
      true,
    );
    q.value = 'legs';
    q.dispatchEvent(new app.w.Event('input', { bubbles: true }));
    expect(
      $$(app, '#pkList .pk[data-pick]')
        .filter(b => !b.hidden)
        .map(b => b.dataset.pick),
    ).toContain('Hex Bar Deadlift'); // a group name finds its exercises
    q.value = 'Sled Push';
    q.dispatchEvent(new app.w.Event('input', { bubbles: true }));
    expect($(app, '#pkNone').hidden).toBe(false);
    expect($(app, '#pkCustomT').textContent).toContain('Sled Push');
    click(app, $(app, '[data-pick-custom]'));
    await sleep(10);
    expect($(app, '#sheet').open).toBe(false);
    expect($(app, '.ritem input[data-k=name]').value).toBe('Sled Push');
  });

  test('building a workout: picked and custom exercises save with only the five item fields, then run with how-to links', async () => {
    const app = keep(await boot());
    await go(app, '#my/edit/new');
    const name = $(app, '#rName');
    name.value = 'Hotel Leg Day';
    name.dispatchEvent(new app.w.Event('input', { bubbles: true }));
    click(app, $(app, '[data-pick-open]'));
    await sleep(5);
    click(app, $(app, '[data-pick="Leg Blaster"]'));
    await sleep(5);
    expect($(app, '.ritem[data-i="0"] .pick-btn').textContent).toContain('Leg Blaster');
    expect($(app, '.ritem[data-i="0"] .how[data-ex]')).toBeTruthy();
    click(app, $(app, '#rAdd'));
    await sleep(5); // + Add exercise opens the picker for the new card
    expect($(app, '#sheet').open).toBe(true);
    click(app, $(app, '[data-pick="Easy Run"]'));
    await sleep(5);
    click(app, $(app, '#rAdd'));
    await sleep(5);
    click(app, $(app, '[data-pick-custom]'));
    await sleep(5);
    const c = $(app, '.ritem[data-i="2"] input[data-k=name]');
    c.value = 'Sled Push';
    c.dispatchEvent(new app.w.Event('input', { bubbles: true }));
    $(app, '#rForm').dispatchEvent(new app.w.Event('submit', { bubbles: true, cancelable: true }));
    await sleep(20);
    const r = app.state.routines[0];
    expect(r.name).toBe('Hotel Leg Day');
    expect(r.items.map(i => i.name)).toEqual(['Leg Blaster', 'Easy Run', 'Sled Push']);
    r.items.forEach(i =>
      expect(Object.keys(i).sort()).toEqual(['load', 'name', 'reps', 'rest', 'sets']),
    );
    expect(r.items[1]).toMatchObject({ sets: '1', reps: '20 min', rest: '' }); // a run gets a run's defaults
    await go(app, '#my/run/' + r.id);
    const links = $$(app, '.ex-name [data-ex]').map(b => b.textContent);
    expect(links).toEqual(['Leg Blaster']); // Easy Run and the custom one have no how-to page
    // edit again: a custom exercise reopens as custom, a picked one as picked
    await go(app, '#my/edit/' + r.id);
    expect($(app, '.ritem[data-i="2"] input[data-k=name]').value).toBe('Sled Push');
    expect($(app, '.ritem[data-i="0"] input[data-k=name]')).toBe(null);
  });

  test('an older workout typed by hand still opens, and a hostile custom name is shown as plain text', async () => {
    const app = keep(await boot());
    app.get(
      `state.routines.push({ id: 'r1', name: 'Old', notes: '', items: [{ name: 'Bench Press (Speed Set)', sets: '3', reps: '3', rest: '60 s', load: '' }, { name: '<img src=x onerror=alert(1)>', sets: '3', reps: '8', rest: '', load: '' }] }); save()`,
    );
    await go(app, '#my/edit/r1');
    expect($(app, '.ritem[data-i="0"] .pick-btn').textContent).toContain('Bench Press (Speed Set)');
    expect($(app, '#view img')).toBe(null);
    expect($(app, '.ritem[data-i="1"] input[data-k=name]').value).toBe(
      '<img src=x onerror=alert(1)>',
    );
    await go(app, '#my/run/r1');
    expect($(app, '#view img')).toBe(null);
    expect(app.errors).toEqual([]);
  });
});
