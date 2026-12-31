import { esc } from '../lib/dom.js';
import { inline } from '../lib/inline-text.js';
import { roundTo5, trimN } from '../lib/numbers.js';
import { mmss } from '../lib/time.js';
import { state } from '../store/state.js';
import { atLeast, fmtLoad, roundLoad, weightUnit } from '../store/units.js';
import { plainMax, plainRpe } from './effort.js';
import {
  ONRAMP_TEST_KEYS,
  bodyweight,
  combinePace,
  lastCombine,
  latest,
  maxFor,
  onrampTest,
  paces,
  pullMax,
  ruckPace,
} from './results.js';

/* Turns the program's written rules ("80 / 85% of 1RM", "75% of your last 2-minute push-up score", "threshold pace") into the
   user's own numbers: annotate() for the text of a workout, loadsFor() for the weight boxes. Both work the pounds out with the
   same functions, liftLoads() to bodyweightLoad(), so the text and the box can't disagree. To add a rule, add it to RULES. */

/**
 * What the rules need to know about where a text stands.
 * @typedef {object} LoadContext
 * @property {string|null} lift the barbell lift the text is about, see liftOf()
 * @property {number} wi the week of the cycle, from 0
 * @property {string} [name] the exercise
 * @property {string} [sid] the session
 * @property {Set<string>} missing numbers the text needed and the app doesn't have
 * @property {Set<string>} [askedAny] the ones a button in the workout already asks for
 * @property {boolean} [sick] the user is sick today
 * @property {Set<string>} [asked] present when such buttons may be shown
 */

/** Percent of the goal the Strength Ladder's max is worked out from, week by week. The last one stays. */
const LADDER = [82, 86, 89, 93, 96, 100];
const LIGHTEST_LOAD = 5; // pounds: the smallest dumbbell

/** A percentage of something. */
const percentOf = (percent, whole) => (whole * parseFloat(percent)) / 100;

/** "80 / 85" as pounds, for a max in pounds. Not rounded: roundLoad() does that for the unit on screen. */
const percentsOf = (percents, max) => percents.split('/').map(percent => percentOf(percent, max));

/** The barbell lift an exercise's percentages are about: a key of TESTS, or null for its variations. */
export function liftOf(exerciseName) {
  const name = (exerciseName || '').toLowerCase();
  if (/front squat|goblet|split squat|half squat|pause/.test(name)) return null;
  if (/back squat|^squat|\bsquat \(strength ladder\)/.test(name)) return 'squat';
  if (/bench press/.test(name) && !/dumbbell|incline|close-grip/.test(name)) return 'bench';
  if (/hex bar|trap bar/.test(name)) return 'hex';
  if (/^(?:conventional )?deadlift/.test(name)) return 'dead';
  if (/^overhead press/.test(name)) return 'ohp';
  return null;
}

/** Percentages of a one-rep max in pounds; null without a max. */
function liftLoads(percents, lift) {
  const max = maxFor(lift);
  return max ? percentsOf(percents, max) : null;
}

/** This week's Strength Ladder max: a share of the goal, to 5 lb. Null without a goal. */
function ladderMax(ctx) {
  const goal = ctx.lift && +state.goals[ctx.lift];
  return goal ? roundTo5(percentOf(LADDER[Math.min(ctx.wi, LADDER.length - 1)], goal)) : null;
}

/** A percentage of bodyweight in pounds, by bracket when there are two; null without a weigh-in. */
function bodyweightLoad(percentMen, percentWomen = percentMen) {
  const pounds = bodyweight();
  const percent = state.settings.bracket === 'F' ? percentWomen : percentMen;
  return pounds ? percentOf(percent, pounds) : null;
}

const NEED_BUTTONS = {
  pull: 'Add your pull-up max',
  pushups: 'Add your push-up score',
  situps: 'Add your sit-up score',
  two: 'Add your 2-mile time',
  ruck: 'Add your ruck test time',
  combine: 'Add your Combine result',
  goal: 'Set your goal max',
  ort: 'Add your test result',
};

/**
 * Notes a number the app needs and doesn't have. In a workout, a button right there asks for it, so a percentage never stands
 * alone.
 * @param {LoadContext} ctx
 * @param {string} missing what's missing, for the hint above the workout
 * @param {string} [button] a key of NEED_BUTTONS; none for numbers asked for elsewhere
 * @param {string|number|null} [detail] which one: the lift of a goal, the place of an On-Ramp test
 * @returns {{ html: string }|null}
 */
function need(ctx, missing, button, detail) {
  ctx.missing.add(missing);
  if (!button || !ctx.asked || (button === 'goal' && !detail)) return null;
  ctx.askedAny.add(missing);
  const target = detail == null ? button : `${button}:${esc(detail)}`;
  return { html: `<button class="add-num" data-num="${target}">${NEED_BUTTONS[button]}</button>` };
}

/** Reps, rounded up. */
const repsText = reps => `${Math.ceil(reps)} reps`;

/** Reps, never fewer than one. */
const atLeastOneRep = reps => repsText(Math.max(1, reps));

/** Several weights with one unit after them. */
const loadsText = pounds =>
  `${pounds.map(load => trimN(roundLoad(load))).join(' / ')} ${weightUnit()}`;

const SECONDS_FASTER_800 = 5; // the Combine's 800s and 400s are run a little faster than its pace

const PACE_TEXTS = {
  /** From the last Combine, also for the 800s and the 400s. */
  'combine pace': ctx => {
    const pace = combinePace();
    if (!pace) return need(ctx, 'combine', 'combine');
    const for800 = mmss(pace - SECONDS_FASTER_800);
    const for400 = mmss(pace / 2 - SECONDS_FASTER_800);
    return `${mmss(pace)} per 800m · 800s ${for800} · 400s ${for400}`;
  },
  /** From the last ruck. */
  'ruck interval pace': ctx => {
    const pace = ruckPace();
    return pace ? `${mmss(pace)}/mi` : need(ctx, 'ruck', 'ruck');
  },
  '1-mile pace': runPace(({ mile }) => `${mmss(mile)}/mi`),
  '800m pace': runPace(
    ({ m800 }) => `${mmss(m800)}/mi · 800 in ${mmss(m800 / 2)} · 400 in ${mmss(m800 / 2 / 2)}`,
  ),
  'threshold pace': runPace(({ thrLo, thrHi }) => `${mmss(thrLo)}–${mmss(thrHi)}/mi`),
  'current pace': runPace(({ cur }) => `${mmss(cur)}/mi`),
};

/** A pace worked out from the 2-mile test. */
function runPace(text) {
  return ctx => {
    const all = paces();
    return all ? text(all) : need(ctx, 'two', 'two');
  };
}

const PERCENT = '\\d+(?:\\.\\d+)?';
const PERCENTS = `(?:${PERCENT}\\s*\\/\\s*)*${PERCENT}`; // "80" or "75 / 80 / 85"

/**
 * The program's rules: a wording, and the user's own number for it. `value` gets the context and the groups of the pattern,
 * and gives text, a button (see need), or null to leave the wording as it is. The first rule that fits a place wins.
 * @type {{ pattern: RegExp, value: (ctx: LoadContext, ...groups: string[]) => string|{ html: string }|null }[]}
 */
const RULES = [
  {
    pattern: new RegExp(
      `(${PERCENTS})%\\s+of\\s+(?:your\\s+)?(back squat |bench press |bench |deadlift |hex bar |overhead press )?1RM`,
      'gi',
    ),
    /** A percentage of the 1RM, of a named lift or of the exercise itself. */
    value(ctx, percents, named) {
      const lift = named ? liftOf(named.trim().replace(/^bench$/i, 'bench press')) : ctx.lift;
      if (!lift) return null;
      const loads = liftLoads(percents, lift);
      return loads ? loadsText(loads) : need(ctx, '1rm');
    },
  },
  {
    pattern: new RegExp(`(${PERCENTS})%\\s+of\\s+(?:your\\s+)?Ladder Max`, 'gi'),
    /** A percentage of this week's Ladder Max. */
    value(ctx, percents) {
      const max = ladderMax(ctx);
      if (!max) return need(ctx, 'goal', 'goal', ctx.lift);
      return `${loadsText(percentsOf(percents, max))} (Ladder Max ${fmtLoad(max)})`;
    },
  },
  {
    pattern: /\b(\d+)% of G\b/g,
    /** A percentage of the goal for this lift. */
    value(ctx, percent) {
      const goal = ctx.lift && +state.goals[ctx.lift];
      return goal ? fmtLoad(percentOf(percent, goal)) : need(ctx, 'goal', 'goal', ctx.lift);
    },
  },
  {
    pattern: /(\d+)% of your Combine pull-up max(?: \(round up\))?/gi,
    /** A percentage of the pull-up max. */
    value(ctx, percent) {
      const max = pullMax();
      return max == null ? need(ctx, 'pull', 'pull') : atLeastOneRep(percentOf(percent, max));
    },
  },
  {
    pattern: /(\d+)% of your last 2-minute (push-up|sit-up) score/gi,
    /** A percentage of the newest push-up or sit-up test. */
    value(ctx, percent, exercise) {
      const type = exercise === 'push-up' ? 'pushups' : 'situps';
      const test = latest(type);
      return test ? repsText(percentOf(percent, test.value)) : need(ctx, 'pt', type);
    },
  },
  {
    pattern: /(\d+)% of your Combine (push press|deadlift) reps(?: \(round up\))?/gi,
    /** A percentage of the reps in the last Combine. */
    value(ctx, percent, event) {
      const reps = lastCombine()?.fields[event === 'push press' ? 'pp' : 'dl'];
      if (reps === '' || reps == null) return need(ctx, 'combine', 'combine');
      return atLeastOneRep(percentOf(percent, +reps));
    },
  },
  {
    pattern: /(\d+)% of your test max/gi,
    /** A percentage of the exercise's own On-Ramp test. Other exercises have none. */
    value(ctx, percent) {
      const test = onrampTest(ctx.name, ctx.sid);
      if (test) return atLeastOneRep(percentOf(percent, test.v));
      const place = ONRAMP_TEST_KEYS.indexOf(ctx.name);
      return place < 0 ? null : need(ctx, 'ort', 'ort', place);
    },
  },
  {
    pattern: new RegExp(`(${PERCENT})% BW M \\/ (${PERCENT})% BW F`, 'g'),
    /** A part of the bodyweight, different for men and women. */
    value(ctx, men, women) {
      const load = bodyweightLoad(men, women);
      return load == null ? need(ctx, 'bw') : fmtLoad(load);
    },
  },
  {
    pattern: new RegExp(
      `(at least )?(${PERCENT})% (?:of )?(?:your )?(?:BW|bodyweight)\\b(?! M)`,
      'g',
    ),
    /** A part of the bodyweight, sometimes as the least to use. */
    value(ctx, minimum, percent) {
      const load = bodyweightLoad(percent);
      if (load == null) return need(ctx, 'bw');
      return fmtLoad(minimum ? atLeast(load) : load);
    },
  },
  {
    pattern: /\b(1-mile pace|800m pace|threshold pace|Combine pace|ruck interval pace)\b/gi,
    /** One of the paces. */
    value: (ctx, pace) => PACE_TEXTS[pace.toLowerCase()](ctx),
  },
  {
    pattern: /\bcurrent pace\b/gi,

    /** The pace of the newest 2-mile. */
    value: ctx => PACE_TEXTS['current pace'](ctx),
  },
];

/** Every place in a text that a rule fits, in order, without overlaps: { start, end, value }. */
function findRules(text, ctx) {
  const found = [];
  for (const { pattern, value } of RULES)
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (found.some(other => start < other.end && end > other.start)) continue;
      const [, ...groups] = match;
      found.push({ start, end, value: value(ctx, ...groups) });
    }
  return found.sort((one, two) => one.start - two.start);
}

/** The number, or the button that asks for it, shown right after a rule. */
function valueHTML(value) {
  if (!value) return '';
  return value.html ? ' ' + value.html : `<span class="calc">→ ${esc(value)}</span>`;
}

/**
 * A line of a workout as HTML: the rules as written, in plain words, each with the user's own number after it.
 * @param {string} text
 * @param {LoadContext} ctx notes in ctx.missing which numbers the app doesn't have
 */
export function annotate(text, ctx) {
  if (!text) return '';
  const plain = plainRpe(text);
  /** The part's words, ready for the page. */
  const say = words => inline(plainMax(words));
  let html = '';
  let done = 0;
  for (const { end, value } of findRules(plain, ctx)) {
    html += say(plain.slice(done, end)) + valueHTML(value);
    done = end;
  }
  return html + say(plain.slice(done));
}

/**
 * The weights an exercise's load rule asks for, set by set, for the grey numbers in the weight boxes.
 * @param {string} rule the exercise's load, such as "80 / 85% of 1RM"
 * @param {LoadContext} ctx
 * @returns {number[]|null} pounds, not rounded; null when the rule names no weight, or the app doesn't have the number
 */
export function loadsFor(rule, ctx) {
  const text = String(rule || '');
  /** Tries a pattern on the whole text, not on a part of it. */
  const whole = pattern => new RegExp(`^${pattern}$`).exec(text);

  const byBracket = whole(`(${PERCENT})% BW M \\/ (${PERCENT})% BW F(?: per dumbbell)?`);
  if (byBracket) {
    const load = bodyweightLoad(byBracket[1], byBracket[2]);
    return load == null ? null : [Math.max(LIGHTEST_LOAD, load)];
  }
  const minimum = whole('at least (\\d+)% of your bodyweight');
  if (minimum) {
    const load = bodyweightLoad(minimum[1]);
    return load == null ? null : [atLeast(load)];
  }
  const named = whole('(\\d+)% of your (back squat|bench press|deadlift) 1RM');
  if (named) return liftLoads(named[1], liftOf(named[2]));
  const percents = ctx.lift && whole(`(${PERCENTS})% of (1RM|Ladder Max)`);
  if (!percents) return null;
  if (percents[2] === '1RM') return liftLoads(percents[1], ctx.lift);
  const max = ladderMax(ctx);
  return max ? percentsOf(percents[1], max) : null;
}
