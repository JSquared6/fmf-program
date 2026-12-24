/* FMF Program · First run: three screens (what the program is, On-Ramp or Entry Week, where to start), since v1.8.0.
   Height and gender are asked at the first weigh-in or test instead. Every screen can be skipped straight into the app.
   The full guide is under More → How the program works. The 'you' screen is kept for old links only. */
'use strict';

const OB_STEPS = ['hello', 'start', 'pick'];
const GUIDE_STEPS = ['start', 'entry', 'cycles', 'tests', 'beyond'];   // More → How the program works: the guide alone, no setup
const OB_TITLES = { hello: 'Welcome', start: 'Where to start', entry: 'The Entry Week', cycles: 'Cycles and Transition Weeks', tests: 'When you test', beyond: 'Beyond the 52 weeks', you: 'About you', pick: 'Pick your start' };

// The testing calendar, read from the book's own table so the guide never drifts from it.
function obCalendar() {
  const rows = String(TY.tests.calendar || '').split('\n').filter(l => l.startsWith('|') && !/^\|\s*-/.test(l));
  const head = rows.shift(); if (!head) return [];
  const days = head.split('|').slice(2, -1).map(s => s.trim());
  return rows.map(r => {
    const c = r.split('|').slice(1, -1).map(s => s.trim().replace(/\*\*/g, ''));
    return { when: c[0], tests: c.slice(1).map((t, i) => t && t !== '—' ? `<b>${esc(days[i])}</b> ${esc(t)}` : '').filter(Boolean) };
  });
}
const obDot = (k, i) => `<span class="ob-dot" aria-hidden="true" data-on="${i <= k}"></span>`;

function obScreen(step) {
  const st = S.settings, P = S.profile;
  const cyc = TRACKS.filter(t => /^c\d/.test(t.key));
  switch (step) {
    case 'hello': return `
      <div class="ob-hero"><div class="eyebrow">The Force Multiplication Fitness Program</div>
        <h1>One year.<br>Seven cycles.<br><span>Every day is interview day.</span></h1></div>
      <p>This app is the whole program from the book: every session, every test, your logs and PRs, and the weights worked out for you. It all stays on this phone.</p>
      <p class="muted ob-small">Two more screens: where to start, then your first session. How the whole year is laid out is under <b>More → How the program works</b>.</p>`;
    case 'start': return `
      <h2>On-Ramp or Entry Week?</h2>
      <p>The Entry Week assumes you can already do all three:</p>
      <div class="card ob-check"><ul class="ob-list ticks"><li>Run <b>2 miles</b> without stopping</li><li>Do a few <b>strict pull-ups</b> (the On-Ramp's standard is 4)</li><li>Move a <b>loaded bar</b>: squat, deadlift, press</li></ul></div>
      <div class="ob-two">
        <div class="card ob-path" data-c="${COLORS.onramp}"><div class="eyebrow">Can't do all three yet</div><h3>On-Ramp · 8 weeks</h3>
          <p>Builds the base the program expects: bodyweight strength, the main lifts at moderate loads, a 2-mile you can train from, and a pack you can carry for an hour.</p>
          <p class="muted ob-small">Optional, and outside the 52 weeks. Repeat it as often as you need. When you meet its standards, start the Entry Week.</p></div>
        <div class="card ob-path" data-c="${COLORS.entry}"><div class="eyebrow">Can do all three</div><h3>Entry Week</h3>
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
    case 'cycles': return `
      <h2>Seven cycles, each ending in a Transition Week</h2>
      <p>After the Entry Week come seven training cycles. Each one builds on the last.</p>
      <div class="ob-line">${cyc.map(t => { const n = t.weeks.filter(w => w.type !== 'transition_week').length, tw = t.weeks.some(w => w.type === 'transition_week');
        return `<div class="ob-cyc" data-c="${t.color}"><b>${esc(t.name)}</b><span>${n} week${n === 1 ? '' : 's'}${tw ? ' <i>+ Transition Week</i>' : ''}</span></div>`; }).join('')}</div>
      <div class="card stack ob-tight bl-accent"><b>What a Transition Week is for</b>
        <p class="m0">It closes the cycle you finished: you <b>test</b> what it built, take that cycle's <b>Gut Check</b>, then <b>recover</b> before the next cycle starts on Monday.</p>
        <div class="ob-days"><div><b>Mon</b> Phantoms Combine</div><div><b>Tue</b> Push-ups, sit-ups, 2-mile</div><div><b>Wed</b> Gut Check</div><div><b>Thu–Fri</b> Recover (Friday Strength Check after the first two cycles)</div></div></div>`;
    case 'tests': return `
      <h2>When you test</h2>
      <p>The <b>Phantoms Combine</b> opens the program, closes every cycle, and closes the program. A few lifts and sprints are tested inside the cycles where they matter. The app puts every test on the right day, and your results feed the worked-out weights.</p>
      <div class="ob-cal">${obCalendar().map(r => `<div class="card ob-calrow"><b class="ob-when">${esc(r.when)}</b><div class="ob-days">${r.tests.map(t => `<div>${t}</div>`).join('')}</div></div>`).join('')}</div>
      <p class="muted ob-small">You can log a test any time under <b>Progress</b>, for example if you already know your 1RM.</p>`;
    case 'beyond': return `
      <h2>Beyond the 52 weeks</h2>
      <p>Three libraries sit outside the program. None of them replace a program session.</p>
      <div class="stack">
        <div class="card ob-path" data-c="${COLORS.hotel}"><div class="eyebrow">Traveling</div><h3>Hotel WODs</h3>
          <p>20 workouts built for a hotel gym: dumbbells, a bench, a treadmill.</p>
          <ul class="ob-list"><li><b>Away a few days:</b> stay in the program and use the hotel gym options.</li><li><b>Away a week or more:</b> pause the program and run Hotel WODs.</li></ul></div>
        <div class="card ob-path" data-c="${COLORS.wod}"><div class="eyebrow">Want more</div><h3>WOD Library</h3>
          <p>51 standalone workouts for a rest week, a Saturday when you want more than an easy run, or the time between programs.</p></div>
        <div class="card ob-path" data-c="${COLORS.gut === '#2B2B2B' ? 'var(--khaki)' : COLORS.gut}"><div class="eyebrow">A hard benchmark</div><h3>Gut Checks</h3>
          <p>17 in all. <b>7 are already in the program.</b> The other <b>10 are yours</b> whenever you want to go above and beyond.</p></div>
      </div>
      <p class="muted ob-small">Find them all under <b>More</b>. There's a "Traveling?" shortcut on the Train screen too.</p>`;
    case 'you': return `
      <h2>About you <span class="pill">Optional</span></h2>
      <p class="muted mt4">Fill in what you know. All of it stays on this phone, and you can change it later in Settings.</p>
      <form class="stack" id="obYou" autocomplete="off">
        <div class="card stack"><label class="f">What should we call you?<input id="pPref" maxlength="40" placeholder="Preferred name or username" value="${esc(P.preferred)}"></label>
          <div class="grid3"><label class="f">First<input id="pFirst" maxlength="40" value="${esc(P.first)}"></label><label class="f">Middle<input id="pMid" maxlength="40" value="${esc(P.middle)}"></label><label class="f">Last<input id="pLast" maxlength="40" value="${esc(P.last)}"></label></div>
          <div class="grid2"><label class="f">Birthday<input id="pBday" type="date" value="${esc(P.birthday)}"></label><div class="f ob-age"><span>Age</span><b id="pAge">${obAge(P.birthday) ?? '—'}</b></div></div></div>
        <div class="card stack"><b>Gender</b><div class="seg" id="obG"><button type="button" data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button type="button" data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div>
          <p class="muted ob-small m0">Sets your Phantoms Combine bracket and the book's loads for men or women.</p>
          <b>Units</b><div class="seg" id="obU"><button type="button" data-v="lb" aria-pressed="${st.units === 'lb'}">Pounds (lb)</button><button type="button" data-v="kg" aria-pressed="${st.units === 'kg'}">Kilograms (kg)</button></div></div>
        <details class="card" id="obStats"><summary><b>Numbers you already know</b> <span class="muted ob-small">· skip if you'll test in the Entry Week</span></summary>
          <div class="stack mt12">
            <div class="grid2"><label class="f">Bodyweight (${U()})<input id="sBw" type="number" min="0" step="any" inputmode="decimal"></label><label class="f">Waist (${LEN()})<input id="sWa" type="number" min="0" step="any" inputmode="decimal"></label></div>
            <div class="grid3">${[['squat', 'Squat 1RM'], ['bench', 'Bench 1RM'], ['dead', 'Deadlift 1RM']].map(([k, l]) => `<label class="f">${l}<input data-t="${k}" type="number" min="0" step="any" inputmode="decimal" placeholder="${U()}"></label>`).join('')}</div>
            <div class="grid2"><label class="f">2-mile (m:ss)<input data-t="two" inputmode="numeric" placeholder="16:30"></label><label class="f">Pull-ups (max)<input data-t="pullups" type="number" min="0" inputmode="numeric"></label></div>
            <div class="grid2"><label class="f">Push-ups (2 min)<input data-t="pushups" type="number" min="0" inputmode="numeric"></label><label class="f">Sit-ups (2 min)<input data-t="situps" type="number" min="0" inputmode="numeric"></label></div>
            <p class="muted ob-small m0">These are saved as today's results, so the app can work out your weights right away. Testing in the Entry Week replaces them.</p></div></details>
      </form>`;
    case 'pick': return `
      <h2>${P.preferred ? `${esc(P.preferred)}, where` : 'Where'} do you want to start?</h2>
      <div class="list" id="obPick">
        <button class="li ob-pick" data-start="entry" data-c="${COLORS.entry}"><div class="t"><b>Entry Week <span class="pill">Recommended</span></b><span>Start the 52 weeks: test everything this week, then Hypertrophy.</span></div><span class="chev">›</span></button>
        <button class="li ob-pick" data-start="onramp" data-c="${COLORS.onramp}"><div class="t"><b>On-Ramp · 8 weeks</b><span>Build the base first. Then the Entry Week.</span></div><span class="chev">›</span></button>
        <button class="li ob-pick" data-start="pick" data-c="var(--khaki)"><div class="t"><b>I'm partway through</b><span>Pick your cycle and check off what you've done.</span></div><span class="chev">›</span></button>
        <button class="li ob-pick" data-start="free" data-c="var(--line)"><div class="t"><b>Just let me in</b><span>Look around and start wherever you like.</span></div><span class="chev">›</span></button>
      </div>
      <div class="row ob-units"><span class="muted ob-small">Units</span><div class="seg" id="obU"><button type="button" data-v="lb" aria-pressed="${st.units === 'lb'}">lb</button><button type="button" data-v="kg" aria-pressed="${st.units === 'kg'}">kg</button></div></div>
      <p class="muted ob-small ob-minor">Just browsing? <button class="linkbtn" id="obSample">Load sample data</button> to see the app filled in. Remove it any time in Settings.</p>`;
  }
  return '';
}
function obAge(b) {
  if (!isDay(b)) return null; const [y, m, d] = b.split('-').map(Number), t = new Date();
  let a = t.getFullYear() - y; if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a--;
  return a >= 0 && a < 130 ? a : null;
}
function viewWelcome(n) {
  const k = Math.max(0, Math.min(OB_STEPS.length - 1, +n || 0)), step = OB_STEPS[k], last = k === OB_STEPS.length - 1;
  return `<section class="ob" data-step="${step}">
    <div class="ob-top"><div class="ob-dots" role="progressbar" aria-valuemin="1" aria-valuemax="${OB_STEPS.length}" aria-valuenow="${k + 1}" aria-label="Step ${k + 1} of ${OB_STEPS.length}: ${OB_TITLES[step]}">${OB_STEPS.map((_, i) => obDot(k, i)).join('')}</div>
      <button class="ob-skip" id="obSkip">Skip<span class="sr-only"> the guide and open the app</span></button></div>
    <div class="ob-body" id="obBody">${obScreen(step)}</div>
    ${last ? '' : `<div class="ob-nav">${k ? `<button class="btn" id="obBack">Back</button>` : '<span></span>'}<button class="btn primary" id="obNext">${k === 0 ? 'Get started' : step === 'you' ? 'Save and continue' : 'Next'}</button></div>`}
  </section>`;
}
function obGo(k) { go(`#welcome/${k}`); }
function obFinish(where) {
  S.settings.welcomed = true; S.settings.guideSeen = true; S.settings.start = where; save();
  trainTrack = where === 'onramp' ? 'onramp' : where === 'pick' ? 'c1' : where === 'entry' ? 'entry' : null;
  if (where === 'pick') toast('Pick your cycle, then open a session and mark the ones you’ve done.');
  go(where === 'entry' ? '#s/entry-0-0' : where === 'onramp' ? '#s/onramp-0-0' : '#train');
}
function obSaveYou() {
  const v = id => ($('#' + id) ? $('#' + id).value.trim() : '');
  Object.assign(S.profile, { preferred: v('pPref'), first: v('pFirst'), middle: v('pMid'), last: v('pLast'), birthday: isDay(v('pBday')) ? v('pBday') : '' });
  const bw = v('sBw'), wa = v('sWa'); let saved = 0;
  if (bw || wa) { const b = bw && inRange(+fromW(bw), 'bw') ? +fromW(bw) : null, w = wa && inRange(+fromLen(wa), 'waist') ? +fromLen(wa) : null; if (b || w) { S.body.push({ id: uid(), date: today(), bw: b, waist: w }); saved++; } }
  $$('#obYou [data-t]').forEach(i => {
    const raw = i.value.trim(); if (!raw) return; const type = i.dataset.t, t = TESTS[type];
    const val = testValue(t.unit, t.unit === 'time' ? parseTime(raw) : t.unit === 'lb' ? +fromW(raw) : +raw);
    if (val != null) { S.tests.push({ id: uid(), ts: Date.now(), type, date: today(), value: val, note: 'Entered at setup' }); saved++; }
  });
  save(); if (saved) toast(`${saved} number${saved === 1 ? '' : 's'} saved`);
}
AFTER.welcome = n => {
  const k = Math.max(0, Math.min(OB_STEPS.length - 1, +n || 0)), step = OB_STEPS[k];
  $('#obSkip').addEventListener('click', () => { if (step === 'you') obSaveYou(); obFinish('free'); });
  const nx = $('#obNext'); if (nx) nx.addEventListener('click', () => { if (step === 'you') obSaveYou(); obGo(k + 1); });
  const bk = $('#obBack'); if (bk) bk.addEventListener('click', () => obGo(k - 1));
  // swipe between screens
  let x0 = null; const body = $('#obBody');
  body.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  body.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) < 60 || step === 'you') return; if (dx < 0 && k < OB_STEPS.length - 1) obGo(k + 1); else if (dx > 0 && k) obGo(k - 1); });
  if (step === 'you') {
    const seg = (id, key) => $('#' + id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings[key] = b.dataset.v; if (key === 'bracket') S.profile.gender = b.dataset.v; save(); $$(`#${id} button`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
    seg('obG', 'bracket'); seg('obU', 'units');
    $('#pBday').addEventListener('input', e => { $('#pAge').textContent = obAge(e.target.value) ?? '—'; });
    $('#obYou').addEventListener('submit', e => { e.preventDefault(); obSaveYou(); obGo(k + 1); });
  }
  if (step === 'pick') {
    $('#obU').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.units = b.dataset.v; save(); $$('#obU button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#obPick').addEventListener('click', e => { const b = e.target.closest('[data-start]'); if (b) obFinish(b.dataset.start); });
    $('#obSample').addEventListener('click', () => { S.settings.guideSeen = true; loadSample(); });
  }
};

// More → How the program works: the same explanation, any time, without the setup screens.
function viewGuide(n) {
  const k = Math.max(0, Math.min(GUIDE_STEPS.length - 1, +n || 0)), step = GUIDE_STEPS[k], last = k === GUIDE_STEPS.length - 1;
  return `<section class="ob ob-guide" data-step="${step}">
    <div class="ob-top"><div class="ob-dots" role="progressbar" aria-valuemin="1" aria-valuemax="${GUIDE_STEPS.length}" aria-valuenow="${k + 1}" aria-label="Page ${k + 1} of ${GUIDE_STEPS.length}: ${OB_TITLES[step]}">${GUIDE_STEPS.map((_, i) => obDot(k, i)).join('')}</div>
      <button class="ob-skip" id="obSkip">Close</button></div>
    <div class="ob-body" id="obBody">${obScreen(step)}</div>
    <div class="ob-nav">${k ? `<button class="btn" id="obBack">Back</button>` : '<span></span>'}<button class="btn primary" id="obNext">${last ? 'Done' : 'Next'}</button></div>
  </section>`;
}
AFTER.guide = n => {
  const k = Math.max(0, Math.min(GUIDE_STEPS.length - 1, +n || 0)), last = k === GUIDE_STEPS.length - 1;
  $('#obSkip').addEventListener('click', () => go('#more'));
  $('#obNext').addEventListener('click', () => go(last ? '#more' : `#guide/${k + 1}`));
  const bk = $('#obBack'); if (bk) bk.addEventListener('click', () => go(`#guide/${k - 1}`));
  let x0 = null; const body = $('#obBody');
  body.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  body.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) < 60) return; if (dx < 0 && !last) go(`#guide/${k + 1}`); else if (dx > 0 && k) go(`#guide/${k - 1}`); });
};
