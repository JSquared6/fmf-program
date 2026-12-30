import { today } from '../lib/dates.js';
import { own } from '../lib/objects.js';
import { SESS, isDone } from '../program/sessions.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';
import { blockTests, isCombineBlk } from './block-tests.js';
import { sessStarted } from './workout-state.js';

// The book's Lighter Weeks (Chapter 3), already cut by a third: [track, week index]. Hypertrophy has none since v1.27.0.
const LIGHT_WEEKS = ['c4-5', 'c5-2', 'c5-3', 'c7-4'];

export const HARD_RUN = /\dm sprints|interval|repeat|tempo|threshold|race-pace|shuttle/i;

const third = n => (n > 2 ? Math.max(2, Math.round((n * 2) / 3)) : n); // 8 → 5, 6 → 4, 5 → 3, 4 → 3, 3 → 2

const isRamp = x =>
  /\d\s*\/\s*\d/.test(String(x.reps || '')) ||
  /^\d+(?:\.\d+)?\s*\/\s*\d[^M]*%/.test(String(x.load || '')) ||
  /build to|heavier each/i.test(String(x.load || '')); // sets that climb to the top set stay whole

// One block, about a third shorter, or the same block when there is nothing to take out. `cut` is its label: "Was 6 rounds".
function lighterBlock(b) {
  const t = String(b.title || '');
  if (
    ['warm_up', 'mobility_flow', 'cool_down', 'test'].includes(b.type) ||
    /warm-?up|cool-?down|flow|mobility|walk\b|strides|\(ramp\)/i.test(t)
  )
    return b;
  if (isRamp(b) || (b.exercises || []).some(isRamp)) return b;
  const o = { ...b };
  let cut = '';
  const num = (s, re, was) =>
    s.replace(re, (m, pre, n, post) => {
      const k = third(+n);
      if (k === +n) return m;
      cut = cut || (was(n) ? `Was ${was(n)}` : 'Fewer sets');
      return pre + k + post;
    });
  if (/^\d+$/.test(b.sets || '')) o.sets = num(b.sets, /^()(\d+)($)/, n => `${n} sets`);
  if (b.rounds) {
    const r = String(b.rounds);
    o.rounds = /^\d+$/.test(r)
      ? num(r, /^()(\d+)($)/, n => `${n} rounds`)
      : /for (\d+) rounds/.test(r)
        ? num(r, /(for )(\d+)( rounds)/, n => `${n} rounds`)
        : /\bcap\b/.test(r)
          ? r
          : num(r, /^(|.*\b(?:in|for) )(\d+)( min\b)/, n => `${n} min`);
  }
  if (b.distance_or_time) {
    const d = String(b.distance_or_time);
    o.distance_or_time = /×/.test(d)
      ? num(d, /^()(\d+)( × )/, () => d)
      : /mile/.test(d)
        ? d.replace(/^(\d+(?:\.\d+)?)( miles?)/, (m, n, u) => {
            const k = Math.max(1, Math.round((n * 4) / 3) / 2);
            if (k >= +n) return m;
            cut = `Was ${n}${u}`;
            return k + (k === 1 ? ' mile' : ' miles');
          })
        : num(d, /^()(\d+)( min)/, n => `${n} min`);
  }
  if (b.lines && b.lines.length && !b.lines.some(l => /ramp to|adding weight/i.test(l))) {
    // the Long Arm Superset: 30 s on, 30 s off, so many times through its stations
    const long = /× (\d+)\. .* (\d+) times through/.exec(b.lines[0]);
    // work against the clock (js/hypertrophy.js): "30 s on, 30 s off × 45. …", "As many rounds as possible in 20 min. …"
    const timed = /^(30 s on, 30 s off × |As many (?:rounds|reps) as possible in )(\d+)\b/.exec(
      b.lines[0],
    );
    if (timed && !long) {
      const k = Math.max(5, Math.round((timed[2] * 2) / 15) * 5);
      if (k < +timed[2]) {
        cut = `Was ${timed[2]} min`;
        o.title = t.replace(`(${timed[2]} min)`, `(${k} min)`);
        o.lines = [b.lines[0].replace(timed[0], timed[1] + k), ...b.lines.slice(1)];
      }
    } else if (long) {
      const k = third(+long[2]),
        n = (+long[1] / +long[2]) * k;
      if (k < +long[2]) {
        cut = `Was ${long[1]} min`;
        o.title = t.replace(`(${long[1]} min)`, `(${n} min)`);
        o.lines = b.lines.map((l, i) =>
          i ? l : l.replace(`× ${long[1]}.`, `× ${n}.`).replace(`${long[2]} times`, `${k} times`),
        );
      }
    } else
      o.lines = b.lines.map((l, i) => {
        // On-Ramp writes its rounds, minutes and sets into the lines
        if (i === 0 && /^\d+ rounds?\b/.test(l))
          return num(l, /^()(\d+)( rounds?)/, n => `${n} rounds`);
        if (i === 0 && /^\d+ min\b/.test(l)) return num(l, /^()(\d+)( min)/, n => `${n} min`);
        if (i === 0 && /^\d+ × \d+m\b/.test(l)) return num(l, /^()(\d+)( × )/, n => `${n} reps`);
        if (/warm-up|heavier each/i.test(l)) return l;
        return num(
          num(l, /( · )(\d+)( × )/, () => ''),
          /( · )(\d+)( sets\b)/,
          () => '',
        );
      });
  }
  return cut ? Object.assign(o, { cut }) : b;
}

const testDay = d =>
  /phantoms combine|gut check|retest|\btest\b/i.test(d.session || '') ||
  d.blocks.some(
    b =>
      b.type === 'test' ||
      blockTests(b).length ||
      isCombineBlk(b) ||
      /gut check|strength check/i.test(b.title || '') ||
      (b.exercises || []).some(x => x.test),
  );

const _lighter = new WeakMap();

// The day about a third shorter, or null where the question doesn't belong: test days, Transition Weeks, Lighter Weeks, recovery days.
export function lighterDay(id) {
  const s = SESS[id],
    d = s.day;
  if (_lighter.has(d)) return _lighter.get(d);
  let out = null;
  if (
    !['transition_week', 'final_week'].includes(s.week.type) &&
    s.track !== 'entry' &&
    !LIGHT_WEEKS.includes(`${s.track}-${s.wi}`) &&
    !testDay(d)
  ) {
    const blocks = d.blocks.map(lighterBlock);
    if (blocks.some(b => b.cut)) out = { ...d, blocks };
  }
  _lighter.set(d, out);
  return out;
}

// The answer for a session. One given on another day counts only once that workout was started.
export function feelOf(id) {
  const f = own(state.settings.feel, id) ? state.settings.feel[id] : null;
  return f && (f.d === today() || isDone(id) || sessStarted(id)) && lighterDay(id) ? f.v : '';
}

// The day as it is shown: what the workout screen, the timers and the calorie estimate read.
export const dayFor = id => (['worn', 'sick'].includes(feelOf(id)) ? lighterDay(id) : SESS[id].day);

export function setFeel(id, v) {
  if (v) state.settings.feel[id] = { v, d: today() };
  else delete state.settings.feel[id];
  save();
}
