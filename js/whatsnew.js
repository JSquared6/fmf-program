/* FMF Program · What's new after an update (v1.7.0).
   Shown once after the app updates, never mid-workout, and skipped on a fresh install (the walkthrough covers new users).
   A release that moves controls is marked major and offers a short tour of just those controls, once.
   The list reopens any time from More → Program Info → What's new. */
'use strict';

// Newest first. Up to 4 items per version: an icon (i, from WN_ICO), a short title (t) and one sentence (d).
// major: true when controls moved or were added, with a tour of up to 5 steps. Each step points at a real control
// (sel), like the tips tour. at is the screen the tour runs on. Steps whose control isn't on screen are skipped.
const WHATS_NEW = [
  {
    v: '1.31.0',
    major: false,
    items: [
      {
        i: 'plus',
        t: 'A calmer Log button',
        d: 'Log now matches the other tabs at the bottom. Its pop-up lists three things to log, with the stopwatch and the Combine below.',
      },
    ],
  },
  {
    v: '1.30.0',
    major: true,
    at: '#progress',
    items: [
      {
        i: 'meal',
        t: 'Food has its own app',
        d: 'Fuel is gone from here. Log meals in the FMF Calorie Counter: the button is under More.',
      },
      {
        i: 'meter',
        t: 'Body moved to Progress',
        d: 'Your weight, waist and height, with every weigh-in you logged. You can still weigh in from ＋.',
      },
      {
        i: 'save',
        t: 'Your old meals are kept',
        d: 'They no longer show here, but they stay on this phone and in your backups.',
      },
    ],
    tour: [
      {
        sel: '.prog-menu a[href="#body"]',
        t: 'Body',
        d: 'Your weight trend, waist and height are here now.',
      },
      { sel: '#quickBtn', t: 'Weigh in from anywhere', d: 'Tap <b>＋</b>, then <b>Weigh in</b>.' },
      {
        sel: '.tabbar [data-tab="more"]',
        t: 'Log food',
        d: 'The <b>FMF Calorie Counter</b> button is under <b>More</b>.',
      },
    ],
  },
  {
    v: '1.29.0',
    major: false,
    items: [
      {
        i: 'move',
        t: 'Manuals beside the book',
        d: 'Gym manuals moved to the bottom of More, next to the book downloads.',
      },
    ],
  },
  {
    v: '1.28.0',
    major: false,
    items: [
      {
        i: 'save',
        t: 'New book and gym manuals',
        d: 'Both now match the new Hypertrophy cycle. Download them again under More to replace the old copies.',
      },
    ],
  },
  {
    v: '1.27.0',
    major: false,
    items: [
      {
        i: 'bolt',
        t: 'The new Hypertrophy cycle',
        d: 'All seven weeks are rebuilt: more volume, heavier arm days, and back work with the deadlift on Friday.',
      },
      {
        i: 'meter',
        t: 'More weights worked out for you',
        d: 'Leg press, hack squat, RDLs and arm work now show a weight from your maxes or your bodyweight.',
      },
      {
        i: 'move',
        t: 'An optional easy run',
        d: 'Monday, Tuesday, Thursday and Friday end with one. Skip it and the workout still counts as finished.',
      },
      {
        i: 'save',
        t: 'Your log is safe',
        d: 'Workouts you already logged keep showing what you did.',
      },
    ],
  },
  {
    v: '1.26.0',
    major: false,
    items: [
      {
        i: 'plus',
        t: 'Send a friend the link',
        d: 'New people who open it now see what the program is first, with the test, sample weeks, the book and the manuals. Your app opens as before.',
      },
    ],
  },
  {
    v: '1.25.0',
    major: false,
    items: [
      {
        i: 'bolt',
        t: 'Rounder and lighter',
        d: 'Corners are rounded, and the bars and pop-ups let the screen behind show through. Nothing moved.',
      },
    ],
  },
  {
    v: '1.24.0',
    major: false,
    items: [
      {
        i: 'meter',
        t: 'How do you feel today?',
        d: 'An optional question before each workout. Worn out keeps your weights and cuts about a third of the work. Skip it and nothing changes.',
      },
      {
        i: 'bolt',
        t: 'Records stand out',
        d: 'Beat a lift or a test and a banner shows the new number and the old one. Finishing a workout shows your week.',
      },
    ],
  },
  {
    v: '1.23.1',
    major: false,
    items: [
      {
        i: 'bolt',
        t: 'A new icon',
        d: 'The icon and opening screen now match the app. On Android, look for Review app update in the ⋮ menu.',
      },
    ],
  },
  {
    v: '1.23.0',
    major: false,
    items: [
      {
        i: 'bolt',
        t: 'A calmer look',
        d: 'Black, white and grey, with one bright color for what to tap next and what is running. Amber means a new record.',
      },
      {
        i: 'move',
        t: 'Nothing moved',
        d: 'Every button is where it was, and your log is untouched.',
      },
    ],
  },
  {
    v: '1.21.0',
    major: false,
    items: [
      {
        i: 'meal',
        t: 'Get the FMF Calorie Counter',
        d: 'Our free food app now has its own button under More.',
      },
    ],
  },
  {
    v: '1.20.0',
    major: false,
    items: [
      {
        i: 'save',
        t: 'Type test results in the workout',
        d: 'Each test has its own box. The result goes to Progress, and the workout shows it when you come back.',
      },
      {
        i: 'bolt',
        t: 'The next set is marked',
        d: 'After each check mark, a frame and a line at the top show what comes next, also in supersets.',
      },
      {
        i: 'meter',
        t: 'Tap a number and type the new one',
        d: 'The old number is replaced. One that is too big goes back to what it was.',
      },
      {
        i: 'move',
        t: 'Combine day opens its clock',
        d: 'The big button takes you to the clock and score boxes, and saving your score finishes the workout.',
      },
    ],
  },
  {
    v: '1.19.0',
    major: false,
    items: [
      {
        i: 'bolt',
        t: 'A picture for every exercise',
        d: 'Tap an exercise name in a workout to see how the movement looks, then how to do it.',
      },
      {
        i: 'meter',
        t: 'Bigger numbers',
        d: 'Weights, reps and the rest timer read from the bench. Short messages now sit at the top, clear of the buttons.',
      },
      {
        i: 'save',
        t: 'Fewer blanks',
        d: 'Your last weight shows in grey on the next set. Where the app needs a number from you, it asks right there.',
      },
      {
        i: 'move',
        t: 'No finish by accident',
        d: 'Finishing with nothing checked off asks first, and the summary shows your real time.',
      },
    ],
  },
  {
    v: '1.18.0',
    major: false,
    items: [
      {
        i: 'box',
        t: 'Print a gym manual',
        d: 'More → Gym Manuals has a PDF for On-Ramp and each cycle. Download one, print it and carry it to the gym.',
      },
      {
        i: 'save',
        t: 'The book is updated',
        d: 'It now matches the workouts in the app. Open it once with a signal to save the new copy on this phone.',
      },
    ],
  },
  {
    v: '1.17.0',
    major: true,
    at: '#train',
    items: [
      {
        i: 'bolt',
        t: 'One button to follow',
        d: 'Start workout, then Next block, then Finish workout. Finishing early asks first, and coming back opens the block you were in.',
      },
      {
        i: 'meter',
        t: 'Weights without a test',
        d: 'No one-rep max yet? Type a weight you can lift for 5 reps and the app suggests each set. A tested max takes over.',
      },
      { i: 'meal', t: 'Plain words for effort', d: '"RPE 8" now reads "Hard: 2 reps left".' },
      {
        i: 'save',
        t: 'On-Ramp from the first tap',
        d: 'Pick On-Ramp and Train opens it. The four tests have boxes, and your results set the reps for the next weeks.',
      },
    ],
    tour: [
      {
        sel: '.pickup',
        t: 'Start here',
        d: 'Open your workout, then follow the big button at the bottom from block to block.',
      },
    ],
  },
  {
    v: '1.16.0',
    major: false,
    items: [
      {
        i: 'bolt',
        t: 'New Hypertrophy cycle',
        d: 'Every main lift has a partner. Leg press, hack squat and more back work are in, and shoulders switch between dumbbells and the barbell each week.',
      },
      {
        i: 'plus',
        t: 'Long Arm Superset',
        d: 'Thursdays in Weeks 2, 4 and 6 run 28, 20 and 40 minutes of arms, 30 s on and 30 s off, with its own timer.',
      },
      {
        i: 'meter',
        t: 'Deadlift first',
        d: 'Hypertrophy and Strength now use the deadlift. Log a Deadlift 1RM on Progress to see your weights. The hex bar stays in the other cycles.',
      },
      {
        i: 'save',
        t: 'Your log is safe',
        d: 'Workouts you already logged keep showing what you did.',
      },
    ],
  },
  {
    v: '1.15.0',
    major: false,
    items: [
      {
        i: 'meal',
        t: 'Fuel shows what is left',
        d: 'Calories and protein left for the day come first. A recent meal logs in one tap.',
      },
      {
        i: 'meter',
        t: 'Body',
        d: 'Your weight trend, waist, height and waist-to-height ratio on one screen. Tap a weigh-in to fix it.',
      },
      {
        i: 'bolt',
        t: 'A target that follows you',
        d: 'After 3 weeks of meals and weigh-ins, the app works out what you burn and suggests a calorie target. You decide.',
      },
    ],
  },
  {
    v: '1.14.1',
    major: false,
    items: [
      {
        i: 'save',
        t: 'Safer start-up',
        d: 'Closing the app while it is still opening, or a file that fails to load, can no longer clear your log.',
      },
    ],
  },
  {
    v: '1.14.0',
    major: true,
    at: '#train',
    items: [
      {
        i: 'bolt',
        t: 'A simpler Train screen',
        d: "Today's session and this week. Reminders show one at a time. Hotel WODs and extra work are in More, and the next test is on Program map.",
      },
      {
        i: 'move',
        t: 'Back goes where you expect',
        d: "The ← button and your phone's back both go to the screen you were just on. With a sheet open, back closes the sheet.",
      },
      {
        i: 'meter',
        t: 'A shorter Progress screen',
        d: 'Your focus numbers first. Tests, runs and rucks, and lift PRs each have their own screen.',
      },
    ],
    tour: [
      {
        sel: '.pickup',
        t: 'Start here',
        d: 'Your next workout. On Combine day, the clock and scorer open from inside the session.',
      },
      {
        sel: '#mapBtn',
        t: 'Program map',
        d: 'Every cycle and session, and when your next test is.',
      },
      {
        sel: '.tabbar [data-tab="more"]',
        t: 'Traveling?',
        d: 'Hotel WODs, extra workouts and Gut Checks are in <b>More</b>, under Additional Workouts.',
      },
    ],
  },
  {
    v: '1.13.0',
    major: false,
    items: [
      {
        i: 'move',
        t: '16 mobility flows',
        d: 'Five hip, five upper and three run flows take turns, so the warm-up changes through the week. Tap its name to see the movements.',
      },
      {
        i: 'plus',
        t: 'Deep stretch weekends',
        d: 'The Weekend Mobility Routine is now one of three deep stretch flows plus any 5-minute flow you like.',
      },
      {
        i: 'bolt',
        t: 'No more weighted face pulls',
        d: 'The Chest-Supported Rear Delt Fly takes their place. The banded face pull stays as a warm-up.',
      },
    ],
  },
  {
    v: '1.9.2',
    major: false,
    items: [
      {
        i: 'meter',
        t: 'Less to log',
        d: 'Boxes show only for results worth tracking: lifts, pull-ups, push-ups, sit-ups, planks and runs. Everything else is one tap per set.',
      },
      {
        i: 'save',
        t: 'Nothing lost',
        d: 'Reps and times you logged before are still saved, and still show in the session where you logged them.',
      },
    ],
  },
  {
    v: '1.9.1',
    major: false,
    items: [
      {
        i: 'move',
        t: 'Clearer workout blocks',
        d: 'Folded blocks name their exercises, so two Chest & Lats blocks are easy to tell apart, and long rest notes no longer squeeze the title.',
      },
      {
        i: 'meter',
        t: 'PRs mean a new best',
        d: 'The first time you log a lift, its warm-up sets no longer count as PRs. A PR now beats an earlier workout.',
      },
    ],
  },
  {
    v: '1.9.0',
    major: true,
    at: '#progress',
    items: [
      {
        i: 'meter',
        t: 'Progress dashboard',
        d: 'Tiles for sessions, time, calories, bodyweight, waist, fuel and PRs. Tap any tile for its chart, by day, week or month.',
      },
      {
        i: 'save',
        t: 'Your focus',
        d: 'Tap Edit on Progress to star up to 4 numbers for the top and put the rest in your order.',
      },
      {
        i: 'bolt',
        t: 'Insights',
        d: 'Your numbers read against each other, like bodyweight against waist. Each one shows once there is enough logged.',
      },
      {
        i: 'plus',
        t: 'New Train and Session',
        d: "Today's session first and this week in one row. The full grid is on Program map. Sessions fold each block as you finish it.",
      },
    ],
    tour: [
      {
        sel: '.range',
        t: 'Pick a range',
        d: 'Week, 4 weeks, 12 weeks, this cycle, a year or all time. The app remembers your choice.',
      },
      {
        sel: '.dash-tile',
        t: 'Tap for the chart',
        d: 'Every tile opens its chart, with a Daily, Weekly or Monthly switch.',
      },
      {
        sel: '#dashEdit',
        t: 'Make it yours',
        d: 'Star up to 4 numbers to show large at the top, and move the rest into your order.',
      },
      {
        sel: '.insight-card',
        t: 'Insights',
        d: 'Your numbers compared with each other. Each card says what it needs before it shows.',
      },
      {
        sel: '.tabbar [data-tab="train"]',
        t: 'Train is simpler',
        d: "Today's session, this week and your next test. The cycles and every session are under <b>Program map</b>.",
      },
    ],
  },
  {
    v: '1.8.0',
    major: false,
    items: [
      {
        i: 'plus',
        t: 'Quick log',
        d: 'The ＋ button in the middle of the tab bar logs a meal, a weigh-in, a run or ruck, or a test from any screen.',
      },
      {
        i: 'meal',
        t: 'Meals on Fuel',
        d: 'Log breakfast, lunch, dinner and snacks, or one day total. Use the arrows to fix another day.',
      },
      {
        i: 'bolt',
        t: 'Calories burned (est.)',
        d: 'Finished workouts, runs and rucks show an estimate of calories burned, once you add a weigh-in.',
      },
      {
        i: 'meter',
        t: 'New standards',
        d: 'Three tiers for every test (Ready, Proven, Force Multiplier), a new plank test, and a broad jump scaled to your height.',
      },
    ],
  },
  {
    v: '1.7.0',
    major: false,
    items: [
      {
        i: 'save',
        t: 'Faster, safer saving',
        d: 'The app saves only what changed, one month at a time, so saving stays quick as your log grows.',
      },
      {
        i: 'box',
        t: 'Smaller backups',
        d: 'Settings can export a compressed backup, and merge a backup with what is already on this phone.',
      },
      {
        i: 'meter',
        t: 'See your storage',
        d: 'Settings shows how much space your training data uses and how much the phone allows.',
      },
      {
        i: 'bolt',
        t: 'Opens faster',
        d: 'The opening animation plays on the first launch only. After that the app opens straight to Train.',
      },
    ],
  },
];
const WN_ICO = {
  save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  meter:
    '<path d="M4 20V14M10 20V9M16 20V12M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  meal: '<path d="M7 3v8a3 3 0 0 0 3 3v7M10 3v6M4 3v6a3 3 0 0 0 3 3M17 21V3c-2 1-3 4-3 8h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  move: '<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
const wnIco = k =>
  `<span class="wn-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${own(WN_ICO, k) ? WN_ICO[k] : WN_ICO.plus}</svg></span>`;
const WN_MAX = 6,
  WN_TOUR_MAX = 5;

// Version numbers compare part by part ("1.10.0" is newer than "1.9.2").
const verParts = v =>
  String(v)
    .split('.')
    .map(n => parseInt(n, 10) || 0);
function verCmp(a, b) {
  const x = verParts(a),
    y = verParts(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
// Everything newer than `from`, up to this version: the items (newest first, capped at 6) and the major versions with a tour not yet seen.
function whatsNewSince(from) {
  const vs = WHATS_NEW.filter(w => verCmp(w.v, from) > 0 && verCmp(w.v, APP_VERSION) <= 0).sort(
    (a, b) => verCmp(b.v, a.v),
  );
  return {
    vs,
    items: vs.flatMap(w => w.items).slice(0, WN_MAX),
    major: vs.filter(
      w => w.major && Array.isArray(w.tour) && w.tour.length && !S.settings.toursSeen[w.v],
    ),
  };
}

// Called once per launch, after the opening animation. Returns true when the sheet is showing.
function maybeWhatsNew() {
  const st = S.settings;
  // a fresh install, or the walkthrough not done yet: nothing to explain, just remember this version
  if (!st.lastSeenVersion || !(st.welcomed || st.guideSeen)) {
    if (st.lastSeenVersion !== APP_VERSION) {
      st.lastSeenVersion = APP_VERSION;
      save();
    }
    return false;
  }
  if (verCmp(APP_VERSION, st.lastSeenVersion) <= 0) return false;
  if (workoutActive()) return false; // mid-workout: it waits for the next quiet launch
  const n = whatsNewSince(st.lastSeenVersion);
  st.lastSeenVersion = APP_VERSION;
  save();
  if (!n.items.length) return false;
  whatsNewSheet(n);
  return true;
}
function whatsNewSheet(n) {
  const tour = n.major.length > 0;
  sheet(`<div class="wn"><p class="eyebrow m0">Updated to version ${esc(APP_VERSION)}</p><h2 class="wn-h">What's new</h2>
    <p class="muted m0">Your logs, tests and settings are all still here.</p>
    <ul class="wn-list">${wnItems(n.items)}</ul>
    <div class="wn-btns">${tour ? '<button class="btn primary wide" id="wnTour">Show me around (30 seconds)</button><button class="btn wide" data-close>Got it</button>' : '<button class="btn primary wide" data-close>Got it</button>'}</div></div>`);
  const b = $('#wnTour');
  if (b)
    b.addEventListener('click', () => {
      closeSheet();
      runWhatsNewTour(n.major);
    });
}
const wnItems = items =>
  items
    .map(it => `<li>${wnIco(it.i)}<div><b>${esc(it.t)}</b><span>${esc(it.d)}</span></div></li>`)
    .join('');

// The tours of one or more major versions, as one tour of at most 5 steps on the first version's screen. Runs once:
// however it ends (finished, skipped, or left), those versions count as seen.
function runWhatsNewTour(majors) {
  if (!majors.length) return;
  const steps = majors.flatMap(w => w.tour).slice(0, WN_TOUR_MAX),
    at = majors[0].at || '#train';
  const done = () => {
    for (const w of majors) S.settings.toursSeen[w.v] = true;
    save();
  };
  const begin = () => {
    if (!startTour('whatsnew', steps, done)) done();
  };
  if (location.hash !== at) {
    go(at);
    setTimeout(begin, 500);
  } else begin();
}

/* ---------- More → Program Info → What's new: every version, newest first ---------- */
function viewWhatsNew() {
  const list = WHATS_NEW.filter(w => verCmp(w.v, APP_VERSION) <= 0).sort((a, b) =>
    verCmp(b.v, a.v),
  );
  return `<button class="back" data-back="#more/info">← Program Info</button><div class="cyc-head"><h2>What's New</h2><p>Every update, newest first.</p></div>
    ${list
      .map(
        w => `<div class="card stack mt10"><b>Version ${esc(w.v)}</b><ul class="wn-list">${wnItems(w.items)}</ul>
      ${w.major && Array.isArray(w.tour) && w.tour.length ? `<button class="linkbtn" data-replay="${esc(w.v)}">Replay tour</button>` : ''}</div>`,
      )
      .join('')}`;
}
function wireWhatsNew() {
  $('#view').addEventListener('click', e => {
    const r = e.target.closest('[data-replay]');
    if (!r) return;
    const w = WHATS_NEW.find(x => x.v === r.dataset.replay);
    if (w) runWhatsNewTour([w]);
  });
}
