import { mmss } from '../../lib/time.js';
import { CB, cbLoads } from '../../program/combine.js';
import { state } from '../../store/state.js';

/**
 * One tip of a tour.
 * @typedef {object} TourStep
 * @property {string} target CSS selector of what it points at; without it on the screen, the tip is left out
 * @property {string|(() => string)} title
 * @property {string|(() => string)} text HTML: fixed text, never anything the user typed
 */

/** @type {Record<string, TourStep[]>} one tour for each main screen */
export const TOURS = {
  train: [
    {
      target: '.pickup',
      title: 'Start here every day',
      text: 'Your next workout is always on this card. Tap <b>Start session</b>. Come back any time and it opens where you left off.',
    },
    {
      target: '.wk-row',
      title: 'This week',
      text: 'Five sessions a week. Done days are green and the next one is outlined. Tap any day to open it.',
    },
    {
      target: '#mapBtn',
      title: 'The whole program',
      text: 'On-Ramp is optional. Entry Week comes first, then the cycles. <b>Program map</b> shows every week and session.',
    },
    {
      target: '#quickBtn',
      title: 'Log anything fast',
      text: 'The <b>＋</b> button logs a weigh-in, a run or ruck, or a test from any screen. It also starts a stopwatch and opens the Combine.',
    },
    {
      target: '.tabbar',
      title: 'Everything else',
      text: '<b>Progress</b>: your numbers, body, tests, runs and PRs. <b>More</b>: Hotel WODs for travel, extra workouts, settings and backup.',
    },
  ],
  session: [
    {
      target: '.blk.cur .set',
      title: 'Log your sets',
      text: 'Grey numbers are a starting suggestion. Tap ✓ when a set is done and the rest timer starts. A block folds once every set is checked.',
    },
    {
      target: '.complete-bar',
      title: 'One button to follow',
      text: 'Tap <b>Start workout</b>, then <b>Next block</b> as you go. After the last block it says <b>Finish workout</b>. Everything saves as you go.',
    },
  ],
  // The Combine tour walks the whole test in order. Loads, times and scores come from CB, so they always match the scorer.
  combine: [
    {
      target: '#view .sec-h',
      title: 'What the Phantoms Combine is',
      text: 'A 45-minute test: a 10-minute warm-up, then a new event every 5 minutes. Six events are scored, up to 6 points each, for <b>36</b> in all. The next tips walk you through it in order.',
    },
    {
      target: '#view .sec-h',
      title: 'Why and when you take it',
      text: 'One score that shows whether all of your training is moving you forward, not just one lift. It <b>opens the program</b> (Entry Week, Monday), <b>closes every cycle</b> (the Transition Week Monday) and closes the program. The app puts it on the right day for you.',
    },
    {
      target: '#view .seg',
      title: 'Your bracket',
      /** What the bracket changes, with this user's loads. */
      text: () =>
        `Male or Female sets the loads and the scores. It starts from the gender in your profile. Loads now: hex bar ${cbL().dl}, kettlebells 2 × ${cbL().kb}, sandbag ${cbL().bag}.`,
    },
    {
      target: '#view .clock',
      title: 'Run it with the clock',
      text: 'Tap <b>Start</b>. The first 10:00 is your warm-up: practice reps and set out your gear. Then a new 5-minute block opens every 5 minutes, with a beep. <b>The clock never stops.</b> You choose when to start inside each block, but your work and rest must fit before it closes. It keeps counting if you leave this screen.',
    },
    {
      target: '#cbForm .ev:nth-of-type(1)',
      /** The first run, and when the last one is. */
      title: () => `${cbAt({ block: 1 })} · 800m run (and again at ${cbAt({ block: 7 })})`,
      /** How to log both runs. */
      text: () =>
        `Run when you're ready inside the block. Type your time as m:ss, for example 3:20: the first run in <b>Run 1</b>, the last run of the day in <b>Run 2</b>. The two times are added and scored as one event. ${cbBand('run')}`,
    },
    {
      target: '#cbForm .ev:nth-of-type(2)',
      /** When the deadlift opens. */
      title: () => `${cbAt({ block: 2 })} · Hex bar deadlift`,
      /** How the deadlift counts. */
      text: () =>
        `${cbL().dl}, one unbroken set. Each rep: stand to full lockout, then plates back to the floor. The set ends when you let go. Type your reps. ${cbBand('dl')}`,
    },
    {
      target: '#cbForm .ev:nth-of-type(3)',
      /** When the carries open. */
      title: () => `${cbAt({ block: 3 })} · Carry medley`,
      /** How the carries go. */
      text: () =>
        `For time, in a 25m lane: 100m farmer carry (2 × ${cbL().kb}), 100m sandbag bear hug (${cbL().bag}), then a 100m sprint. Type your total time as m:ss. ${cbBand('carry')}`,
    },
    {
      target: '#cbForm .ev:nth-of-type(4)',
      /** When the push press opens. */
      title: () => `${cbAt({ block: 4 })} · Kettlebell push press`,
      /** How the push press counts. */
      text: () =>
        `2 × ${cbL().kb}. One knee bend per rep, both arms locked out overhead, a moment of stillness. You can set the bells down and rest; the clock keeps going. Type the reps done before the block closes. ${cbBand('pp')}`,
    },
    {
      target: '#cbForm .ev:nth-of-type(5)',
      /** When the get-ups open. */
      title: () => `${cbAt({ block: 5 })} · Sandbag get-ups`,
      /** How the get-ups count. */
      text: () =>
        `${cbL().bag} on one shoulder. Standing, down flat on your back, back up to standing: one rep. Switch shoulders at the top. Type the reps done before the block closes. ${cbBand('gu')}`,
    },
    {
      target: '#cbForm .ev:nth-of-type(6)',
      /** When the pull-ups open. */
      title: () => `${cbAt({ block: 6 })} · Pull-ups`,
      /** How the pull-ups count, and what comes after. */
      text: () =>
        `One unbroken set from a dead hang, chin over the bar, no kipping. It's also your new pull-up max. Type your reps. Then the last 800m: its time goes in <b>Run 2</b>. ${cbBand('pu')}`,
    },
    {
      target: '#view .total',
      title: 'Your score',
      text: "Each event's points show on its card as you type, and the total adds up here out of 36. Tap <b>Save result</b> when you finish. Every Combine shows in <b>Progress → Combine History</b>, so you can see how far you have come.",
    },
    {
      target: '#cbTimeline',
      title: 'Read this before your first one',
      text: 'The timeline lists every block. While the clock runs, the current block lights up. Around it are the full scoring table, the rules and the event standards (what counts as a good rep).',
    },
  ],
  results: [
    {
      target: '.dash-tile',
      title: 'Your numbers',
      text: 'Each tile is a number for the range above it. Tap one for its chart. <b>Edit</b> picks what shows at the top.',
    },
    {
      target: '.prog-menu',
      title: 'Body, tests, runs and PRs',
      text: 'Each opens its own screen, with a button at the top to log.',
    },
  ],
  more: [
    {
      target: 'a.li[href="#more/workouts"]',
      title: 'Extra workouts',
      text: 'Hotel WODs for travel, plus extra WODs and Gut Checks for going beyond the plan.',
    },
    {
      target: 'a.li[href="#more/info"]',
      title: 'How it all works',
      text: 'The program guide, the tests, nutrition and a glossary of terms.',
    },
    {
      target: 'a.li[href="#settings"]',
      title: 'Settings & backup',
      text: 'Units, reminders and tips. Your data lives only on this phone, so save a backup now and then.',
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
const cbAt = ({ block }) => mmss(CB.BLOCKS[block].at);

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
