/* FMF Program · Tips tour: a short walk-through the first time each main screen opens.
   Each tip points at a real part of the screen. Turn tips off, or bring them back, in Settings. */
'use strict';

// One tour per main screen. A step whose target isn't on screen right now is left out.
const TOURS = {
  train: [
    { sel: '.pickup', t: 'Start here every day', d: 'Your next workout is always on this card. Tap <b>Start session</b>. The app remembers where you left off.' },
    { sel: '.wk-row', t: 'This week', d: 'Five sessions a week. Done days are green and the next one is outlined. Tap any day to open it.' },
    { sel: '#mapBtn', t: 'The whole program', d: 'On-Ramp is optional. Entry Week comes first, then the cycles. <b>Program map</b> shows every week and session.' },
    { sel: '.quick', t: 'Traveling or want more?', d: '<b>Hotel WODs</b> need little or no equipment. Extra WODs and Gut Checks are there when you want to go above and beyond.' },
    { sel: '#quickBtn', t: 'Log anything fast', d: 'The <b>＋</b> button logs a meal, a weigh-in, a run or ruck, or a test from any screen. It also starts a stopwatch and opens the Combine.' },
    { sel: '.tabbar', t: 'Everything else', d: '<b>Fuel</b>: meals and weigh-ins. <b>Progress</b>: your numbers, tiers, runs and PRs. <b>More</b>: library, settings and backup.' },
  ],
  session: [
    { sel: '.s-strip', t: 'Where you are', d: 'The block you are on, time since your first set, and a bar for the whole session.' },
    { sel: '.blk.cur .set', t: 'Log your sets', d: 'Grey numbers are a starting suggestion. Tap ✓ when a set is done and the rest timer starts. A block folds once every set is checked.' },
    { sel: '#sMenu', t: 'Options', d: '<b>⋯</b> holds Screen stays on, Auto rest timer, and Previous or Skip. <b>⏱</b> is a stopwatch for timed work.' },
    { sel: '.complete-bar', t: 'Finish up', d: 'Everything saves as you go. Tap <b>Finish workout</b> for your summary and the next session.' },
  ],
  fuel: [
    { sel: '.fuel-tgt', t: 'The day at a glance', d: 'Calories and protein against the targets for your current cycle. Carbs and fat are rough counts. Calories burned in training show beside them and are never subtracted.' },
    { sel: '.slots .slot', t: 'Log by meal', d: 'Tap a meal and enter whatever you track, even just calories. <b>Same as yesterday</b> copies a meal you repeat.' },
    { sel: '.dayswitch', t: 'Fix another day', d: 'The arrows move a day at a time. Tap the date to jump to any day.' },
    { sel: '#weighBtn', t: 'Weigh in weekly', d: 'Once a week, same time of day, is enough to see the trend. Add your waist to see your waist-to-height ratio.' },
  ],
  // The Combine tour walks the whole test in order. Loads, block times and scores are read from CB, so they always match the scorer.
  combine: [
    { sel: '#view .sec-h', t: 'What the Phantoms Combine is', d: 'A 45-minute test: a 10-minute warm-up, then a new event every 5 minutes. Six events are scored, up to 6 points each, for <b>36</b> in all. The next tips walk you through it in order.' },
    { sel: '#view .sec-h', t: 'Why and when you take it', d: 'One score that shows whether all of your training is moving you forward, not just one lift. It <b>opens the program</b> (Entry Week, Monday), <b>closes every cycle</b> (the Transition Week Monday) and closes the program. The app puts it on the right day for you.' },
    { sel: '#view .seg', t: 'Your bracket', d: () => `Male or Female sets the loads and the scores. It starts from the gender in your profile. Loads now: hex bar ${cbL().dl}, kettlebells 2 × ${cbL().kb}, sandbag ${cbL().bag}.` },
    { sel: '#view .clock', t: 'Run it with the clock', d: 'Tap <b>Start</b>. The first 10:00 is your warm-up: practice reps and set out your gear. Then a new 5-minute block opens every 5 minutes, with a beep. <b>The clock never stops.</b> You choose when to start inside each block, but your work and rest must fit before it closes. It keeps counting if you leave this screen.' },
    { sel: '#cbForm .ev:nth-of-type(1)', t: () => `${cbAt(1)} · 800m run (and again at ${cbAt(7)})`, d: () => `Run when you're ready inside the block. Type your time as m:ss, for example 3:20: the first run in <b>Run 1</b>, the last run of the day in <b>Run 2</b>. The two times are added and scored as one event. ${cbBand('run')}` },
    { sel: '#cbForm .ev:nth-of-type(2)', t: () => `${cbAt(2)} · Hex bar deadlift`, d: () => `${cbL().dl}, one unbroken set. Each rep: stand to full lockout, then plates back to the floor. The set ends when you let go. Type your reps. ${cbBand('dl')}` },
    { sel: '#cbForm .ev:nth-of-type(3)', t: () => `${cbAt(3)} · Carry medley`, d: () => `For time, in a 25m lane: 100m farmer carry (2 × ${cbL().kb}), 100m sandbag bear hug (${cbL().bag}), then a 100m sprint. Type your total time as m:ss. ${cbBand('carry')}` },
    { sel: '#cbForm .ev:nth-of-type(4)', t: () => `${cbAt(4)} · Kettlebell push press`, d: () => `2 × ${cbL().kb}. One knee bend per rep, both arms locked out overhead, a moment of stillness. You can set the bells down and rest; the clock keeps going. Type the reps done before the block closes. ${cbBand('pp')}` },
    { sel: '#cbForm .ev:nth-of-type(5)', t: () => `${cbAt(5)} · Sandbag get-ups`, d: () => `${cbL().bag} on one shoulder. Standing, down flat on your back, back up to standing: one rep. Switch shoulders at the top. Type the reps done before the block closes. ${cbBand('gu')}` },
    { sel: '#cbForm .ev:nth-of-type(6)', t: () => `${cbAt(6)} · Pull-ups`, d: () => `One unbroken set from a dead hang, chin over the bar, no kipping. It's also your new pull-up max. Type your reps. Then the last 800m: its time goes in <b>Run 2</b>. ${cbBand('pu')}` },
    { sel: '#view .total', t: 'Your score', d: "Each event's points show on its card as you type, and the total adds up here out of 36. Tap <b>Save result</b> when you finish. Every Combine shows in <b>Progress → Combine History</b>, so you can see how far you have come." },
    { sel: '#cbTimeline', t: 'Read this before your first one', d: 'The timeline lists every block. While the clock runs, the current block lights up. Around it are the full scoring table, the rules and the event standards (what counts as a good rep).' },
  ],
  results: [
    { sel: '.dash-tile', t: 'Your numbers', d: 'Each tile is a number for the range above it. Tap one for its chart. <b>Edit</b> picks what shows at the top.' },
    { sel: '.stat-grid .stat', t: 'Your tests', d: "Your latest test results next to the program's targets. Tap one to see its history." },
    { sel: '.stat-grid .stat .s', t: 'Three tiers', d: '<b>Ready</b>, <b>Proven</b> and <b>Force Multiplier</b>. Lifts scale with your bodyweight and the broad jump with your height, so add both in your profile and weigh-ins.' },
    { sel: '#tAddBtn', t: 'Log a test', d: 'Did an assessment? Log it here. The Entry Week tests fill in most of these.' },
    { sel: '#cAddBtn', t: 'Runs and rucks', d: 'Log a run or ruck with distance and time. No GPS needed. It counts toward calories burned.' },
    { sel: '#logLift', t: 'Lift PRs', d: 'Sets you log in sessions count automatically. Log a lift here if you did it outside the app.' },
  ],
  more: [
    { sel: 'a.li[href="#more/workouts"]', t: 'Extra workouts', d: 'Hotel WODs for travel, plus extra WODs and Gut Checks for going beyond the plan.' },
    { sel: 'a.li[href="#more/info"]', t: 'How it all works', d: 'The program guide, the tests, nutrition and a glossary of terms.' },
    { sel: 'a.li[href="#settings"]', t: 'Settings & backup', d: 'Units, reminders and tips. Your data lives only on this phone, so save a backup now and then.' },
  ],
};
const TOUR_OF = { train: 'train', s: 'session', food: 'fuel', combine: 'combine', tests: 'results', progress: 'results', more: 'more' };
// Combine tour helpers: block start time, the bracket's loads, and a plain-words score range for one event.
const cbAt = i => mmss(CB.BLOCKS[i].at);
const cbL = () => cbLoads(S.settings.bracket);
function cbBand(k) {
  const t = CB.BANDS[S.settings.bracket][k];
  return CB.TYPES[k] === 'time'
    ? `<b>Scoring:</b> under ${mmss(t[0])} is 6 points, and each slower step drops a point, down to 1 point under ${mmss(t[5])}. Slower than that, or not finished before the block closes, is 0.`
    : `<b>Scoring:</b> ${t[0]} or more reps is 6 points, down to 1 point at ${t[5]}. Fewer is 0.`;
}

let tour = null;   // { key, steps, i, at, back }
const tourShown = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const tourFind = sel => [...document.querySelectorAll(sel)].find(tourShown);

// Called after every render. Waits for the screen to settle, the launch animation to finish and any sheet to close.
function maybeTour() {
  if (tour && location.hash !== tour.at) endTour(false);   // left the screen mid-tour
  // only on the screen each tour was written for (More's tips belong to the More list, not its sub-pages)
  if (['more', 'progress', 'tests', 'train'].includes(route.name) && route.args[0]) return;
  const key = own(TOUR_OF, route.name) && TOUR_OF[route.name];
  if (!key || tour || !S.settings.tips || !S.settings.welcomed || S.settings.tipsSeen[key]) return;
  try { if (localStorage.getItem('fmf-notip')) return; } catch (e) { }   // automated tests only
  const at = location.hash;
  let tries = 0;
  const wait = () => {
    if (tour || location.hash !== at || !S.settings.tips || S.settings.tipsSeen[key]) return;
    if ($('#splash') || $('#sheet').open || document.activeElement && document.activeElement.matches('input, textarea, select')) {
      if (++tries < 100) setTimeout(wait, 600);
      return;
    }
    startTour(key);
  };
  setTimeout(wait, 450);
}

// key names a tips tour (TOURS). What's new tours (js/whatsnew.js) pass their own steps and what to do when they end.
// Returns false when nothing in the list is on screen.
function startTour(key, list, onDone) {
  const steps = (list || TOURS[key] || []).filter(s => s && typeof s.sel === 'string' && tourFind(s.sel));
  if (!steps.length) return false;   // nothing to point at right now: try again next time, don't count it as seen
  const box = document.createElement('div');
  box.id = 'coach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'coachT');
  box.innerHTML = `<div class="coach-ring" aria-hidden="true"></div>
    <div class="coach-pop"><div class="coach-n" id="coachN"></div><h2 id="coachT"></h2><p id="coachD"></p>
      <div class="coach-btns"><button class="linkbtn coach-off" id="coachOff">Turn off tips</button><span class="spacer"></span>
        <button class="btn small" id="coachSkip">Skip</button><button class="btn primary" id="coachNext">Next</button></div></div>`;
  document.body.appendChild(box);
  tour = { key, steps, i: 0, at: location.hash, back: document.activeElement, onDone: typeof onDone === 'function' ? onDone : null };
  $('#coachNext').addEventListener('click', () => tour.i + 1 < tour.steps.length ? tourStep(tour.i + 1) : endTour(true));
  $('#coachSkip').addEventListener('click', () => endTour(true));
  $('#coachOff').addEventListener('click', () => { S.settings.tips = false; endTour(true); toast('Tips off. Turn them back on in Settings.'); });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); endTour(true); }
    if (e.key === 'Tab') {   // keep keyboard focus inside the tip
      const f = [...box.querySelectorAll('button')]; const i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });
  tourStep(0);
  return true;
}

function tourStep(i) {
  tour.i = i;
  const s = tour.steps[i], el = tourFind(s.sel);
  if (!el) return i + 1 < tour.steps.length ? tourStep(i + 1) : endTour(true);
  $('#coachN').textContent = `Tip ${i + 1} of ${tour.steps.length}`;
  $('#coachT').textContent = typeof s.t === 'function' ? s.t() : s.t;
  $('#coachD').innerHTML = typeof s.d === 'function' ? s.d() : s.d;   // fixed text from TOURS above, never user data (numbers come from CB and the M/F bracket)
  $('#coachNext').textContent = i + 1 < tour.steps.length ? 'Next' : 'Got it';
  $('#coachSkip').hidden = i + 1 >= tour.steps.length;
  // a tall target scrolls to its top, so the tip still fits underneath
  const tall = el.offsetHeight > innerHeight / cssScale() * 0.45;
  if (getComputedStyle(el).position !== 'fixed') el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'instant' });
  if (tall) scrollBy(0, -80);
  // a long tip that would cover its target: scroll the target up to the top so the tip fits underneath
  if (tourPlace() && !tall && getComputedStyle(el).position !== 'fixed') {
    el.scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy(0, -80); tourPlace();
  }
  $('#coachNext').focus({ preventScroll: true });
}

// Ring around the target, tip card above or below it, kept on screen. Returns true if the card covers the target.
function tourPlace() {
  if (!tour) return;
  const el = tourFind(tour.steps[tour.i].sel), ring = $('.coach-ring'), pop = $('.coach-pop');
  if (!el || !ring || !pop) return;
  const k = cssScale(), b = el.getBoundingClientRect();
  const r = { left: b.left / k, top: b.top / k, width: b.width / k, height: b.height / k, bottom: b.bottom / k }, vw = innerWidth / k, vh = innerHeight / k, pad = 6, gap = 12;
  const top = Math.max(4, r.top - pad), bottom = Math.min(vh - 4, r.bottom + pad, top + vh * 0.45);   // tall targets: ring the top part
  Object.assign(ring.style, { left: `${Math.max(4, r.left - pad)}px`, top: `${top}px`, width: `${Math.min(vw - 8, r.width + pad * 2)}px`, height: `${Math.max(0, bottom - top)}px` });
  const w = Math.min(360, vw - 24), h = pop.offsetHeight;
  let y = bottom + gap;
  if (y + h > vh - 8) y = top - gap - h;              // no room below: go above
  if (y < 8) y = Math.max(8, vh - h - 8);              // no room either side: bottom of the screen
  const x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), vw - w - 12);
  Object.assign(pop.style, { left: `${x}px`, top: `${y}px`, width: `${w}px` });
  return y < bottom && y + h > top;
}
addEventListener('resize', tourPlace);
addEventListener('scroll', tourPlace, { passive: true });

// done: this screen's tips count as seen. Leaving the screen mid-tour doesn't, so they show next time.
// A What's new tour (onDone) counts as seen however it ends.
function endTour(done) {
  if (!tour) return;
  if (tour.onDone) tour.onDone();   // What's new tours run once, however they end
  else if (done) { S.settings.tipsSeen[tour.key] = true; save(); }
  const back = tour.back; tour = null;
  const box = $('#coach'); if (box) box.remove();
  if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
}
addEventListener('hashchange', () => { if (tour && location.hash !== tour.at) endTour(false); });
