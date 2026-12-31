// 30. v1.26.0: the welcome page. Who sees it, and that its copies of the program still match the app.
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { modulesAsScripts } from './app-scripts.js';
import { APP, boot, populated } from './harness.js';

const read = f => fs.readFileSync(path.join(APP, f), 'utf8');
const html = read('welcome/index.html');
const welcomeScripts = modulesAsScripts(APP, 'welcome/js/welcome.js');
let app, page;
const text = (sel, root = page.document) =>
  [...root.querySelectorAll(sel)].map(e => e.textContent.trim());

beforeAll(async () => {
  app = await boot();
  const dom = new JSDOM(html, {
    url: 'https://jsquared6.github.io/fmf-program/welcome/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  page = dom.window;
  page.matchMedia = q => ({ matches: false, media: q });
  page.ResizeObserver = class {
    observe() {}
  };
  for (const [file, code] of welcomeScripts)
    new vm.Script(code, { filename: file }).runInContext(dom.getInternalVMContext());
});
afterAll(() => {
  app.close();
  page.close();
});

describe('who gets the welcome page', () => {
  // js/gate.js alone, in a made-up browser
  const gate = async ({
    hash = '',
    search = '',
    standalone = false,
    online = true,
    ls = {},
    ss = {},
    dbs = [],
    framed = false,
    started = false,
  } = {}) => {
    const went = [],
      store = o =>
        Object.assign(
          Object.create({
            getItem(k) {
              return k in this ? this[k] : null;
            },
            setItem(k, v) {
              this[k] = v;
            },
          }),
          o,
        );
    const w = {
      matchMedia: () => ({ matches: standalone }),
      navigator: { onLine: online },
      location: { protocol: 'https:', hash, search, replace: u => went.push(u) },
      localStorage: store(ls),
      sessionStorage: store(ss),
      indexedDB: { databases: async () => dbs.map(name => ({ name })) },
      URLSearchParams,
      fmfStarted: started,
    };
    w.window = w;
    w.self = w;
    w.top = framed ? {} : w;
    vm.runInNewContext(read('js/gate.js') + ';globalThis.Gate = Gate;', w);
    await new Promise(r => setTimeout(r, 5));
    return { went, visitor: w.Gate.visitor() };
  };
  test('a first visit in a browser goes there, once per tab', async () => {
    const g = await gate();
    expect(g.went).toEqual(['welcome/']);
    expect(g.visitor).toBe(false);
  });
  test.each([
    ['the home screen app', { standalone: true }],
    ['a link into a screen', { hash: '#s/c1-0-0' }],
    ['?app', { search: '?app' }],
    ['no signal', { online: false }],
    ['a second time in this tab', { ss: { 'fmf-gate': '1' } }],
    ['saved data on this phone', { ls: { 'fmf-meta': '{}' } }],
    ['saved data in the database', { dbs: ['fmf-program'] }],
    ['a frame', { framed: true }],
    ['the app already starting', { started: true }],
  ])('%s opens the app', async (_, o) => {
    expect((await gate(o)).went).toEqual([]);
  });
  test('another app on the same site does not count as saved data', async () => {
    expect((await gate({ ls: { 'calorie-x': '1' }, dbs: ['calories'] })).went).toEqual([
      'welcome/',
    ]);
  });

  // start() in js/app/start.js decides when something is already stored
  const decide =
    'Gate.visitor = () => true; window.__went = 0; Gate.go = () => { window.__went++; return true; };';
  const start = async o => {
    const a = await boot({ ...o, early: w => w.eval(decide) });
    const n = a.get('window.__went');
    return { a, n };
  };
  test('someone who opened the app but never started still gets it; anyone with data never does', async () => {
    const seen = await boot();
    seen.get('state.settings.splashSeen = true; save()');
    await seen.flush();
    const r = await start({ idb: seen.idb, ls: seen.lsDump() });
    expect(r.n).toBe(1);
    r.a.close();
    seen.close();
    const full = await populated();
    await full.flush();
    const f = await start({ idb: full.idb, ls: full.lsDump() });
    expect(f.n).toBe(0);
    expect(f.a.w.document.querySelector('#view').textContent).toMatch(/\w/);
    f.a.close();
    full.close();
    const one = await boot();
    one.get("state.body.push({ id: 'b', date: today(), bw: 180 }); save()");
    await one.flush();
    const b = await start({ idb: one.idb, ls: one.lsDump() });
    expect(b.n).toBe(0);
    b.a.close();
    one.close();
  });
  test.each([
    ['a library workout ticked off', "state.libDone['x-0-0'] = [today()]"],
    ['a changed setting', "state.settings.theme = 'dark'"],
    ['a name', "state.profile.first = 'Al'"],
    ['a goal', "state.goals.squat = '300'"],
  ])('%s counts as started', async (_, js) => {
    const one = await boot();
    one.get(js + '; save()');
    await one.flush();
    const b = await start({ idb: one.idb, ls: one.lsDump() });
    expect(b.n).toBe(0);
    b.a.close();
    one.close();
  });
  test('when the database cannot be opened, the app opens', () => {
    expect(app.get('hasStarted(hydrate(null))')).toBe(false);
    expect(
      app.get(
        '(() => { const d = DB.db; DB.db = null; const r = hasStarted(hydrate(null)); DB.db = d; return r; })()',
      ),
    ).toBe(true);
  });
});

describe('the page itself', () => {
  test('strict CSP, the same as the app, with nothing inline', () => {
    const csp = s => s.match(/Content-Security-Policy" content="([^"]+)"/)[1];
    expect(csp(html)).toBe(csp(read('index.html')));
    for (const f of ['welcome/index.html', ...welcomeScripts.map(([file]) => file)]) {
      const s = read(f);
      expect(s.match(/\sstyle\s*=\s*["'`$]/g), f).toBeNull();
      expect(s, f).not.toMatch(/<style[\s>]|\son(click|load|error|input)\s*=\s*["']/i);
    }
    expect(html.match(/<script(?![^>]*src=)/)).toBeNull();
  });
  test('built from elements, never from markup strings', () => {
    for (const [f] of welcomeScripts)
      expect(read(f), f).not.toMatch(
        /innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser/,
      );
  });
  test('every file it links to exists, and nothing points outside', () => {
    const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)]
      .map(m => m[1])
      .concat([...read('welcome/welcome.css').matchAll(/url\(([^)]+)\)/g)].map(m => m[1]));
    expect(refs.length).toBeGreaterThan(25);
    for (const r of refs) {
      expect(r).not.toMatch(/^https?:|^data:/);
      expect(fs.existsSync(path.join(APP, 'welcome', r.split('?')[0])), r).toBe(true);
    }
    expect(text('a').length).toBeGreaterThan(10);
    expect(
      [...page.document.querySelectorAll('a[href^="../?"], a[href="../"]')].every(
        a => a.getAttribute('href') === '../?app',
      ),
    ).toBe(true);
  });
  test('it stays out of the offline install, and gate.js is in it', () => {
    const assets = read('sw.js').match(/const ASSETS = \[[^\]]*\]/)[0];
    expect(assets).not.toMatch(/'welcome\//);
    expect(assets).toMatch(/'js\/gate\.js'/);
  });
  test('Get the app shows the steps when the browser has no install prompt', () => {
    const d = page.document.querySelector('#how');
    d.showModal = function () {
      this.open = true;
    };
    page.document.querySelector('[data-get]').click();
    expect(d.open).toBe(true);
    expect(d.textContent).toMatch(/on your phone/);
  });
});

describe('its copies match the app', () => {
  test('Week 1 of every cycle: every day, block, exercise and round', () => {
    page.eval('WEEKS').forEach((week, c) =>
      week.forEach(([, session, rows], d) => {
        const day = app.get(`SESS['c${c + 1}-0-${d}'].day`),
          at = `cycle ${c + 1}, day ${d + 1}`;
        expect(session, at).toBe(day.session);
        expect(rows.length, at).toBe(day.blocks.length);
        day.blocks.forEach((b, i) => {
          const [amount, moves] = rows[i];
          if (b.exercises && b.exercises.length) {
            expect(
              moves.map(m => m[0]),
              `${at}, block ${i + 1}`,
            ).toEqual(b.exercises.map(e => e.name));
            if (/^\d+$/.test(b.rounds || ''))
              expect(amount, `${at}, block ${i + 1}`).toMatch(new RegExp(`^${b.rounds} `));
          } else if (/^\d+$/.test(b.sets || ''))
            expect(amount, `${at}, block ${i + 1}`).toMatch(new RegExp(`^${b.sets}\\b`));
        });
      }),
    );
  });
  test('all the Gut Checks, by name', () => {
    expect(page.eval('GUT_CHECKS').map(g => g[1])).toEqual(
      app.get('TY.gut.groups.flatMap(g => g.items.map(i => i.title))').map(t => t.trim()),
    );
  });
  test('the three tiers, for men and women', () => {
    const T = app.get('TESTS'),
      key = {
        'Push-ups': 'pushups',
        'Sit-ups': 'situps',
        'Strict pull-ups': 'pullups',
        Plank: 'plank',
        '2-mile run': 'two',
        '400m run': 'run400',
        '4-mile ruck': 'ruck',
        '10-minute snatch test': 'snatch',
        'Bench press': 'bench',
        'Back squat': 'squat',
        'Hex bar deadlift': 'hex',
        'Broad jump': 'broad',
      };
    const num = s => {
      const m = s.match(/(\d+):(\d+)/);
      return m ? +m[1] * 60 + +m[2] : parseFloat(s.replace(/^\D+/, ''));
    };
    expect(Object.values(key).sort()).toEqual(
      Object.keys(T)
        .filter(k => T[k].tiers)
        .sort(),
    );
    for (const g of ['M', 'F']) {
      page.document.querySelector('#st' + g).click();
      const rows = [...page.document.querySelectorAll('#tiers tr:not(.grp)')];
      expect(rows).toHaveLength(12);
      for (const r of rows) {
        const n = r.querySelector('th').firstChild.textContent;
        expect(
          [...r.querySelectorAll('td')].map(c => num(c.textContent)),
          `${n} ${g}`,
        ).toEqual([...T[key[n]].tiers[g]]);
      }
    }
  });
  test('the Combine try-out scores like the app', () => {
    const keys = ['run', 'dl', 'carry', 'pp', 'gu', 'pu'];
    for (const g of ['M', 'F']) {
      page.document.querySelector('#br' + g).click();
      keys.forEach((k, i) => {
        const el = page.document.querySelector('#ev' + i),
          timed = i === 0 || i === 2;
        for (let v = +el.min; v <= +el.max; v += +el.step) {
          el.value = v;
          el.dispatchEvent(new page.Event('input', { bubbles: true }));
          const real = timed ? +el.min + +el.max - v : v;
          expect(
            parseInt(el.parentNode.querySelector('strong').textContent),
            `${k} ${real} ${g}`,
          ).toBe(app.get(`cbPoints('${k}', ${real}, '${g}')`));
        }
      });
    }
  });
  test('the manuals: name, pages and file', () => {
    const li = [...page.document.querySelectorAll('#mn li')],
      M = app.get('MANUALS');
    expect(li).toHaveLength(M.length);
    M.forEach((m, i) => {
      expect(li[i].querySelector('h4').textContent).toBe(`${m.number}. ${m.name}`);
      expect(li[i].querySelector('p').textContent).toBe(`${m.sub}, ${m.pages} pages`);
      expect(li[i].querySelector('a').getAttribute('href')).toBe('../manuals/' + m.file);
    });
  });
});
