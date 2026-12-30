import { fmtDate, isDay, today } from '../../lib/dates.js';
import { $$, esc, flash } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { roundTo5, trimN } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { parseTime } from '../../lib/time.js';
import { isDone } from '../../program/sessions.js';
import { TESTS, testValue } from '../../program/standards.js';
import { firstRecord } from './first-record.js';
import { Record } from '../shared/record-banner.js';
import { askPersist } from '../../storage/persist.js';
import { flush, save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, fromW, isKg, showW } from '../../store/units.js';
import { testOf } from '../../training/block-tests.js';
import { byDate } from '../../training/results.js';
import { fmtVal } from '../../training/standards.js';
import { sessMark, sessStarted } from '../../training/workout-state.js';
import { route } from '../../ui/router.js';

// "Record on the Progress tab" is what the box does now. The rest of the line stays.
export const testLine = l =>
  l
    .replace(
      /^Record your time(?: on the Progress tab)?\. (?:It sets|Set) your (.*?)(?: from it)?\.?$/,
      'Your time sets your $1.',
    )
    .replace(/^Record (?:your time )?on the Progress tab(?: and compare)?/, m =>
      /compare$/.test(m) ? 'Compare' : '',
    )
    .replace(/^Estimate (?:your|each) 1RM and record it on the Progress tab$/, '');

const testParts = (type, x3) => {
  const u = TESTS[type].unit;
  return u === 'time'
    ? ['min', 'sec']
    : u === 'in'
      ? isKg()
        ? ['cm']
        : ['ft', 'in']
      : u === 'lb'
        ? [weightUnit()]
        : ['reps'];
};

// A saved result as the text of its boxes.
function testShown(t) {
  const u = TESTS[t.type].unit,
    v = +t.value;
  if (u === 'time') return [String(Math.floor(v / 60)), String(v % 60).padStart(2, '0')];
  if (u === 'in')
    return isKg() ? [String(Math.round(v * 2.54))] : [String(Math.floor(v / 12)), trimN(v % 12)];
  return [u === 'lb' ? showW(+t.from3 > 0 ? t.from3 : v) : String(v)];
}

function testNote(sid, type, x3) {
  const now = testOf(sid, type),
    was = state.tests.filter(t => t.type === type && t !== now).sort(byDate)[0],
    last = was ? `Last test: ${fmtVal(type, was.value)} (${fmtDate(was.date)})` : '';
  return [
    now
      ? x3
        ? `Saved. Your one-rep max is about ${fmtVal(type, now.value)}.`
        : 'Saved to Progress.'
      : x3 && !last
        ? 'The app works out your one-rep max from it.'
        : '',
    last,
  ]
    .filter(Boolean)
    .join(' ');
}

export function testBox(sid, { type, x3 }) {
  const t = TESTS[type],
    now = testOf(sid, type),
    val = now ? testShown(now) : [],
    P = testParts(type),
    name = t.label.replace(/ 1RM$/, ''),
    lab = x3
      ? `${name}: weight for your hard set of 3`
      : t.kind === 'lift'
        ? 'Your best single'
        : 'Your result';
  return `<div class="tres" data-type="${type}" data-x3="${x3 ? 1 : ''}" data-name="${esc(name)}" role="group" aria-label="${esc(name)} result"><div class="tres-l">${esc(lab)}</div>
    <div class="tres-row">${P.map((p, i) => `<label><input data-tp="${i}" inputmode="${p === 'reps' || p === 'min' || p === 'sec' || p === 'ft' ? 'numeric' : 'decimal'}" autocomplete="off" placeholder="${p === 'sec' ? '00' : '0'}" value="${esc(val[i] ?? '')}" aria-label="${esc(`${name}, ${p}`)}"><span>${p}</span></label>`).join('')}<button class="chk ${now ? 'on' : ''}" data-tok="${type}" aria-label="Save ${esc(name)}" aria-pressed="${!!now}">✓</button></div>
    <div class="last">${esc(testNote(sid, type, x3))}</div></div>`;
}

// The boxes as one value in the test's own unit: null when empty, NaN when it can't be a result.
export function testRead(box) {
  const u = TESTS[box.dataset.type].unit,
    raw = [...box.querySelectorAll('[data-tp]')].map(i => i.value.trim().replace(',', '.'));
  if (raw.every(x => !x)) return null;
  const n = raw.map(x => (x === '' ? 0 : /^\d+(\.\d+)?$/.test(x) ? +x : NaN));
  let v = n[0];
  if (u === 'time') {
    if (raw[0].includes(':')) v = parseTime(raw[0]) ?? NaN;
    else v = n[0] && n[1] > 59 ? NaN : n[0] * 60 + n[1];
  } else if (u === 'in') v = isKg() ? n[0] / 2.54 : n[1] >= 12 && n[0] ? NaN : n[0] * 12 + n[1];
  else if (u === 'lb') v = +fromW(n[0]);
  return testValue(u, v) ?? NaN;
}

// Saves what is in the boxes. Returns true when a result is saved. Emptying the box takes the result out again.
export function testSave(id, box) {
  const type = box.dataset.type,
    t = TESTS[type],
    x3 = !!box.dataset.x3,
    now = testOf(id, type),
    v = testRead(box),
    inp = [...box.querySelectorAll('[data-tp]')];
  const show = () => {
    const n = testOf(id, type),
      s = n ? testShown(n) : [];
    if (n)
      inp.forEach((i, k) => {
        i.value = s[k];
      });
    const c = box.querySelector('.chk');
    c.classList.toggle('on', !!n);
    c.setAttribute('aria-pressed', !!n);
    box.querySelector('.last').textContent = testNote(id, type, x3);
  };
  if (v === null) {
    if (now) {
      if (now.linked) {
        delete now.sid;
        delete now.linked;
      } else state.tests = state.tests.filter(x => x !== now);
      save();
      show();
      toast('Result removed');
    }
    return false;
  }
  const val = x3 ? (testValue('lb', roundTo5(v / 0.93)) ?? NaN) : v; // a hard set of 3 is about 93% of the 1RM, as in Log a test
  if (isNaN(val)) {
    toast(
      t.unit === 'time'
        ? 'Check the time: minutes, then seconds from 0 to 59'
        : t.unit === 'in' && !isKg()
          ? 'Check the distance: feet, then inches'
          : 'Check the number',
    );
    show();
    return false;
  }
  if (
    now &&
    testShown(now).join() === testShown({ type, value: val, ...(x3 ? { from3: v } : {}) }).join()
  ) {
    show();
    return true;
  }
  const rec = {
    value: val,
    note: x3 ? `Estimated from a set of 3 at ${fmtW(v)}` : '',
    ...(x3 ? { from3: v } : {}),
  };
  const day = isDone(id) && isDay(state.done[id]) ? state.done[id] : today();
  const same =
    now || state.tests.find(x => x.type === type && x.date === day && !x.sid && +x.value === val); // the same result, already logged that day another way
  if (same)
    Object.assign(same, now ? rec : { linked: true, ...(x3 ? { from3: v } : {}) }, { sid: id }); // linked: it was logged elsewhere, so emptying the box only lets go of it
  else state.tests.push({ id: uid(), ts: Date.now(), type, date: day, ...rec, sid: id });
  if (!sessStarted(id)) sessMark(id, box.closest('.blk').dataset.bk);
  save();
  askPersist();
  show();
  flash(box.querySelector('.chk'));
  testRecord(id, type);
  return true;
}

// A test typed in a workout: a record when it beats every earlier result.
function testRecord(sid, type) {
  const now = testOf(sid, type),
    t = TESTS[type],
    old = state.tests.filter(x => x.type === type && x !== now).map(x => +x.value);
  if (!now || !old.length) return;
  const best = t.lower ? Math.min(...old) : Math.max(...old);
  if ((t.lower ? now.value < best : now.value > best) && firstRecord(sid, `test:${type}`))
    Record.show(
      t.label.replace(/ 1RM$/, ' one-rep max'),
      fmtVal(type, now.value),
      `Last best: ${fmtVal(type, best)}`,
    );
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && route.name === 's')
    $$('#view .tres').forEach(b => {
      if (b.contains(document.activeElement) && testRead(b) >= 0) {
        testSave(route.args[0], b);
        flush();
      }
    });
}); // an empty box may be half-way through an edit: left alone
