// Adversarial input into the app's real form handlers. Every handler must either save a valid value or refuse with
// a message: never throw, never save NaN / out-of-range numbers, never show broken text.
import { fc, fuzzApp, advString, badValues, schemaViolations, brokenText } from './app.js';

const hostile = fc.oneof(
  { weight: 3, arbitrary: advString },
  { weight: 2, arbitrary: fc.constantFrom('0', '-0', '-1', '1e3', '1e400', '9007199254740991', '-9007199254740991', '0.0001', '2000', '2000.0001', '20000', '20001', '700', '701', '49.99', '15', '80.01', '7-3', "7'3", '7 3', '0-12', '999-99', '1:30', '0:00', '240:00', '240:01', '٣٣', '１００') },
  { weight: 2, arbitrary: fc.double().map(String) },
  { weight: 1, arbitrary: fc.integer().map(String) },
  { weight: 1, arbitrary: fc.string({ unit: 'grapheme', maxLength: 20 }) },
);

// Free text (notes, lift names, food labels) is shown exactly as typed, so a user may legitimately type "4.2e+92" or
// "NaN" there. Those fields get hostile text that can't be mistaken for a broken number on screen.
const freeText = hostile.filter(s => !/\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]|\d\.?\d*e[+-]\d+/.test(s));

function check(app, what) {
  const S = app.S;
  const p = [...badValues(app, S), ...schemaViolations(app, S)];
  if (p.length) throw new Error(`${what}: saved invalid data: ${p.slice(0, 5).join('; ')}`);
  if (app.errors.length) throw new Error(`${what}: uncaught ${app.errors[0]}`);
  const bad = brokenText(app); if (bad) throw new Error(`${what}: screen shows ${bad}`);
}
const submit = (w, form) => form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
const raw = (el, on) => { if (on && el && el.type === 'number') el.type = 'text'; return el; };

/** Set rows in sessions: typing or tapping ✓ with hostile values, number fields both browser-cleaned and raw. */
export async function setRowsProperty(runs) {
  const app = await fuzzApp();
  const w = app.w;
  const sids = app.get('Object.keys(SESS)').filter((s, i) => i % 7 === 0);
  fc.assert(fc.property(fc.nat(), fc.nat(), fc.nat(), hostile, hostile, hostile, fc.boolean(), fc.boolean(), fc.constantFrom('lb', 'kg'), (si, bi, ri, wv, rv, tv, tap, rawMode, u) => {
    if (Object.keys(app.S.logs).length > 40) app.reset();
    w.eval(`S.settings.units = '${u}'`);
    app.nav('#s/' + sids[si % sids.length]);
    const boxes = [...w.document.querySelectorAll('#view .sets')]; if (!boxes.length) return true;
    const box = boxes[bi % boxes.length], rows = [...box.querySelectorAll('.set')], row = rows[ri % rows.length];
    const f = n => raw(row.querySelector(`[data-f=${n}]`), rawMode);
    if (f('w')) f('w').value = wv; if (f('r')) f('r').value = rv; if (f('t')) f('t').value = tv;
    try { tap ? w.eval('checkSet')(row.querySelector('.chk')) : w.eval('storeSet')(row); } catch (e) { throw new Error(`set row threw: ${e.message}`); }
    check(app, `set row w=${JSON.stringify(wv)} r=${JSON.stringify(rv)} t=${JSON.stringify(tv)} ${u}${rawMode ? ' raw' : ''}`);
    return true;
  }), { numRuns: runs });
  app.close();
}

/** Fuel (v1.8.0): the meal sheet, the extra-entry sheet, the weigh-in sheet (with height) and Log a Run or Ruck. */
export async function fuelProperty(runs) {
  const app = await fuzzApp();
  const w = app.w, $ = s => w.document.querySelector(s);
  const meal = fc.record({ cal: hostile, p: hostile, c: hostile, f: hostile });
  fc.assert(fc.property(meal, freeText, fc.constantFrom('b', 'l', 'n', 's', 't'), hostile, hostile, hostile, fc.oneof(fc.constant(''), hostile),
    fc.record({ dist: hostile, time: hostile, pack: hostile, kind: fc.constantFrom('run', 'ruck') }), fc.constantFrom('lb', 'kg'), fc.boolean(),
    (m, name, slot, bw, waist, height, date, cardio, u, dayTotal) => {
    if (app.S.fuel.length + app.S.body.length + app.S.cardio.length > 60) app.reset();
    w.eval(`S.settings.units = '${u}'; S.settings.fuelTotal = ${dayTotal}`); app.nav('#food');
    const fill = () => { for (const k of ['cal', 'p', 'c', 'f']) $('#m_' + k).value = m[k]; };
    w.eval(`mealSheet(today(), '${slot}')`); fill(); submit(w, $('#mForm'));
    check(app, `meal ${slot} ${JSON.stringify(m)}`);
    w.eval('closeSheet()'); app.nav('#food');
    w.eval(`extraSheet(today(), 'new')`);
    if ($('#xNameF')) { $('#xNameF').value = name; fill(); submit(w, $('#mForm')); }
    check(app, `extra ${JSON.stringify(name)} ${JSON.stringify(m)}`);
    w.eval('closeSheet()'); app.nav('#food');
    w.eval('weighSheet()');
    $('#bW').value = bw; $('#bWa').value = waist; if ($('#bH')) $('#bH').value = height; $('#bD').type = 'text'; $('#bD').value = date;
    submit(w, $('#bAdd'));
    check(app, `weigh-in bw=${JSON.stringify(bw)} waist=${JSON.stringify(waist)} height=${JSON.stringify(height)} date=${JSON.stringify(date)} ${u}`);
    w.eval('closeSheet()'); app.nav('#food');
    w.eval(`cardioSheet('${cardio.kind}')`);
    $('#cDist').value = cardio.dist; $('#cTime').value = cardio.time; $('#cPack').value = cardio.pack; $('#cDate').type = 'text'; $('#cDate').value = date;
    submit(w, $('#cForm'));
    check(app, `cardio ${JSON.stringify(cardio)} date=${JSON.stringify(date)} ${u}`);
    w.eval('closeSheet()'); app.nav('#progress'); check(app, 'progress');
    app.nav('#food/history'); check(app, 'fuel history'); app.nav('#food/body'); check(app, 'body');
    return true;
  }), { numRuns: runs });
  app.close();
}

/** Results: Log a Test, Log a Lift, and the Strength Ladder goal fields. */
export async function resultsProperty(runs) {
  const app = await fuzzApp();
  const w = app.w, $ = s => w.document.querySelector(s);
  const types = app.get('Object.keys(TESTS)');
  fc.assert(fc.property(fc.constantFrom(...types), hostile, fc.boolean(), freeText, fc.oneof(fc.constant(''), hostile), fc.array(fc.tuple(hostile, hostile), { minLength: 1, maxLength: 4 }), hostile, fc.boolean(), fc.constantFrom('lb', 'kg'),
    (type, val, set3, note, date, sets, goal, rawMode, u) => {
      if (app.S.tests.length + app.S.extra.length > 60) app.reset();
      w.eval(`S.settings.units = '${u}'`); app.nav('#progress');
      w.eval('testForm')(type);
      $('#tVal').value = val; $('#tNote').value = note; if (set3 && $('#tSet3')) $('#tSet3').checked = true;
      if (rawMode) $('#tDate').type = 'text'; $('#tDate').value = date;
      submit(w, $('#tForm'));
      w.eval('closeSheet()'); app.nav('#progress');
      check(app, `test ${type}=${JSON.stringify(val)} set3=${set3} date=${JSON.stringify(date)} ${u}`);
      w.eval('liftForm()');
      $('#xName').value = note || 'Bench Press'; if (rawMode) $('#xDate').type = 'text'; $('#xDate').value = date;
      while (w.document.querySelectorAll('#xSets .set').length < sets.length) $('#xMore').click();
      [...w.document.querySelectorAll('#xSets .set')].forEach((row, i) => { if (!sets[i]) return; raw(row.querySelector('[data-f=w]'), rawMode).value = sets[i][0]; raw(row.querySelector('[data-f=r]'), rawMode).value = sets[i][1]; });
      submit(w, $('#xForm'));
      w.eval('closeSheet()'); app.nav('#progress');
      check(app, `lift ${JSON.stringify(sets)} date=${JSON.stringify(date)} ${u}`);
      const g = w.document.querySelector('[data-g]');
      if (g) { raw(g, rawMode).value = goal; g.dispatchEvent(new w.Event('input', { bubbles: true })); check(app, `goal ${JSON.stringify(goal)}`); }
      app.nav('#settings'); const m = raw($('#setMaint'), rawMode); m.value = goal; m.dispatchEvent(new w.Event('input', { bubbles: true }));
      app.nav('#food'); check(app, `maintenance ${JSON.stringify(goal)}`);
      return true;
    }), { numRuns: runs });
  app.close();
}
