/** Releases up to 1.23.0, moved here to keep release-notes.js short. @type {import('./release-notes.js').Release[]} */
export const OLDER_RELEASES = [
  {
    version: '1.23.0',
    items: [
      {
        icon: 'bolt',
        title: 'A calmer look',
        text: 'Black, white and grey, with one bright color for what to tap next and what is running. Amber means a new record.',
      },
      {
        icon: 'move',
        title: 'Nothing moved',
        text: 'Every button is where it was, and your log is untouched.',
      },
    ],
  },
  {
    version: '1.21.0',
    items: [
      {
        icon: 'meal',
        title: 'Get the FMF Calorie Counter',
        text: 'Our free food app now has its own button under More.',
      },
    ],
  },
  {
    version: '1.20.0',
    items: [
      {
        icon: 'save',
        title: 'Type test results in the workout',
        text: 'Each test has its own box. The result goes to Progress, and the workout shows it when you come back.',
      },
      {
        icon: 'bolt',
        title: 'The next set is marked',
        text: 'After each check mark, a frame and a line at the top show what comes next, also in supersets.',
      },
      {
        icon: 'meter',
        title: 'Tap a number and type the new one',
        text: 'The old number is replaced. One that is too big goes back to what it was.',
      },
      {
        icon: 'move',
        title: 'Combine day opens its clock',
        text: 'The big button takes you to the clock and score boxes, and saving your score finishes the workout.',
      },
    ],
  },
  {
    version: '1.19.0',
    items: [
      {
        icon: 'bolt',
        title: 'A picture for every exercise',
        text: 'Tap an exercise name in a workout to see how the movement looks, then how to do it.',
      },
      {
        icon: 'meter',
        title: 'Bigger numbers',
        text: 'Weights, reps and the rest timer read from the bench. Short messages now sit at the top, clear of the buttons.',
      },
      {
        icon: 'save',
        title: 'Fewer blanks',
        text: 'Your last weight shows in grey on the next set. Where the app needs a number from you, it asks right there.',
      },
      {
        icon: 'move',
        title: 'No finish by accident',
        text: 'Finishing with nothing checked off asks first, and the summary shows your real time.',
      },
    ],
  },
  {
    version: '1.18.0',
    items: [
      {
        icon: 'box',
        title: 'Print a gym manual',
        text: 'More → Gym Manuals has a PDF for On-Ramp and each cycle. Download one, print it and carry it to the gym.',
      },
      {
        icon: 'save',
        title: 'The book is updated',
        text: 'It now matches the workouts in the app. Open it once with a signal to save the new copy on this phone.',
      },
    ],
  },
  {
    version: '1.17.0',
    screen: '#train',
    items: [
      {
        icon: 'bolt',
        title: 'One button to follow',
        text: 'Start workout, then Next block, then Finish workout. Finishing early asks first, and coming back opens the block you were in.',
      },
      {
        icon: 'meter',
        title: 'Weights without a test',
        text: 'No one-rep max yet? Type a weight you can lift for 5 reps and the app suggests each set. A tested max takes over.',
      },
      {
        icon: 'meal',
        title: 'Plain words for effort',
        text: '"RPE 8" now reads "Hard: 2 reps left".',
      },
      {
        icon: 'save',
        title: 'On-Ramp from the first tap',
        text: 'Pick On-Ramp and Train opens it. The four tests have boxes, and your results set the reps for the next weeks.',
      },
    ],
    tour: [
      {
        target: '.pickup',
        title: 'Start here',
        text: 'Open your workout, then follow the big button at the bottom from block to block.',
      },
    ],
  },
  {
    version: '1.16.0',
    items: [
      {
        icon: 'bolt',
        title: 'New Hypertrophy cycle',
        text: 'Every main lift has a partner. Leg press, hack squat and more back work are in, and shoulders switch between dumbbells and the barbell each week.',
      },
      {
        icon: 'plus',
        title: 'Long Arm Superset',
        text: 'Thursdays in Weeks 2, 4 and 6 run 28, 20 and 40 minutes of arms, 30 s on and 30 s off, with its own timer.',
      },
      {
        icon: 'meter',
        title: 'Deadlift first',
        text: 'Hypertrophy and Strength now use the deadlift. Log a Deadlift 1RM on Progress to see your weights. The hex bar stays in the other cycles.',
      },
      {
        icon: 'save',
        title: 'Your log is safe',
        text: 'Workouts you already logged keep showing what you did.',
      },
    ],
  },
  {
    version: '1.15.0',
    items: [
      {
        icon: 'meal',
        title: 'Fuel shows what is left',
        text: 'Calories and protein left for the day come first. A recent meal logs in one tap.',
      },
      {
        icon: 'meter',
        title: 'Body',
        text: 'Your weight trend, waist, height and waist-to-height ratio on one screen. Tap a weigh-in to fix it.',
      },
      {
        icon: 'bolt',
        title: 'A target that follows you',
        text: 'After 3 weeks of meals and weigh-ins, the app works out what you burn and suggests a calorie target. You decide.',
      },
    ],
  },
  {
    version: '1.14.1',
    items: [
      {
        icon: 'save',
        title: 'Safer start-up',
        text: 'Closing the app while it is still opening, or a file that fails to load, can no longer clear your log.',
      },
    ],
  },
  {
    version: '1.14.0',
    screen: '#train',
    items: [
      {
        icon: 'bolt',
        title: 'A simpler Train screen',
        text: "Today's session and this week. Reminders show one at a time. Hotel WODs and extra work are in More, and the next test is on Program map.",
      },
      {
        icon: 'move',
        title: 'Back goes where you expect',
        text: "The ← button and your phone's back both go to the screen you were just on. With a sheet open, back closes the sheet.",
      },
      {
        icon: 'meter',
        title: 'A shorter Progress screen',
        text: 'Your focus numbers first. Tests, runs and rucks, and lift PRs each have their own screen.',
      },
    ],
    tour: [
      {
        target: '.pickup',
        title: 'Start here',
        text: 'Your next workout. On Combine day, the clock and scorer open from inside the session.',
      },
      {
        target: '#mapBtn',
        title: 'Program map',
        text: 'Every cycle and session, and when your next test is.',
      },
      {
        target: '.tabbar [data-tab="more"]',
        title: 'Traveling?',
        text: 'Hotel WODs, extra workouts and Gut Checks are in <b>More</b>, under Additional Workouts.',
      },
    ],
  },
  {
    version: '1.13.0',
    items: [
      {
        icon: 'move',
        title: '16 mobility flows',
        text: 'Five hip, five upper and three run flows take turns, so the warm-up changes through the week. Tap its name to see the movements.',
      },
      {
        icon: 'plus',
        title: 'Deep stretch weekends',
        text: 'The Weekend Mobility Routine is now one of three deep stretch flows plus any 5-minute flow you like.',
      },
      {
        icon: 'bolt',
        title: 'No more weighted face pulls',
        text: 'The Chest-Supported Rear Delt Fly takes their place. The banded face pull stays as a warm-up.',
      },
    ],
  },
  {
    version: '1.9.2',
    items: [
      {
        icon: 'meter',
        title: 'Less to log',
        text: 'Boxes show only for results worth tracking: lifts, pull-ups, push-ups, sit-ups, planks and runs. Everything else is one tap per set.',
      },
      {
        icon: 'save',
        title: 'Nothing lost',
        text: 'Reps and times you logged before are still saved, and still show in the session where you logged them.',
      },
    ],
  },
  {
    version: '1.9.1',
    items: [
      {
        icon: 'move',
        title: 'Clearer workout blocks',
        text: 'Folded blocks name their exercises, so two Chest & Lats blocks are easy to tell apart, and long rest notes no longer squeeze the title.',
      },
      {
        icon: 'meter',
        title: 'PRs mean a new best',
        text: 'The first time you log a lift, its warm-up sets no longer count as PRs. A PR now beats an earlier workout.',
      },
    ],
  },
  {
    version: '1.9.0',
    screen: '#progress',
    items: [
      {
        icon: 'meter',
        title: 'Progress dashboard',
        text: 'Tiles for sessions, time, calories, bodyweight, waist, fuel and PRs. Tap any tile for its chart, by day, week or month.',
      },
      {
        icon: 'save',
        title: 'Your focus',
        text: 'Tap Edit on Progress to star up to 4 numbers for the top and put the rest in your order.',
      },
      {
        icon: 'bolt',
        title: 'Insights',
        text: 'Your numbers read against each other, like bodyweight against waist. Each one shows once there is enough logged.',
      },
      {
        icon: 'plus',
        title: 'New Train and Session',
        text: "Today's session first and this week in one row. The full grid is on Program map. Sessions fold each block as you finish it.",
      },
    ],
    tour: [
      {
        target: '.range',
        title: 'Pick a range',
        text: 'Week, 4 weeks, 12 weeks, this cycle, a year or all time. The app remembers your choice.',
      },
      {
        target: '.dash-tile',
        title: 'Tap for the chart',
        text: 'Every tile opens its chart, with a Daily, Weekly or Monthly switch.',
      },
      {
        target: '#dashEdit',
        title: 'Make it yours',
        text: 'Star up to 4 numbers to show large at the top, and move the rest into your order.',
      },
      {
        target: '.insight-card',
        title: 'Insights',
        text: 'Your numbers compared with each other. Each card says what it needs before it shows.',
      },
      {
        target: '.tabbar [data-tab="train"]',
        title: 'Train is simpler',
        text: "Today's session, this week and your next test. The cycles and every session are under <b>Program map</b>.",
      },
    ],
  },
  {
    version: '1.8.0',
    items: [
      {
        icon: 'plus',
        title: 'Quick log',
        text: 'The ＋ button in the middle of the tab bar logs a meal, a weigh-in, a run or ruck, or a test from any screen.',
      },
      {
        icon: 'meal',
        title: 'Meals on Fuel',
        text: 'Log breakfast, lunch, dinner and snacks, or one day total. Use the arrows to fix another day.',
      },
      {
        icon: 'bolt',
        title: 'Calories burned (est.)',
        text: 'Finished workouts, runs and rucks show an estimate of calories burned, once you add a weigh-in.',
      },
      {
        icon: 'meter',
        title: 'New standards',
        text: 'Three tiers for every test (Ready, Proven, Force Multiplier), a new plank test, and a broad jump scaled to your height.',
      },
    ],
  },
  {
    version: '1.7.0',
    items: [
      {
        icon: 'save',
        title: 'Faster, safer saving',
        text: 'The app saves only what changed, one month at a time, so saving stays quick as your log grows.',
      },
      {
        icon: 'box',
        title: 'Smaller backups',
        text: 'Settings can export a compressed backup, and merge a backup with what is already on this phone.',
      },
      {
        icon: 'meter',
        title: 'See your storage',
        text: 'Settings shows how much space your training data uses and how much the phone allows.',
      },
      {
        icon: 'bolt',
        title: 'Opens faster',
        text: 'The opening animation plays on the first launch only. After that the app opens straight to Train.',
      },
    ],
  },
];
