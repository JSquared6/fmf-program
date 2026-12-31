// 25. v1.19.0: one question on first run, numbers that carry over, no blanks, no false finishes, a picture per exercise.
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

describe('first run', () => {
  it.each([
    ['entry', 'entry-0-0'],
    ['onramp', 'onramp-0-0'],
  ])('one tap on %s opens the first workout', async (start, id) => {
    $(`.ob-ans[data-start="${start}"]`).click();
    await sleep(40);
    expect(app.state.settings.welcomed).toBe(true);
    expect(app.state.settings.start).toBe(start);
    expect(app.w.location.hash).toBe('#s/' + id);
    expect(app.get('route.name')).toBe('s');
    expect($('.ob')).toBeNull();
    expect($('#mainAct').textContent).toBe('Start workout');
  });
  it('Female on the first screen sets the loads', async () => {
    $('#obG [data-v=F]').click();
    expect(app.state.settings.bracket).toBe('F');
    expect(app.state.profile.gender).toBe('F');
  });
  it('partway through: Train opens on that week, and the weeks before it are not counted as done', async () => {
    $('#obWhere').click();
    await sleep(40);
    $('[data-from="c2-3-0"]').click();
    await sleep(40);
    expect(app.state.settings.from).toBe('c2-3-0');
    expect(app.get('pickup()')).toBe('c2-3-0');
    expect(Object.keys(app.state.done)).toEqual([]);
    expect($('#startBtn').getAttribute('href')).toBe('#s/c2-3-0');
    await app.flush();
    const again = await boot({ idb: app.idb });
    expect(again.get('pickup()')).toBe('c2-3-0');
    again.dom.window.close();
    app.get("state.done['onramp-0-0'] = today()");
    expect(app.get('pickup()')).toBe('c2-3-0'); // an old half-done On-Ramp doesn't win
    app.get('mainIds().forEach(i => state.done[i] = today()); render()');
    expect($('.pickup').textContent).not.toMatch(/52 weeks/);
    app.get('clearAllDone()');
    expect(app.state.settings.from).toBe('');
    expect(app.get('pickup()')).toBe(app.get('MAIN[0]'));
    expect(
      app.get("hydrate({ done: {}, tests: [], settings: { from: '__proto__' } }).settings.from"),
    ).toBe('');
  });
});

describe('no blanks', () => {
  it('a typed weight shows on the next sets, and never over a planned or typed one', async () => {
    fresh('entry');
    await go('#s/c2-0-1');
    await go('#s/c1-0-0');
    const box = $$('.sets[data-kind="wr"]').find(
      b =>
        b.querySelectorAll('.set').length > 2 &&
        [...b.querySelectorAll('[data-f=w]')].every(i => !i.dataset.base),
    );
    const w = [...box.querySelectorAll('[data-f=w]')];
    type(w[0], 95);
    expect(w.slice(1).map(i => i.placeholder)).toEqual(w.slice(1).map(() => '95'));
    expect(w[1].value).toBe('');
    type(w[1], 105);
    expect(w[2].placeholder).toBe('105');
    box.querySelectorAll('.set')[2].querySelector('[data-f=ok]').click();
    expect(w[2].value).toBe('105');
    const saved = app.state.logs['c1-0-0'][box.dataset.key][2];
    expect(+saved.w).toBe(105);
    expect(saved.ok).toBe(true); // the grey number is what gets saved
  });
  it('no workout shows a percentage of something without a number or a way to give it', () => {
    fresh('entry');
    const bad = JSON.parse(
      app.get(`(() => { const out = []; for (const id in SESS) { const d = document.createElement('div'); d.innerHTML = viewSession(id);
      d.querySelectorAll('.blk').forEach(b => { if (b.querySelector('.ask:not([hidden]), .add-num')) return;
        const m = /.{0,30}\\d% of (?!top speed).{0,40}/.exec(b.textContent.replace(/\\s+/g, ' ')); if (m && !b.querySelector('.calc')) out.push(id + ': ' + m[0]); }); } return JSON.stringify(out); })()`),
    );
    expect(bad).toEqual([]);
  });
  it('the button asks for the number, checks it, and fills it in on the spot', async () => {
    fresh('onramp');
    await go('#s/onramp-0-0');
    const btn = $('[data-bk=D] [data-num="ort:0"]');
    btn.click();
    const send = v => {
      $('#numVal').value = v;
      $('#numForm').dispatchEvent(new app.w.Event('submit', { bubbles: true, cancelable: true }));
    };
    send('abc');
    expect($('#numForm')).not.toBeNull();
    expect(app.toast()).toMatch(/whole number/);
    send('30');
    expect($('[data-bk=D] .calc').textContent).toBe('→ 9 reps');
    expect($('[data-bk=D] [data-num="ort:0"]')).toBeNull();
  });
  it('a half squat asks for the back squat, and a line about bodyweight asks for that', async () => {
    fresh('entry');
    await go('#s/c2-0-0');
    expect($('[data-ask=squat]').textContent).toMatch(/back squat for 5 good reps/);
    await go('#s/c1-1-3');
    expect($$('[data-ask=bw]').length).toBe(2); // the pushdowns and the biceps block
  });
});

describe('no false finishes', () => {
  const toEnd = () => {
    for (let i = 0; i < 20 && $('#mainAct').textContent !== 'Finish workout'; i++) {
      app.get('mainTapAt = 0');
      $('#mainAct').click();
    }
    app.get('mainTapAt = 0');
  };
  it('nothing checked off: it asks, and Keep going changes nothing', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    toEnd();
    $('#mainAct').click();
    expect($('#sheetBody').textContent).toMatch(/haven't checked off a set/);
    expect(app.get("isDone('c1-0-0')")).toBe(false);
    const ticks = $$('.blk.done').length;
    $('#sheetBody [data-close]').click();
    expect(app.get("isDone('c1-0-0')")).toBe(false);
    expect($$('.blk.done').length).toBe(ticks);
    expect($('.blk.open').classList.contains('done')).toBe(false);
    type($('.sets[data-kind="wr"] [data-f=w]'), 95);
    app.get('mainTapAt = 0');
    $('#mainAct').click();
    expect($('#sheetBody').textContent).toMatch(/Count this set\?/);
    $('#typedNo').click();
    expect($('#finishNow')).not.toBeNull(); // typed but not checked off still asks (v1.32.0: first whether to count it)
    $('#finishNow').click();
    expect(app.get("isDone('c1-0-0')")).toBe(true);
    expect($('#sheetBody').textContent).toMatch(/Under 1 min/);
  });
  it('one set checked off: it finishes without asking', async () => {
    fresh('entry');
    await go('#s/c1-0-0');
    const r = $('.sets[data-kind="wr"] .set');
    type(r.querySelector('[data-f=w]'), 95);
    type(r.querySelector('[data-f=r]'), 8);
    r.querySelector('[data-f=ok]').click();
    toEnd();
    $('#mainAct').click();
    expect(app.get("isDone('c1-0-0')")).toBe(true);
  });
});

describe('small faults', () => {
  it('Reset app files without a signal changes nothing', async () => {
    fresh('entry');
    app.w.fetch = async () => {
      throw new TypeError('offline');
    };
    const touched = [];
    app.w.caches = {
      keys: async () => {
        touched.push('keys');
        return [];
      },
    };
    await app.get('resetCache()');
    expect(app.toast()).toMatch(/No signal/);
    expect(touched).toEqual([]);
  });
});

describe('exercise pictures', () => {
  it('every movement in a workout or a flow has one, drawn inside its frame', () => {
    const r = JSON.parse(
      app.get(`(() => { const used = new Set();
      for (const id in SESS) { const d = document.createElement('div'); d.innerHTML = viewSession(id); d.querySelectorAll('[data-ex]').forEach(x => { const e = TY.exercises[x.dataset.ex]; if (!e.qflow && e.flow == null) used.add(e.title); }); }
      FLOWS.forEach(f => (f.moves || []).forEach(m => used.add(m.name)));
      const all = TY.exercises.map(e => [e.title, figure(e.title)]).filter(x => x[1]);
      return JSON.stringify({ n: used.size, missing: [...used].filter(t => !figure(t)), broken: all.filter(([, h]) => /NaN|undefined|Infinity|style=/.test(h) || (h.match(/class="fg-h" cx="\\d{1,3}(\\.\\d)?"/g) || []).length < (h.match(/<text/g) || []).length).map(x => x[0]) }); })()`),
    );
    expect(r.n).toBeGreaterThan(180);
    expect(r.missing).toEqual([]);
    expect(r.broken).toEqual([]);
  });
  it('every page the app adds to the book has one, also when no workout uses it yet', () => {
    const missing = app.get('PAGES.map(page => page.title).filter(title => !figure(title))');
    expect(missing).toEqual([]);
  });
  it('sits at the top of the page, with words for a screen reader', () => {
    fresh('entry');
    app.get("showExercise(TY.exercises.findIndex(e => e.title === 'Back Squat'))");
    expect($('#sheetBody .fig svg').getAttribute('aria-label')).toBe(
      'Drawing of Back Squat: top, then bottom',
    );
    app.get("showExercise(TY.exercises.findIndex(e => e.title === 'Drop Set'))");
    expect($('#sheetBody .fig')).toBeNull();
  });
});
