import { Haptic, Sfx } from '../../device/sound.js';
import { today } from '../../lib/dates.js';
import { $, flash } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { own } from '../../lib/objects.js';
import { mmss, parseTime } from '../../lib/time.js';
import { SESS } from '../../program/sessions.js';
import { blockStates } from './block-states.js';
import { firstRecord } from './first-record.js';
import { carrySets } from './set-rows.js';
import { Record } from '../shared/record-banner.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { S } from '../../store/state.js';
import { U, fromW, inRange, showW } from '../../store/units.js';
import { Clock } from '../../timers/clock.js';
import { Rest } from '../../timers/rest-timer.js';
import { exIndex } from '../../training/exercises.js';
import { findPR } from '../../training/records.js';
import { isOptional, leftOut } from '../../training/workout-state.js';

export const setKey = row => {
  const box = row.closest('.sets');
  return `${box.dataset.sid}|${box.dataset.key}|${row.dataset.k}`;
};

// A barbell set with no weight, typed or suggested, asks for one: once per lift, and a second tap checks the set without it (v1.32.0).
const weightAsked = new Set();

const isBarbell = name => {
  const i = exIndex(name),
    eq = (i != null && TY.exercises[i].eq) || [];
  return eq.length === 1 && eq[0] === 'Barbell';
}; // a barbell and nothing else: pull-ups and cable work can go without a weight

export function askWeight(b) {
  const row = b.closest('.set'),
    box = b.closest('.sets'),
    w = row.querySelector('[data-f=w]'),
    key = `${box.dataset.sid}|${box.dataset.key}`;
  if (
    !w ||
    w.value ||
    w.dataset.ph ||
    b.classList.contains('on') ||
    weightAsked.has(key) ||
    !isBarbell(box.dataset.name)
  )
    return false;
  weightAsked.add(key);
  toast('What weight did you use? Or tap ✓ again to skip it.');
  w.focus();
  return true;
}

// Checks a set or clears its check. Checking fills empty boxes with the suggested numbers.
export function markSet(row, on) {
  const b = row.querySelector('.chk');
  if (on)
    row.querySelectorAll('[data-f=w],[data-f=r],[data-f=t]').forEach(i => {
      if (!i.value && i.dataset.ph && /^\d+([.:]\d+)?$/.test(i.dataset.ph)) i.value = i.dataset.ph;
    });
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on);
  if (on) flash(b);
  storeSet(row);
}

// Every set in this block is checked, and nothing but an optional block is left in the workout.
function lastSet(b) {
  const sid = b.closest('.sets').dataset.sid,
    open = root => [...root.querySelectorAll('.chk')].some(c => !c.classList.contains('on'));
  if (open(b.closest('.blk'))) return false;
  return own(SESS, sid)
    ? blockStates(sid).every((done, i) => done || isOptional(SESS[sid].day.blocks[i]))
    : !open($('#view'));
}

// One tap: check the set, then the rest timer starts, unless that was the last set of the workout.
export function checkSet(b) {
  const row = b.closest('.set'),
    on = !b.classList.contains('on');
  Sfx.click();
  Haptic.tap();
  markSet(row, on);
  const box = row.closest('.sets'),
    me = setKey(row);
  if (on && lastSet(b)) {
    if (S.timer) Rest.stop(true);
  } else if (on && S.settings.autoRest && box.dataset.rest) {
    Rest.start(Rest.parse(box.dataset.rest), box.dataset.name);
    if (S.timer) Rest.by = { set: me, end: S.timer.end };
  }
  // a double tap (or a mis-tap) unchecks the set: the rest it started goes too, unless the rest was adjusted since
  else if (!on && Rest.by && Rest.by.set === me && S.timer && S.timer.end === Rest.by.end)
    Rest.stop(true);
}

// typing: still in the box. A number past the limit waits there until they leave it, then the old one comes back (v1.20.0).
export function storeSet(row, typing) {
  const box = row.closest('.sets'),
    sid = box.dataset.sid,
    key = box.dataset.key,
    k = +row.dataset.k;
  if (typing) leftOut.delete(setKey(row));
  const get = f => row.querySelector(`[data-f=${f}]`);
  const val = f => (get(f) ? get(f).value.trim() : '');
  let w = val('w'),
    r = val('r'),
    tv = val('t'),
    t = tv ? parseTime(tv, true) : '';
  const logged = (own(S.logs, sid) && Array.isArray(S.logs[sid][key]) && S.logs[sid][key][k]) || {};
  const back = (f, old, msg) => {
    const i = get(f),
      v = i.dataset.was ?? old ?? '';
    if (!typing) {
      i.value = v;
      toast(`${msg}.${v ? ` Back to ${v}.` : ''}`);
    }
    return v;
  };
  if (w && (!isFinite(+w) || !inRange(+fromW(w), 'weight')))
    w = back('w', showW(logged.w ?? ''), `Weight must be 0–${showW(2000)} ${U()}`);
  if (r && (isNaN(+r) || !inRange(+r, 'reps'))) r = back('r', logged.r, 'Reps must be 0–1000');
  if (r) r = String(Math.round(+r) || 0); // reps are whole numbers: "8.0", "0x8" or "1e1" never land in the log as typed
  if (tv && (t == null || isNaN(t) || !inRange(t, 'time'))) t = ''; // half-typed times wait until they read like 0:45
  S.logs[sid] = S.logs[sid] || {};
  S.logs[sid]._names = S.logs[sid]._names || {};
  S.logs[sid]._date = S.logs[sid]._date || today();
  S.logs[sid]._names[key] = box.dataset.name;
  if (w || r || t || row.querySelector('.chk').classList.contains('on')) askPersist(); // the first real set: a good moment to ask the browser to keep the data
  const arr = (S.logs[sid][key] = S.logs[sid][key] || []);
  for (let i = 0; i < k; i++) if (!arr[i]) arr[i] = {}; // no gaps when set 3 is logged before set 2
  const ok = row.querySelector('.chk').classList.contains('on');
  const before = arr[k] || {};
  // a box this movement no longer shows keeps what was typed in it before (v1.9.2)
  const kept = (f, v) => (get(f) ? v : (before[f] ?? ''));
  arr[k] = {
    w: kept('w', fromW(w)),
    r: kept('r', r),
    t: kept('t', t),
    ok,
    at: ok ? before.at || Date.now() : '',
  };
  save();
  carrySets(box);
  // only announce a PR when the set is checked off, so typing doesn't fire alerts on every keystroke
  if (ok && (!before.ok || before.w !== arr[k].w || before.r !== r)) {
    const pr = findPR(box.dataset.name, +arr[k].w, +r, sid, key, k);
    if (pr) {
      row.classList.add('pr');
      const m = sessPRs.get(sid) || new Map();
      if (firstRecord(sid, box.dataset.name)) Record.show(box.dataset.name, pr.big, pr.sub);
      /* the first record of a lift gets the banner; later sets only the PR mark */ m.set(
        box.dataset.name,
        { w: +arr[k].w || 0, r: +r },
      );
      sessPRs.set(sid, m);
    }
  }
}

export const sessPRs = new Map();

// The ⏱ on a timed set: counts down the target (both sides when the work says "each side"), then fills in that set.
export function holdTimer(b) {
  const box = b.closest('.sets'),
    k = +b.dataset.hold,
    row = b.closest('.set');
  const ph = (row.querySelector('[data-f=t]') || {}).dataset?.ph || '';
  const secs = parseTime(ph || b.dataset.secs, true);
  if (!secs) return;
  const each = /each side|each leg|each hand/i.test(
    box.closest('.ex')?.querySelector('.ex-sub')?.textContent || '',
  );
  const cfg = each
    ? { mode: 'int', work: secs, rest: 5, rounds: 2, label: `${mmss(secs)} each side` }
    : { mode: 'down', secs, label: `${mmss(secs)} hold` };
  Clock.start(cfg, `${box.dataset.name} · set ${k + 1}`, {
    sid: box.dataset.sid,
    key: box.dataset.key,
    k,
    name: box.dataset.name,
    ...(row.querySelector('[data-f=t]') ? {} : { chk: true }),
  }); // chk: only check the set, log no time
  Clock.play();
}
