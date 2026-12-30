// Newest first. Up to 4 items per version: an icon (i, from WN_ICO), a short title (t) and one sentence (d).
// major: true when controls moved or were added, with a tour of up to 5 steps. Each step points at a real control
// (sel), like the tips tour. at is the screen the tour runs on. Steps whose control isn't on screen are skipped.
export const WHATS_NEW = [
  {
    v: '1.32.0',
    major: false,
    items: [
      {
        i: 'save',
        t: 'Typed sets are not lost',
        d: 'Forget a check mark and the app asks if it should count those sets before you move on or finish.',
      },
      {
        i: 'bolt',
        t: 'No waiting on the rest timer',
        d: 'The big button stays on screen while you rest, and the last set of a workout starts no rest.',
      },
      {
        i: 'move',
        t: 'The Combine clock stays in view',
        d: 'The time and the event stay at the top while you type your scores.',
      },
    ],
  },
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
