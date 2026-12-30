import { today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { trimN } from '../../lib/numbers.js';
import { own, uid } from '../../lib/objects.js';
import { parseTime } from '../../lib/time.js';
import { TESTS, testValue } from '../../program/standards.js';
import { redrawBlocks } from './redraw.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { weightUnit, fromW, inRange, roundLoad, showW } from '../../store/units.js';
import { ONRAMP_TESTS, ONRAMP_TEST_KEYS, maxFor } from '../../training/results.js';
import { go } from '../../ui/router.js';
import { closeSheet, sheet } from '../../ui/sheet.js';

export function askSave(box, id) {
  const k = box.dataset.ask,
    i = box.querySelector('input'),
    v = +fromW(i.value);
  if (k === 'bw' ? !inRange(v, 'bw') : !(v >= 5 && v <= 1000)) {
    toast(
      k === 'bw'
        ? 'Check your bodyweight'
        : v > 0
          ? `Type a weight from ${showW(5)} to ${showW(1000)} ${weightUnit()}`
          : 'Type a weight first',
    );
    return i.focus();
  }
  if (k === 'bw') {
    if (!state.profile.gender) state.profile.gender = state.settings.bracket;
    state.body.push({ id: uid(), date: today(), bw: v, waist: null });
    askPersist();
  } else state.settings.est[k] = v;
  save();
  i.blur();
  document.body.classList.remove('typing');
  redrawBlocks(id);
  toast(k === 'bw' ? 'Weigh-in saved. Weights filled in.' : 'Weights filled in');
}

// "Add your 2-mile time" beside a rule that needs it (need() in js/calc.js): one box, then the number shows where the button was.
export function numSheet(what, id) {
  const [k, arg] = what.split(':');
  if (k === 'combine') return go('#combine');
  const NAMES = {
      squat: 'back squat',
      bench: 'bench press',
      dead: 'deadlift',
      hex: 'hex bar deadlift',
    },
    time = k === 'two' || k === 'ruck',
    w = k === 'goal';
  const [t, q] = {
    pull: ['Pull-up max', 'How many strict pull-ups can you do in one set?'],
    pushups: ['Push-up score', 'How many push-ups can you do in 2 minutes?'],
    situps: ['Sit-up score', 'How many sit-ups can you do in 2 minutes?'],
    two: ['2-mile time', 'How long does a 2-mile run take you?'],
    ruck: ['Ruck test time', 'How long did your 4-mile ruck test take?'],
    ort: [ONRAMP_TEST_KEYS[arg], 'How many can you do in the test?'],
    goal: [
      'Goal max',
      `What one-rep max do you want for the ${NAMES[arg] || 'lift'} by the end of this cycle? About 5% above today's max is a good goal.`,
    ],
  }[k];
  sheet(`<div class="sheet-h"><h2>${esc(t)}</h2><button class="btn small" data-close>Close</button></div>
    <form class="stack" id="numForm" autocomplete="off"><label class="f">${esc(q)}<input class="lg" id="numVal" inputmode="${w ? 'decimal' : 'numeric'}" placeholder="${time ? 'm:ss' : w ? (maxFor(arg) ? trimN(roundLoad(maxFor(arg) * 1.05)) : weightUnit()) : 'reps'}"></label>
    <p class="muted fs13 m0">A guess is fine. ${w ? 'You can change it on Progress.' : 'Your next test replaces it.'}</p><button class="btn primary wide">Save</button></form>`);
  $('#numForm').addEventListener('submit', e => {
    e.preventDefault();
    const raw = $('#numVal').value.trim(),
      type = k === 'pull' ? 'pullups' : k;
    if (w) {
      const v = +fromW(raw);
      if (!raw || !(v > 0) || !inRange(v, 'weight')) return toast('Check the weight');
      state.goals[arg] = fromW(raw);
    } else if (k === 'ort') {
      if (!/^\d{1,3}$/.test(raw)) return toast('Type a whole number');
      const sid = ONRAMP_TESTS[0],
        o = (state.logs[sid] = own(state.logs, sid) ? state.logs[sid] : {}),
        key = 'C:' + +arg;
      o._date = o._date || today();
      o._names = o._names || {};
      o._names[key] = ONRAMP_TEST_KEYS[arg];
      o[key] = [{ ...((o[key] || [])[0] || {}), r: String(+raw) }];
    } else {
      const v = raw && testValue(TESTS[type].unit, time ? parseTime(raw) : +raw);
      if (v == null || v === '') return toast('Check the number');
      state.tests.push({
        id: uid(),
        ts: Date.now(),
        type,
        date: today(),
        value: v,
        note: 'Typed in during a workout',
      });
    }
    save();
    closeSheet();
    redrawBlocks(id);
    toast('Saved. Your numbers are filled in.');
  });
  $('#numVal').focus();
}
