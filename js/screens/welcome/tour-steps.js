import { mmss } from '../../lib/time.js';
import { CB, cbLoads } from '../../program/combine.js';
import { state } from '../../store/state.js';

/**
 * One tip of a tour.
 * @typedef {object} TourStep
 * @property {string} sel CSS selector of what it points at; without it on the screen, the tip is left out
 * @property {string|(() => string)} t its title
 * @property {string|(() => string)} d its text, as HTML: fixed text, never anything the user typed
 */

/** @type {Record<string, TourStep[]>} one tour for each main screen */
export const TOURS = {
  train: [
    {
      sel: '.pickup',
      t: 'Start here every day',
      d: 'Your next workout is always on this card. Tap <b>Start session</b>. Come back any time and it opens where you left off.',
    },
    {
      sel: '.wk-row',
      t: 'This week',
      d: 'Five sessions a week. Done days are green and the next one is outlined. Tap any day to open it.',
    },
    {
      sel: '#mapBtn',
      t: 'The whole program',
      d: 'On-Ramp is optional. Entry Week comes first, then the cycles. <b>Program map</b> shows every week and session.',
    },
    {
      sel: '#quickBtn',
      t: 'Log anything fast',
      d: 'The <b>＋</b> button logs a weigh-in, a run or ruck, or a test from any screen. It also starts a stopwatch and opens the Combine.',
    },
    {
      sel: '.tabbar',
      t: 'Everything else',
      d: '<b>Progress</b>: your numbers, body, tests, runs and PRs. <b>More</b>: Hotel WODs for travel, extra workouts, settings and backup.',
    },
  ],
  session: [
    {
      sel: '.blk.cur .set',
      t: 'Log your sets',
      d: 'Grey numbers are a starting suggestion. Tap ✓ when a set is done and the rest timer starts. A block folds once every set is checked.',
    },
    {
      sel: '.complete-bar',
      t: 'One button to follow',
      d: 'Tap <b>Start workout</b>, then <b>Next block</b> as you go. After the last block it says <b>Finish workout</b>. Everything saves as you go.',
    },
  ],
  // The Combine tour walks the whole test in order. Loads, times and scores come from CB, so they always match the scorer.
  combine: [
    {
      sel: '#view .sec-h',
      t: 'What the Phantoms Combine is',
      d: 'A 45-minute test: a 10-minute warm-up, then a new event every 5 minutes. Six events are scored, up to 6 points each, for <b>36</b> in all. The next tips walk you through it in order.',
    },
    {
      sel: '#view .sec-h',
      t: 'Why and when you take it',
      d: 'One score that shows whether all of your training is moving you forward, not just one lift. It <b>opens the program</b> (Entry Week, Monday), <b>closes every cycle</b> (the Transition Week Monday) and closes the program. The app puts it on the right day for you.',
    },
    {
      sel: '#view .seg',
      t: 'Your bracket',
      d: () =>
        `Male or Female sets the loads and the scores. It starts from the gender in your profile. Loads now: hex bar ${cbL().dl}, kettlebells 2 × ${cbL().kb}, sandbag ${cbL().bag}.`,
    },
    {
      sel: '#view .clock',
      t: 'Run it with the clock',
      d: 'Tap <b>Start</b>. The first 10:00 is your warm-up: practice reps and set out your gear. Then a new 5-minute block opens every 5 minutes, with a beep. <b>The clock never stops.</b> You choose when to start inside each block, but your work and rest must fit before it closes. It keeps counting if you leave this screen.',
    },
    {
      sel: '#cbForm .ev:nth-of-type(1)',
      t: () => `${cbAt(1)} · 800m run (and again at ${cbAt(7)})`,
      d: () =>
        `Run when you're ready inside the block. Type your time as m:ss, for example 3:20: the first run in <b>Run 1</b>, the last run of the day in <b>Run 2</b>. The two times are added and scored as one event. ${cbBand('run')}`,
    },
    {
      sel: '#cbForm .ev:nth-of-type(2)',
      t: () => `${cbAt(2)} · Hex bar deadlift`,
      d: () =>
        `${cbL().dl}, one unbroken set. Each rep: stand to full lockout, then plates back to the floor. The set ends when you let go. Type your reps. ${cbBand('dl')}`,
    },
    {
      sel: '#cbForm .ev:nth-of-type(3)',
      t: () => `${cbAt(3)} · Carry medley`,
      d: () =>
        `For time, in a 25m lane: 100m farmer carry (2 × ${cbL().kb}), 100m sandbag bear hug (${cbL().bag}), then a 100m sprint. Type your total time as m:ss. ${cbBand('carry')}`,
    },
    {
      sel: '#cbForm .ev:nth-of-type(4)',
      t: () => `${cbAt(4)} · Kettlebell push press`,
      d: () =>
        `2 × ${cbL().kb}. One knee bend per rep, both arms locked out overhead, a moment of stillness. You can set the bells down and rest; the clock keeps going. Type the reps done before the block closes. ${cbBand('pp')}`,
    },
    {
      sel: '#cbForm .ev:nth-of-type(5)',
      t: () => `${cbAt(5)} · Sandbag get-ups`,
      d: () =>
        `${cbL().bag} on one shoulder. Standing, down flat on your back, back up to standing: one rep. Switch shoulders at the top. Type the reps done before the block closes. ${cbBand('gu')}`,
    },
    {
      sel: '#cbForm .ev:nth-of-type(6)',
      t: () => `${cbAt(6)} · Pull-ups`,
      d: () =>
        `One unbroken set from a dead hang, chin over the bar, no kipping. It's also your new pull-up max. Type your reps. Then the last 800m: its time goes in <b>Run 2</b>. ${cbBand('pu')}`,
    },
    {
      sel: '#view .total',
      t: 'Your score',
      d: "Each event's points show on its card as you type, and the total adds up here out of 36. Tap <b>Save result</b> when you finish. Every Combine shows in <b>Progress → Combine History</b>, so you can see how far you have come.",
    },
    {
      sel: '#cbTimeline',
      t: 'Read this before your first one',
      d: 'The timeline lists every block. While the clock runs, the current block lights up. Around it are the full scoring table, the rules and the event standards (what counts as a good rep).',
    },
  ],
  results: [
    {
      sel: '.dash-tile',
      t: 'Your numbers',
      d: 'Each tile is a number for the range above it. Tap one for its chart. <b>Edit</b> picks what shows at the top.',
    },
    {
      sel: '.prog-menu',
      t: 'Body, tests, runs and PRs',
      d: 'Each opens its own screen, with a button at the top to log.',
    },
  ],
  more: [
    {
      sel: 'a.li[href="#more/workouts"]',
      t: 'Extra workouts',
      d: 'Hotel WODs for travel, plus extra WODs and Gut Checks for going beyond the plan.',
    },
    {
      sel: 'a.li[href="#more/info"]',
      t: 'How it all works',
      d: 'The program guide, the tests, nutrition and a glossary of terms.',
    },
    {
      sel: 'a.li[href="#settings"]',
      t: 'Settings & backup',
      d: 'Units, reminders and tips. Your data lives only on this phone, so save a backup now and then.',
    },
  ],
};

/** Which tour a screen has, by the screen's name in js/app/screens.js. */
export const TOUR_OF = {
  train: 'train',
  s: 'session',
  combine: 'combine',
  tests: 'results',
  progress: 'results',
  more: 'more',
};

/** When a block of the Combine opens, "10:00". */
const cbAt = block => mmss(CB.BLOCKS[block].at);

/** The loads of the user's bracket. */
const cbL = () => cbLoads(state.settings.bracket);

/** How an event is scored, in plain words. The bands run from 6 points down to 1. */
function cbBand(event) {
  const bands = CB.BANDS[state.settings.bracket][event];
  const best = bands[0];
  const lowest = bands[bands.length - 1];
  return CB.TYPES[event] === 'time'
    ? `<b>Scoring:</b> under ${mmss(best)} is 6 points, and each slower step drops a point, down to 1 point under ${mmss(lowest)}. Slower than that, or not finished before the block closes, is 0.`
    : `<b>Scoring:</b> ${best} or more reps is 6 points, down to 1 point at ${lowest}. Fewer is 0.`;
}
