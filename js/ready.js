/* FMF Program · "How do you feel today?" before a workout, and the small moments that answer a set, a block, a record and a finished week (v1.24.0).
   The lighter version follows the book: "Same loads, about a third less volume" after several short nights (Chapter 8), and when sick,
   rest with a fever, otherwise train easy and skip the hard run (Introduction, "When you miss").
   It is worked out on screen from the day's own blocks. data.js and the program never change. */
'use strict';

/* ======================= READINESS ======================= */
const FEELS = { good: 'Good', worn: 'Worn out', sick: 'Sick' };
// The book's Lighter Weeks (Chapter 3), already cut by a third: [track, week index]. Hypertrophy has none since v1.27.0.
const LIGHT_WEEKS = ['c4-5', 'c5-2', 'c5-3', 'c7-4'];
const HARD_RUN = /\dm sprints|interval|repeat|tempo|threshold|race-pace|shuttle/i;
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
function lighterDay(id) {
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
function feelOf(id) {
  const f = own(S.settings.feel, id) ? S.settings.feel[id] : null;
  return f && (f.d === today() || isDone(id) || sessStarted(id)) && lighterDay(id) ? f.v : '';
}
// The day as it is shown: what the workout screen, the timers and the calorie estimate read.
const dayFor = id => (['worn', 'sick'].includes(feelOf(id)) ? lighterDay(id) : SESS[id].day);
function setFeel(id, v) {
  if (v) S.settings.feel[id] = { v, d: today() };
  else delete S.settings.feel[id];
  save();
}
const FEEL_SAY = {
  worn: 'Lighter today: same weights, about a third less work.',
  sick: "Fever, or sick in your chest or stomach? Rest until you've had a full day with no fever. Only a head cold? Train easy. The workout is about a third shorter, and you skip hard runs.",
};
// What stays on screen once the workout is under way.
const FEEL_ON = {
  worn: FEEL_SAY.worn,
  sick: 'Sick today: a shorter workout, done easy. Skip hard runs. If you have a fever, stop and rest.',
};
// Before the first tap: one optional question. Start workout works without an answer. After that: one line, and Undo.
function feelHTML(id) {
  if (!lighterDay(id)) return '';
  const v = feelOf(id);
  if (isDone(id) || sessStarted(id))
    return own(FEEL_SAY, v)
      ? `<p class="feel-on" id="feel"><span>${isDone(id) ? 'Lighter day: about a third less work.' : FEEL_ON[v]}</span>${isDone(id) ? '' : '<button class="linkbtn" data-feel="">Do the full workout</button>'}</p>`
      : '';
  return `<section class="feel" id="feel"><h2 id="feelQ">How do you feel today?</h2><div class="seg seg3" role="group" aria-labelledby="feelQ">${Object.keys(
    FEELS,
  )
    .map(
      k => `<button type="button" data-feel="${k}" aria-pressed="${k === v}">${FEELS[k]}</button>`,
    )
    .join('')}</div><p role="status">${own(FEEL_SAY, v) ? FEEL_SAY[v] : ''}</p></section>`;
}
// Once the workout starts, the question folds into its one line without moving what is under the thumb.
function foldFeel(id) {
  const q = $('#view section.feel'),
    box = $('#view .blocks');
  if (!q || !box || !(isDone(id) || sessStarted(id))) return;
  const was = box.getBoundingClientRect().top,
    t = document.createElement('template');
  t.innerHTML = feelHTML(id);
  q.replaceWith(t.content);
  const d = (box.getBoundingClientRect().top - was) / cssScale();
  if (d) window.scrollBy(0, d);
}
function tapFeel(id, v) {
  const y = window.scrollY;
  setFeel(id, v && v === feelOf(id) ? '' : v);
  Haptic.tap();
  render();
  window.scrollTo(0, y);
  const b = v && $(`#feel [data-feel="${v}"]`);
  if (b) b.focus({ preventScroll: true });
  else if (!v) toast('Back to the full workout');
}
// Saved answers: known sessions and known words only.
function cleanFeel(v) {
  const o = {};
  if (isObj(v))
    for (const k of Object.keys(v))
      if (own(SESS, k) && isObj(v[k]) && own(FEELS, v[k].v) && isDay(v[k].d))
        o[k] = { v: v[k].v, d: v[k].d };
  return o;
}

/* ======================= MOMENTS ======================= */
// A short flash on one thing: the check just tapped, the block just finished. Never on a redraw.
function flash(el) {
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
  setTimeout(() => el.classList.remove('hit'), 600);
}
// A new record: a banner over the top bar for 4 seconds. It never waits for an answer, and a tap puts it away.
const Record = {
  t: null,
  show(name, big, sub) {
    const el = $('#record');
    if (!el) return;
    el.replaceChildren(
      ...[
        ['span', 'New record', 'pr-tag'],
        ['b', big],
        ['span', name],
        ['small', sub],
      ].map(([tag, text, cls]) => {
        const x = document.createElement(tag);
        x.textContent = text;
        if (cls) x.className = cls;
        return x;
      }),
    );
    $('#toast').classList.remove('on');
    el.classList.add('on');
    Sfx.triad();
    Haptic.win();
    clearTimeout(Record.t);
    Record.t = setTimeout(Record.hide, 4000);
  },
  hide() {
    clearTimeout(Record.t);
    const el = $('#record');
    if (el) el.classList.remove('on');
  },
};
$('#record').addEventListener('click', Record.hide);
// One banner per lift or test per workout. Kept with the workout under way (settings.ui.sess), so a reload doesn't show it twice.
const recSeen = new Set();
function firstRecord(sid, key) {
  if (!sessUi(sid) && !isDone(sid)) sessMark(sid);
  const u = sessUi(sid),
    k = `${sid}|${key}`;
  if (!u) {
    if (recSeen.has(k)) return false;
    recSeen.add(k);
    return true;
  }
  if ((u.rec || []).includes(key)) return false;
  u.rec = [...(u.rec || []), key];
  save();
  return true;
}
// A test typed in a workout: a record when it beats every earlier result.
function testRecord(sid, type) {
  const now = testOf(sid, type),
    t = TESTS[type],
    old = S.tests.filter(x => x.type === type && x !== now).map(x => +x.value);
  if (!now || !old.length) return;
  const best = t.lower ? Math.min(...old) : Math.max(...old);
  if ((t.lower ? now.value < best : now.value > best) && firstRecord(sid, `test:${type}`))
    Record.show(
      t.label.replace(/ 1RM$/, ' one-rep max'),
      fmtVal(type, now.value),
      `Last best: ${fmtVal(type, best)}`,
    );
}
// This week on the finish summary: one mark per day, and the day just done fills in.
function weekRow(id) {
  const w = SESS[id].week,
    n = w.ids.filter(isDone).length;
  if (w.ids.length < 2) return '';
  return `<div class="wk-fin"><div class="wk-pips" aria-hidden="true">${w.ids.map(x => `<i class="${isDone(x) ? 'ok' : ''}${x === id ? ' new' : ''}">${isDone(x) ? '✓' : ''}</i>`).join('')}</div><span>${n === w.ids.length ? 'Week done. Every session.' : `${n} of ${w.ids.length} this week`}</span></div>`;
}
