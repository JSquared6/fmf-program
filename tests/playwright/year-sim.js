require('./notip');
// Heavy-user scenario: simulate 1–2 full years of training, food, and tests, then measure storage size,
// start-up time, render time for every screen, and save time on a mid-range phone profile (4x CPU slowdown).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const years of [1, 2]) {
    const ctx = await b.newContext({ ...devices['Pixel 7'] });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => {
      if (/^diff at/.test(m.text())) console.log('  ' + m.text());
    });
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto('http://localhost:8765/');
    await p.waitForTimeout(3000);
    const size = await p.evaluate(years => {
      let s = 7;
      const R = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      const d = BLANK();
      d.settings.welcomed = true;
      d.settings.lastBackup = today();
      const day = n => {
        const x = new Date(2025, 0, 1);
        x.setDate(x.getDate() + n);
        return x.toISOString().slice(0, 10);
      };
      let n = 0;
      for (let y = 0; y < years; y++)
        for (const id of MAIN) {
          n++;
          d.done[id + (y ? '-y' + y : '')] = day(n);
          const s2 = SESS[id],
            o = { _date: day(n), _names: {} };
          s2.day.blocks.forEach(bk =>
            (bk.exercises || (bk.type === 'exercise' ? [{ name: bk.title }] : [])).forEach(
              (ex, k) => {
                const key = bk.id + ':' + k;
                o._names[key] = ex.name;
                o[key] = Array.from({ length: 4 }, () => ({
                  w: String(Math.round(50 + R() * 300)),
                  r: String(1 + Math.floor(R() * 12)),
                  t: '',
                  ok: true,
                  at: Date.now(),
                }));
              },
            ),
          );
          d.logs[id + (y ? '-y' + y : '')] = o;
        }
      for (let i = 0; i < 365 * years; i++)
        for (let m = 0; m < 4; m++)
          d.food.push({
            id: 'f' + i + m,
            date: day(i),
            cal: 500 + Math.round(R() * 400),
            p: 30 + Math.round(R() * 30),
            c: R() < 0.7 ? 50 + Math.round(R() * 60) : null,
            f: R() < 0.5 ? 15 + Math.round(R() * 20) : null,
            label: 'Meal',
          });
      for (let i = 0; i < 52 * years; i++)
        d.body.push({ id: 'b' + i, date: day(i * 7), bw: 185 - i * 0.1, waist: 34 - i * 0.01 });
      Object.keys(TESTS).forEach(t => {
        for (let i = 0; i < 9 * years; i++)
          d.tests.push({
            id: t + i,
            ts: i,
            type: t,
            date: day(i * 40),
            value: TESTS[t].unit === 'time' ? 800 + i : 100 + i * 5,
          });
      });
      for (let i = 0; i < 9 * years; i++)
        d.combine.push({
          id: 'c' + i,
          date: day(i * 40),
          br: 'M',
          fields: {
            r1: '3:20',
            r2: '3:30',
            dl: '22',
            carry: '2:20',
            pp: '18',
            gu: '21',
            pu: String(10 + i),
          },
          tot: 20 + (i % 10),
        });
      for (let i = 0; i < 20; i++)
        d.routines.push({
          id: 'r' + i,
          name: 'Workout ' + i,
          notes: '',
          items: [
            { name: 'Bench Press', sets: '4', reps: '8', rest: '90 s', load: '' },
            { name: 'Strict Pull-Up', sets: '4', reps: '8', rest: '60 s', load: '' },
          ],
        });
      sessionStorage.setItem('__sim', JSON.stringify(d)); // kept for the migration check below
      state = hydrate(d);
      flush();
      return JSON.stringify(state).length;
    }, years);
    await p.waitForTimeout(1500);
    const t0 = Date.now();
    await p.reload();
    await p.waitForFunction(() => document.querySelector('#view .pickup, #view .cycles'));
    const boot = Date.now() - t0;
    const times = await p.evaluate(() => {
      const out = {};
      const ids = Object.keys(SESS);
      for (const [name, h] of [
        ['Train', '#train'],
        ['Session', '#s/' + ids[60]],
        ['Body', '#body'],
        ['Results', '#tests'],
        ['Combine', '#combine'],
        ['More', '#more'],
        ['Exercise Guide', '#ex'],
        ['My Workouts', '#my'],
      ]) {
        const t = performance.now();
        location.hash = h;
        render();
        out[name] = Math.round(performance.now() - t);
      }
      let t = performance.now();
      showProgress('Bench Press');
      out['Progress chart'] = Math.round(performance.now() - t);
      closeSheet();
      t = performance.now();
      for (let i = 0; i < 10; i++) {
        state.done['x' + i] = today();
        flush();
      }
      out['Save (avg of 10)'] = Math.round((performance.now() - t) / 10);
      t = performance.now();
      checkPR('Bench Press', 400, 1, 'q', 'A', 0);
      out['PR check on one set'] = Math.round(performance.now() - t);
      return out;
    });
    // v1.7.0 layout: the saved size (meta plus every month) and the localStorage spare copy (meta plus two months)
    const st = await p.evaluate(async () => {
      await flush();
      let mirror = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^fmf-(meta|m-)/.test(k)) mirror += localStorage.getItem(k).length;
      }
      const r = await loadAll();
      return {
        stored: dataBytes(),
        months: r.meta.months.length,
        mirror,
        legacy: localStorage.getItem('fmf-state') !== null,
      };
    });
    console.log(
      `\n${years} year${years > 1 ? 's' : ''} of heavy use · data in memory ${(size / 1e6).toFixed(2)} MB · saved ${(st.stored / 1e6).toFixed(2)} MB in ${st.months} months · localStorage spare copy ${(st.mirror / 1e3).toFixed(0)} KB · start-up ${boot} ms (4x slower CPU)`,
    );
    if (years === 1)
      console.log(
        `  SIZE CHECK ${st.stored < 1e6 ? 'PASS' : 'FAIL'}  1 year saved under 1 MB (${(st.stored / 1e6).toFixed(2)} MB)`,
      );
    console.log(
      `  SIZE CHECK ${st.mirror < 5e5 ? 'PASS' : 'FAIL'}  localStorage spare copy under 500 KB (${(st.mirror / 1e3).toFixed(0)} KB)`,
    );
    Object.entries(times).forEach(([k, v]) => console.log(`  ${k.padEnd(22)} ${v} ms`));
    // migration (schema 3 → 4) on this data: the same sim saved the v1.6.3 way (one `state` key), then opened by this version
    if (years === 2) {
      await p.evaluate(async () => {
        const d = JSON.parse(sessionStorage.getItem('__sim'));
        sessionStorage.removeItem('__sim');
        d.schemaVersion = 3;
        d.settings.guideSeen = true;
        localStorage.setItem('__expect', JSON.stringify(hydrate(JSON.parse(JSON.stringify(d)))));
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (/^fmf-(meta|m-)/.test(k)) localStorage.removeItem(k);
        }
        await new Promise(res => {
          const tx = DB.db.transaction('kv', 'readwrite'),
            os = tx.objectStore('kv');
          os.clear();
          os.put(d, 'state');
          tx.oncomplete = res;
        });
        history.replaceState(null, '', '#train');
        DB.db = null;
        const ex = localStorage.getItem('__expect');
        Storage.prototype.setItem = () => {
          throw new Error('off');
        };
        window.__ex = ex; // this page must not save over the old copy on its way out
      });
      const t1 = Date.now();
      await p.reload();
      await p
        .waitForFunction(() => document.querySelector('#view .pickup, #view .cycles'), null, {
          timeout: 15000,
        })
        .catch(async e => {
          console.log(
            '  view:',
            await p.evaluate(() => document.querySelector('#view').innerText.slice(0, 300)),
            errs,
          );
          throw e;
        });
      const mboot = Date.now() - t1;
      await p.waitForTimeout(2500);
      const m = await p.evaluate(async () => {
        const canon = s => {
          const c = JSON.parse(JSON.stringify(s));
          delete c._saved;
          delete c.schemaVersion;
          delete c.tombs;
          for (const k of ['lastSeenVersion', 'toursSeen', 'splashSeen', 'tipShown'])
            delete c.settings[k];
          const strip = x =>
            Array.isArray(x)
              ? x.map(strip)
              : x && typeof x === 'object'
                ? Object.fromEntries(
                    Object.entries(x)
                      .filter(([k]) => !['u', '_u', 'id'].includes(k))
                      .map(([k, v]) => [k, strip(v)]),
                  )
                : x;
          const o = strip(c);
          for (const k of ['food', 'body', 'extra', 'runs', 'tests', 'combine', 'routines'])
            o[k] = o[k].map(x => JSON.stringify(x)).sort();
          return JSON.stringify(o);
        };
        const A = canon(state),
          B = canon(JSON.parse(localStorage.getItem('__expect'))),
          same = A === B;
        if (!same) {
          let i = 0;
          while (A[i] === B[i]) i++;
          console.log(
            'diff at',
            A.slice(Math.max(0, i - 120), i + 80),
            ' || expected ',
            B.slice(Math.max(0, i - 20), i + 80),
          );
        }
        const old = await new Promise(res => {
          const rq = DB.db.transaction('kv').objectStore('kv').get('state');
          rq.onsuccess = () => res(rq.result);
        });
        const r = await loadAll();
        localStorage.removeItem('__expect');
        return {
          same,
          oldGone: old === undefined,
          months: r ? r.meta.months.length : 0,
          missing: r ? r.missing.length : -1,
        };
      });
      console.log(
        `  MIGRATION ${m.same && m.oldGone && m.months > 20 && !m.missing ? 'PASS' : 'FAIL'}  2-year v1.6.3 save opens in v1.7.0 unchanged: same data ${m.same}, old copy deleted ${m.oldGone}, ${m.months} months, first open ${mboot} ms`,
      );
    }
    console.log('  script errors:', errs.length ? errs.join(' | ') : 'none');
    await ctx.close();
  }
  await b.close();
})();
