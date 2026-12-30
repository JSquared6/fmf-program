import { isDay } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { SESS, TRACKS } from '../../program/sessions.js';
import { setTipDue } from '../shared/install.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { state } from '../../store/state.js';
import { go } from '../../ui/router.js';

const OB_STEPS = ['hello', 'where'];

const GUIDE_STEPS = ['start', 'entry', 'cycles', 'tests', 'beyond']; // More → How the program works: the guide alone, no setup

const OB_TITLES = {
  hello: 'Welcome',
  start: 'Where to start',
  entry: 'The Entry Week',
  cycles: 'Cycles and Transition Weeks',
  tests: 'When you test',
  beyond: 'Beyond the 52 weeks',
  where: 'Where you are',
};

// The testing calendar, read from the book's own table so the guide never drifts from it.
function obCalendar() {
  const rows = String(TY.tests.calendar || '')
    .split('\n')
    .filter(l => l.startsWith('|') && !/^\|\s*-/.test(l));
  const head = rows.shift();
  if (!head) return [];
  const days = head
    .split('|')
    .slice(2, -1)
    .map(s => s.trim());
  return rows.map(r => {
    const c = r
      .split('|')
      .slice(1, -1)
      .map(s => s.trim().replace(/\*\*/g, ''));
    return {
      when: c[0],
      tests: c
        .slice(1)
        .map((t, i) => (t && t !== '—' ? `<b>${esc(days[i])}</b> ${esc(t)}` : ''))
        .filter(Boolean),
    };
  });
}

const obDot = (k, i) => `<span class="ob-dot" aria-hidden="true" data-on="${i <= k}"></span>`;

function obScreen(step) {
  const st = state.settings;
  const cyc = TRACKS.filter(t => /^c\d/.test(t.key));
  switch (step) {
    case 'hello':
      return `
      <div class="ob-hero">
        <h1>Every day is interview day.</h1></div>
      <h2>Can you do all three today?</h2>
      <div class="card ob-check"><ul class="ob-list"><li>Run <b>2 miles</b> without stopping</li><li>Do a few <b>strict pull-ups</b></li><li>Squat, deadlift and press a <b>loaded bar</b></li></ul></div>
      <div class="row ob-units"><div class="seg" id="obU" role="group" aria-label="Weights in"><button type="button" data-v="lb" aria-pressed="${st.units === 'lb'}">lb</button><button type="button" data-v="kg" aria-pressed="${st.units === 'kg'}">kg</button></div><span class="spacer"></span><div class="seg" id="obG" role="group" aria-label="Loads for men or women"><button type="button" data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button type="button" data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div></div>
      <div class="stack" id="obPick">
        <button class="btn primary wide ob-ans" data-start="entry"><b>Yes, start the program</b><span>Week 1 tests what you can do and sets your weights.</span></button>
        <button class="btn wide ob-ans" data-start="onramp"><b>Not yet, build me up first</b><span>8 weeks that get you ready for all three.</span></button>
      </div>
      <div class="ob-more"><button class="linkbtn" id="obWhere">I'm partway through</button><button class="linkbtn" id="obSkip">Just look around</button></div>`;
    case 'where':
      return `
      <h2>Which week are you in?</h2>
      <p class="muted">Tap your cycle, then your week. Train opens on that week.</p>
      <div class="list" id="obWeeks">${cyc
        .map(t =>
          t.weeks.length === 1
            ? `<button class="li ob-pick" data-from="${t.weeks[0].ids[0]}"><div class="t"><b>${esc(t.name)}</b><span>${esc(t.short)}</span></div><span class="chev">›</span></button>`
            : `<details class="card fold-card ob-pick"><summary>${esc(t.name)}</summary><div class="ob-wks">${t.weeks.map(w => `<button class="btn" data-from="${w.ids[0]}">${esc(w.label.replace(/ of \d+$/, ''))}</button>`).join('')}</div></details>`,
        )
        .join('')}</div>
      <p class="muted ob-small">Still in the Entry Week or On-Ramp? Go back and pick that one.</p>`;
    case 'start':
      return `
      <h2>On-Ramp or Entry Week?</h2>
      <p>The Entry Week assumes you can already do all three:</p>
      <div class="card ob-check"><ul class="ob-list ticks"><li>Run <b>2 miles</b> without stopping</li><li>Do a few <b>strict pull-ups</b> (the On-Ramp's standard is 4)</li><li>Move a <b>loaded bar</b>: squat, deadlift, press</li></ul></div>
      <div class="ob-two">
        <div class="card ob-path"><div class="eyebrow">Can't do all three yet</div><h3>On-Ramp · 8 weeks</h3>
          <p>Builds the base the program expects: bodyweight strength, the main lifts at moderate loads, a 2-mile you can train from, and a pack you can carry for an hour.</p>
          <p class="muted ob-small">Optional, and outside the 52 weeks. Repeat it as often as you need. When you meet its standards, start the Entry Week.</p></div>
        <div class="card ob-path"><div class="eyebrow">Can do all three</div><h3>Entry Week</h3>
          <p>Day one of the 52-week program. You test everything, and your numbers set every load that follows.</p></div>
      </div>`;
    case 'entry': {
      const ew = obCalendar().find(r => /entry/i.test(r.when));
      return `
      <h2>Why the program starts with tests</h2>
      <p>The Entry Week is a week of tests, not training. It gives you a starting line, and it gives the app your numbers, so every <b>"75% of your 1RM"</b> in the book shows up as a real weight on the bar.</p>
      <div class="card"><div class="eyebrow mb8">Entry Week</div><div class="ob-days">${(ew ? ew.tests : []).map(t => `<div>${t}</div>`).join('')}</div></div>
      <p class="hint">Do the tests honestly, even the bad ones. A low number now means a bigger PR later, and loads that fit you.</p>`;
    }
    case 'cycles':
      return `
      <h2>Seven cycles, each ending in a Transition Week</h2>
      <p>After the Entry Week come seven training cycles. Each one builds on the last.</p>
      <div class="ob-line">${cyc
        .map(t => {
          const n = t.weeks.filter(w => w.type !== 'transition_week').length,
            tw = t.weeks.some(w => w.type === 'transition_week');
          return `<div class="ob-cyc"><b>${esc(t.name)}</b><span>${n} week${n === 1 ? '' : 's'}${tw ? ' <i>+ Transition Week</i>' : ''}</span></div>`;
        })
        .join('')}</div>
      <div class="card stack ob-tight bl-accent"><b>What a Transition Week is for</b>
        <p class="m0">It closes the cycle you finished: you <b>test</b> what it built, take that cycle's <b>Gut Check</b>, then <b>recover</b> before the next cycle starts on Monday.</p>
        <div class="ob-days"><div><b>Mon</b> Phantoms Combine</div><div><b>Tue</b> Push-ups, sit-ups, 2-mile</div><div><b>Wed</b> Gut Check</div><div><b>Thu–Fri</b> Recover (Friday Strength Check after the first two cycles)</div></div></div>`;
    case 'tests':
      return `
      <h2>When you test</h2>
      <p>The <b>Phantoms Combine</b> opens the program, closes every cycle, and closes the program. A few lifts and sprints are tested inside the cycles where they matter. The app puts every test on the right day, and your results feed the worked-out weights.</p>
      <div class="ob-cal">${obCalendar()
        .map(
          r =>
            `<div class="card ob-calrow"><b class="ob-when">${esc(r.when)}</b><div class="ob-days">${r.tests.map(t => `<div>${t}</div>`).join('')}</div></div>`,
        )
        .join('')}</div>
      <p class="muted ob-small">You can log a test any time under <b>Progress</b>, for example if you already know your 1RM.</p>`;
    case 'beyond':
      return `
      <h2>Beyond the 52 weeks</h2>
      <p>Three libraries sit outside the program. None of them replace a program session.</p>
      <div class="stack">
        <div class="card ob-path"><div class="eyebrow">Traveling</div><h3>Hotel WODs</h3>
          <p>20 workouts built for a hotel gym: dumbbells, a bench, a treadmill.</p>
          <ul class="ob-list"><li><b>Away a few days:</b> stay in the program and use the hotel gym options.</li><li><b>Away a week or more:</b> pause the program and run Hotel WODs.</li></ul></div>
        <div class="card ob-path"><div class="eyebrow">Want more</div><h3>WOD Library</h3>
          <p>51 standalone workouts for a rest week, a Saturday when you want more than an easy run, or the time between programs.</p></div>
        <div class="card ob-path"><div class="eyebrow">A hard benchmark</div><h3>Gut Checks</h3>
          <p>17 in all. <b>7 are already in the program.</b> The other <b>10 are yours</b> whenever you want to go above and beyond.</p></div>
      </div>
      <p class="muted ob-small">Find them all under <b>More</b>. There's a "Traveling?" shortcut on the Train screen too.</p>`;
  }
  return '';
}

export function obAge(b) {
  if (!isDay(b)) return null;
  const [y, m, d] = b.split('-').map(Number),
    t = new Date();
  let a = t.getFullYear() - y;
  if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a--;
  return a >= 0 && a < 130 ? a : null;
}

export function viewWelcome(n) {
  const k = +n === 1 ? 1 : 0,
    step = OB_STEPS[k];
  return `<section class="ob" data-step="${step}">${k ? '<div class="ob-top"><button class="back m0" id="obBack">← Back</button></div>' : ''}
    <div class="ob-body" id="obBody">${obScreen(step)}</div></section>`;
}

// from: the first session of the week they are in, for someone partway through.
function obFinish(where, from) {
  Object.assign(state.settings, {
    welcomed: true,
    guideSeen: true,
    start: where,
    from: from || '',
  });
  save();
  setTrainTrack(from ? SESS[from].track : where === 'onramp' || where === 'entry' ? where : null);
  setTipDue(true); // how to save the app, after the choice and before the first set
  go(where === 'entry' ? '#s/entry-0-0' : where === 'onramp' ? '#s/onramp-0-0' : '#train');
}

export const wireWelcome = () => {
  const on = (id, fn) => {
    const x = $(id);
    if (x) x.addEventListener('click', fn);
  };
  on('#obPick', e => {
    const b = e.target.closest('[data-start]');
    if (b) obFinish(b.dataset.start);
  });
  on('#obWeeks', e => {
    const b = e.target.closest('[data-from]');
    if (b) obFinish('pick', b.dataset.from);
  });
  on('#obSkip', () => obFinish('free'));
  on('#obWhere', () => go('#welcome/1'));
  on('#obBack', () => go('#welcome'));
  on('#obG', e => {
    const b = e.target.closest('button');
    if (!b) return;
    state.settings.bracket = state.profile.gender = b.dataset.v;
    save();
    $$('#obG button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  on('#obU', e => {
    const b = e.target.closest('button');
    if (!b) return;
    state.settings.units = b.dataset.v;
    save();
    $$('#obU button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
};

// More → How the program works: the same explanation, any time, without the setup screens.
export function viewGuide(n) {
  const k = Math.max(0, Math.min(GUIDE_STEPS.length - 1, +n || 0)),
    step = GUIDE_STEPS[k],
    last = k === GUIDE_STEPS.length - 1;
  return `<section class="ob ob-guide" data-step="${step}">
    <div class="ob-top"><div class="ob-dots" role="progressbar" aria-valuemin="1" aria-valuemax="${GUIDE_STEPS.length}" aria-valuenow="${k + 1}" aria-label="Page ${k + 1} of ${GUIDE_STEPS.length}: ${OB_TITLES[step]}">${GUIDE_STEPS.map((_, i) => obDot(k, i)).join('')}</div>
      <button class="ob-skip" id="obSkip">Close</button></div>
    <div class="ob-body" id="obBody">${obScreen(step)}</div>
    <div class="ob-nav">${k ? `<button class="btn" id="obBack">Back</button>` : '<span></span>'}<button class="btn primary" id="obNext">${last ? 'Done' : 'Next'}</button></div>
  </section>`;
}

export const wireGuide = n => {
  const k = Math.max(0, Math.min(GUIDE_STEPS.length - 1, +n || 0)),
    last = k === GUIDE_STEPS.length - 1;
  $('#obSkip').addEventListener('click', () => go('#more'));
  $('#obNext').addEventListener('click', () => go(last ? '#more' : `#guide/${k + 1}`));
  const bk = $('#obBack');
  if (bk) bk.addEventListener('click', () => go(`#guide/${k - 1}`));
  let x0 = null;
  const body = $('#obBody');
  body.addEventListener(
    'touchstart',
    e => {
      x0 = e.touches[0].clientX;
    },
    { passive: true },
  );
  body.addEventListener('touchend', e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) < 60) return;
    if (dx < 0 && !last) go(`#guide/${k + 1}`);
    else if (dx > 0 && k) go(`#guide/${k - 1}`);
  });
};
