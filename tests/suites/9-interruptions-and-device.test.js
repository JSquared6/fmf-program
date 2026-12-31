// 9. Mid-workout interruptions and device APIs: backgrounding, a locked screen during timers, rapid double taps,
// the Wake Lock (one real lock, released when no workout needs it), storage edge cases, and audio/vibration that
// isn't there or is asleep. All run the real app in jsdom.
import { describe, test, expect, afterEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { boot, populated, sleep } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);
const go = async (app, hash) => {
  app.w.location.hash = hash;
  await sleep(30);
};
const $ = (app, s) => app.w.document.querySelector(s);
const blobText = (w, blob) =>
  new Promise((res, rej) => {
    const r = new w.FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsText(blob);
  });
// The first session (in program order) whose screen has `sel`: a set with a rest after it, or a Mark complete button.
async function sessionWith(app, sel) {
  for (const id of app.get('Object.keys(SESS)')) {
    await go(app, '#s/' + id);
    if ($(app, sel)) return id;
  }
  throw new Error('no session has ' + sel);
}

// The phone's clock, moved by hand: every timer in the app reads Date.now().
function clock(app) {
  let off = 0;
  const real = app.w.Date.now.bind(app.w.Date);
  app.w.Date.now = () => real() + off;
  return {
    jump: s => {
      off += s * 1000;
    },
  };
}
// Lock the screen / switch apps, and come back.
function screen(app) {
  let hidden = false;
  const d = app.w.document;
  Object.defineProperty(d, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(d, 'visibilityState', {
    configurable: true,
    get: () => (hidden ? 'hidden' : 'visible'),
  });
  const fire = () => d.dispatchEvent(new app.w.Event('visibilitychange'));
  return {
    lock() {
      hidden = true;
      fire();
    },
    unlock() {
      hidden = false;
      fire();
    },
  };
}
// A stand-in Wake Lock that tracks which locks are really held. `delay` makes the phone slow to answer.
function fakeWake(app, { delay = 0, reject = null } = {}) {
  const w = app.w,
    log = { requests: 0, held: new Set() };
  Object.defineProperty(w.navigator, 'wakeLock', {
    configurable: true,
    value: {
      request(type) {
        log.requests++;
        if (reject) return Promise.reject(new w.DOMException(reject, 'NotAllowedError'));
        const s = new w.EventTarget();
        s.type = type;
        s.released = false;
        s.release = () => {
          if (!s.released) {
            s.released = true;
            log.held.delete(s);
            s.dispatchEvent(new w.Event('release'));
          }
          return Promise.resolve();
        };
        return new Promise(r =>
          setTimeout(() => {
            log.held.add(s);
            r(s);
          }, delay),
        );
      },
    },
  });
  // what the browser does when the page is hidden: every lock is let go
  log.dropAll = () => [...log.held].forEach(s => s.release());
  return log;
}

describe('wake lock', () => {
  test('a session holds exactly one lock however often it re-renders, and lets it go when you leave', async () => {
    const app = keep(await populated());
    const wl = fakeWake(app);
    await go(app, '#s/c1-0-0');
    await sleep(10);
    for (let i = 0; i < 6; i++) {
      app.get('render()');
      await sleep(5);
    }
    expect(wl.held.size).toBe(1);
    await go(app, '#train');
    await sleep(10);
    expect(wl.held.size).toBe(0);
    expect(app.errors).toEqual([]);
  });

  test('pausing the stopwatch mid-session keeps the screen on; a running stopwatch keeps it on after leaving the session', async () => {
    const app = keep(await populated());
    const wl = fakeWake(app);
    await go(app, '#s/c1-0-0');
    await sleep(10);
    app.get("Clock.start({ mode: 'up' }, 'Run'); Clock.play()");
    await sleep(10);
    app.get('Clock.play()');
    await sleep(10); // pause
    expect(wl.held.size).toBe(1); // the session still wants it
    app.get('Clock.play()');
    await sleep(10); // running again
    await go(app, '#body');
    await sleep(10);
    expect(wl.held.size).toBe(1); // the stopwatch still wants it
    app.get('Clock.close()');
    await sleep(10);
    expect(wl.held.size).toBe(0);
    expect(app.errors).toEqual([]);
  });

  test('a lock the phone grants after the workout ended is handed straight back', async () => {
    const app = keep(await populated());
    const wl = fakeWake(app, { delay: 40 });
    await go(app, '#s/c1-0-0');
    await go(app, '#train'); // left before the phone answered
    await sleep(80);
    expect(wl.requests).toBe(1);
    expect(wl.held.size).toBe(0);
  });

  test('switching apps drops the lock; coming back mid-workout takes it again', async () => {
    const app = keep(await populated());
    const wl = fakeWake(app);
    const scr = screen(app);
    await go(app, '#s/c1-0-0');
    await sleep(10);
    scr.lock();
    wl.dropAll();
    await sleep(10);
    expect(wl.held.size).toBe(0);
    scr.unlock();
    await sleep(10);
    expect(wl.held.size).toBe(1);
    await go(app, '#train');
    scr.lock();
    scr.unlock();
    await sleep(10);
    expect(wl.held.size).toBe(0); // no workout: nothing taken back
  });

  test('a new timer that takes the place of a running one lets the screen sleep until it starts', async () => {
    const app = keep(await populated());
    app.get("Clock.start({ mode: 'up' }, 'Run'); Clock.play()");
    expect(app.get("Awake.why.has('stopwatch')")).toBe(true);
    app.get("Clock.start({ mode: 'up' }, 'Ruck')");
    expect(app.get("Awake.why.has('stopwatch')")).toBe(false);
  });

  test('refused (low battery) or missing Wake Lock never throws', async () => {
    const app = keep(await populated());
    fakeWake(app, { reject: 'battery' });
    await go(app, '#s/c1-0-0');
    await sleep(10);
    expect(await app.get("Awake.on('page')")).toBe(false);
    Object.defineProperty(app.w.navigator, 'wakeLock', { configurable: true, value: undefined });
    expect(await app.get("Awake.on('page')")).toBe(false);
    app.get("Awake.off('page')");
    expect(app.errors).toEqual([]);
  });
});

describe('timers survive a locked screen', () => {
  test('rest timer: locked for 60+ s, it shows the true time the moment the screen is back, and finishes once', async () => {
    const app = keep(await populated());
    const t = clock(app);
    const scr = screen(app);
    app.get("Rest.start(120, 'Rest')");
    scr.lock();
    t.jump(65);
    scr.unlock();
    expect($(app, '#restTime').textContent).toBe('0:55');
    scr.lock();
    t.jump(90);
    scr.unlock();
    expect(app.get('state.timer')).toBe(null);
    expect($(app, '#restBar').hidden).toBe(true);
    expect(app.toast()).toMatch(/Rest over/);
  });

  test('stopwatch intervals: 65 s locked lands in the right round with the overflow carried', async () => {
    const app = keep(await populated());
    const t = clock(app);
    const scr = screen(app);
    app.get(
      "Clock.start({ mode: 'int', work: 30, rest: 15, rounds: 3, sets: 1 }, 'Intervals'); Clock.play()",
    );
    scr.lock();
    t.jump(65);
    scr.unlock();
    // work 30 + rest 15 = 45, so 65 s is 20 s into work round 2
    expect(app.get('state.bt.i')).toBe(2);
    expect(Math.round(app.get('Clock.segElapsed()'))).toBe(20);
    expect(app.errors).toEqual([]);
  });

  test('Combine clock: 5 minutes locked shows 05:00 on return', async () => {
    const app = keep(await populated());
    const t = clock(app);
    const scr = screen(app);
    await go(app, '#combine');
    app.get('clockToggle()');
    scr.lock();
    t.jump(300);
    scr.unlock();
    expect($(app, '#clkTime').textContent).toBe('05:00');
    app.get('clockStop()');
  });

  test('going to the background saves at once (no 150 ms wait a frozen tab might never get)', async () => {
    const app = keep(await populated());
    const scr = screen(app);
    app.get("state.notes['c1-0-0'] = 'saved on lock'; save()");
    scr.lock();
    const { ls } = await app.stored();
    expect(JSON.parse(ls).notes['c1-0-0']).toBe('saved on lock');
  });
});

describe('rapid double taps', () => {
  const REST = '.sets[data-rest]:not([data-test]):not([data-rest=""]) .set .chk:not(.on)';
  const chk = app => $(app, REST);
  test('a double tap on a set leaves it unchecked, unlogged, and cancels the rest it started', async () => {
    const app = keep(await populated());
    await sessionWith(app, REST);
    const b = chk(app);
    expect(b).toBeTruthy();
    const box = b.closest('.sets'),
      k = +b.closest('.set').dataset.k;
    b.click();
    expect(app.get('state.timer')).not.toBe(null);
    b.click();
    expect(b.classList.contains('on')).toBe(false);
    expect(app.get('state.timer')).toBe(null);
    const row = app.get(
      `(state.logs[${JSON.stringify(box.dataset.sid)}] || {})[${JSON.stringify(box.dataset.key)}]`,
    );
    expect(!!(row && row[k] && row[k].ok)).toBe(false);
    b.click(); // a third tap: checked and logged again
    expect(b.classList.contains('on')).toBe(true);
    expect(
      app.get(
        `state.logs[${JSON.stringify(box.dataset.sid)}][${JSON.stringify(box.dataset.key)}][${k}].ok`,
      ),
    ).toBe(true);
    expect(app.errors).toEqual([]);
  });

  test('a rest you adjusted is kept when you uncheck the set', async () => {
    const app = keep(await populated());
    await sessionWith(app, REST);
    const b = chk(app);
    b.click();
    app.get('Rest.add(15)');
    b.click();
    expect(app.get('state.timer')).not.toBe(null);
    app.get('Rest.stop(true)');
  });

  test('twenty taps in a row stay consistent: the button and the log always agree', async () => {
    const app = keep(await populated());
    await sessionWith(app, REST);
    const b = chk(app),
      box = b.closest('.sets'),
      k = +b.closest('.set').dataset.k;
    for (let i = 1; i <= 20; i++) {
      b.click();
      const logged = app.get(
        `!!((state.logs[${JSON.stringify(box.dataset.sid)}] || {})[${JSON.stringify(box.dataset.key)}] || [])[${k}]?.ok`,
      );
      expect(logged).toBe(b.classList.contains('on'));
    }
    expect(b.classList.contains('on')).toBe(false);
    expect(app.get('state.timer')).toBe(null);
    expect(app.errors).toEqual([]);
  });

  test('Finish twice records one completion', async () => {
    const app = keep(await populated());
    const id = await sessionWith(app, '#mainAct'),
      n = app.get('Object.keys(state.done).length');
    $(app, '#early').click();
    const c = $(app, '#finishNow');
    c.click();
    c.click();
    expect(app.get(`state.done[${JSON.stringify(id)}]`)).toBeTruthy();
    expect(app.get('Object.keys(state.done).length')).toBe(n + 1);
    expect(app.errors).toEqual([]);
  });
});

describe('storage edge cases', () => {
  test('settings survive a reload (sound, theme, units, screen-on, rest)', async () => {
    const idb = new IDBFactory();
    const a = keep(await boot({ idb }));
    a.get(
      "Object.assign(state.settings, { sound: false, theme: 'dark', units: 'kg', keepAwake: false, autoRest: false, bracket: 'F' }); save()",
    );
    await a.flush();
    const ls = a.lsDump();
    a.close();
    apps = apps.filter(x => x !== a);
    const b = keep(await boot({ idb, ls }));
    expect(b.get('({ ...state.settings })')).toMatchObject({
      sound: false,
      theme: 'dark',
      units: 'kg',
      keepAwake: false,
      autoRest: false,
      bracket: 'F',
    });
  });

  test('a corrupted or truncated backup is refused and nothing changes', async () => {
    const app = keep(await populated());
    app.get('state.settings.tipShown = true; closeSheet()'); // the first-open tip fires on a timer; keep it out of the comparison
    const before = app.snapshot();
    const good = app.get(
      "JSON.stringify({ app: 'fmf-program', appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, exported: new Date().toISOString(), data: state })",
    );
    for (const bad of [
      good.slice(0, good.length / 2),
      good.replace(/"/g, ''),
      '\u0000\u0001garbage',
      '',
      '{"app":"fmf-program","data":"nope"}',
    ]) {
      const r = await app.importText(bad);
      expect(r.toast).not.toMatch(/Imported|Restored/i);
      expect(app.snapshot()).toEqual(before);
    }
    expect(app.errors).toEqual([]);
  });

  test('v1.6.0 export → import round trip is exact, settings and in-progress timers included', async () => {
    const app = keep(await populated());
    app.get("state.settings.sound = false; Rest.start(90, 'Rest'); save()");
    await app.flush();
    const before = app.snapshot(); // what the file holds (exporting then stamps lastBackup on this phone)
    app.get('exportData()');
    await sleep(50);
    const text = await blobText(app.w, app.urls.created.get(app.urls.clicks[0].href));
    const fresh = keep(await boot());
    await fresh.importText(text);
    const after = fresh.snapshot();
    expect(after.settings).toEqual(before.settings);
    for (const k of [
      'done',
      'logs',
      'notes',
      'tests',
      'combine',
      'food',
      'body',
      'routines',
      'runs',
      'goals',
      'extra',
      'profile',
    ])
      expect(after[k]).toEqual(before[k]);
  });

  test('storage full on both stores: the save-failure warning shows, the app keeps working', async () => {
    const app = keep(await populated());
    const q = () => {
      const e = new app.w.DOMException('full', 'QuotaExceededError');
      throw e;
    };
    app.w.Storage.prototype.setItem = q;
    app.get(
      "DB.db.close(); DB.db = { transaction() { throw new DOMException('full', 'QuotaExceededError'); } }",
    );
    app.get("state.notes['c1-0-0'] = 'x'; save()");
    await sleep(250);
    expect($(app, '#saveWarn').hidden).toBe(false);
    expect($(app, '#saveWarnT').textContent).toMatch(/full|space/i);
    await go(app, '#s/c1-0-0');
    expect($(app, '#view').children.length).toBeGreaterThan(0);
  });
});

describe('audio and vibration that are missing, asleep or broken', () => {
  test('AudioContext that throws on creation, and resume() that rejects: no errors, no unhandled rejections', async () => {
    const app = keep(await boot());
    app.w.AudioContext = class {
      constructor() {
        throw new Error('too many contexts');
      }
    };
    app.w.dispatchEvent(new app.w.Event('pointerdown'));
    expect(() => app.get('Sfx.click(); Sfx.chime(); Sfx.triad(); beep(); pip();')).not.toThrow();
    app.w.AudioContext = class {
      constructor() {
        this.state = 'suspended';
        this.destination = {};
      }
      resume() {
        return Promise.reject(new Error('not allowed'));
      }
      createBuffer() {
        return {};
      }
      createBufferSource() {
        return { connect() {}, start() {} };
      }
    };
    app.get('Sfx.ctx = null');
    app.w.dispatchEvent(new app.w.Event('pointerdown'));
    await sleep(20);
    expect(() => app.get('Sfx.chime(); beep();')).not.toThrow();
    expect(app.errors).toEqual([]);
  });

  test('rest ending while the context is asleep: no sound queued, the toast and timer still finish', async () => {
    const app = keep(await populated());
    const t = clock(app);
    let made = 0;
    app.w.AudioContext = class {
      constructor() {
        this.state = 'suspended';
        this.currentTime = 0;
        this.destination = {};
      }
      resume() {
        return Promise.resolve();
      }
      createBuffer() {
        return {};
      }
      createBufferSource() {
        return { connect() {}, start() {} };
      }
      createOscillator() {
        made++;
        return {};
      }
    };
    app.w.dispatchEvent(new app.w.Event('pointerdown'));
    app.get("Rest.start(30, 'Rest')");
    t.jump(31);
    app.get('Rest.draw()');
    expect(made).toBe(0);
    expect(app.get('state.timer')).toBe(null);
    expect(app.toast()).toMatch(/Rest over/);
  });

  test('navigator.vibrate missing, not a function, or returning false: every haptic call is a no-op', async () => {
    const app = keep(await populated());
    for (const v of [undefined, 'yes', () => false]) {
      Object.defineProperty(app.w.navigator, 'vibrate', { configurable: true, value: v });
      expect(() =>
        app.get('Haptic.tap(); Haptic.alert(); Haptic.win(); Haptic.buzz([1, 2]);'),
      ).not.toThrow();
    }
    await go(app, '#s/c1-0-0');
    $(app, '.set .chk').click();
    expect(app.errors).toEqual([]);
  });
});
