import { isDay } from '../lib/dates.js';
import { trimN } from '../lib/numbers.js';
import { SESS } from '../program/sessions.js';
import { own } from '../lib/objects.js';
import { EST_LIFTS } from '../store/defaults.js';
import { flagOr, isNumberIn, keepEntries, oneOf, wholeOr } from './checks.js';
import { cleanDash, cleanFeel, cleanUi, numText } from './clean-parts.js';

const VERSION_PATTERN = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;
const TIP_NAME = /^[a-z]{1,20}$/;
const LONGEST_NAME = 40;
const FIVE_REP_WEIGHTS = { low: 5, high: 1000 }; // pounds

// To add a saved setting: give it a default in js/store/defaults.js, and a line here that says which values are allowed.
const YES_NO_SETTINGS = {
  welcomed: false,
  sample: false,
  autoRest: true,
  keepAwake: true,
  guideSeen: false,
  tips: true,
  assessDismissed: false,
  remindFuel: true,
  remindWeigh: true,
  sound: true,
  tipShown: false,
  splashSeen: false,
  fuelTotal: false,
};
const CHOICE_SETTINGS = {
  units: { allowed: ['lb', 'kg'], fallback: 'lb' },
  bracket: { allowed: ['M', 'F'], fallback: 'M' },
  theme: { allowed: ['system', 'dark', 'light'], fallback: 'system' },
  start: { allowed: ['', 'entry', 'onramp', 'pick', 'free'], fallback: '' },
  remindWeighDays: { allowed: [1, 3, 7, 14], fallback: 7 },
};
const WHOLE_NUMBER_SETTINGS = {
  remindFuelHour: { low: 5, high: 23, fallback: 19 },
  entriesAtBackup: { low: 0, high: Infinity, fallback: 0 },
};

/** Puts every setting back inside its allowed values. Changes `settings` itself. */
export function cleanSettings(settings) {
  for (const [name, fallback] of Object.entries(YES_NO_SETTINGS))
    settings[name] = flagOr(settings[name], fallback);
  for (const [name, { allowed, fallback }] of Object.entries(CHOICE_SETTINGS))
    settings[name] = oneOf(settings[name], allowed, fallback);
  for (const [name, { low, high, fallback }] of Object.entries(WHOLE_NUMBER_SETTINGS))
    settings[name] = wholeOr(settings[name], low, high, fallback);

  settings.maint = numText(settings.maint, 'cal', Math.round);
  if (!own(SESS, settings.from)) settings.from = '';
  if (!isDay(settings.lastBackup)) settings.lastBackup = '';
  if (!isDay(settings.installDismissed)) settings.installDismissed = '';
  if (typeof settings.protein !== 'string') settings.protein = 'book';
  const lastSeen = settings.lastSeenVersion;
  settings.lastSeenVersion =
    typeof lastSeen === 'string' && VERSION_PATTERN.test(lastSeen) ? lastSeen : '';

  /** True for a tip that was seen: true in older data, a date in newer. */
  const isTip = (name, value) => TIP_NAME.test(name) && (value === true || isDay(value));
  settings.tipsSeen = keepEntries(settings.tipsSeen, isTip);
  settings.nudged = keepEntries(settings.nudged, isTip);
  settings.toursSeen = keepEntries(
    settings.toursSeen,
    (version, seen) => VERSION_PATTERN.test(version) && seen === true,
  );
  settings.feel = cleanFeel(settings.feel);
  settings.dash = cleanDash(settings.dash);
  settings.ui = cleanUi(settings.ui);
  const { low, high } = FIVE_REP_WEIGHTS;
  settings.est = keepEntries(
    settings.est,
    (lift, pounds) => EST_LIFTS.includes(lift) && isNumberIn(pounds, low, high),
  );
}

/** Short names, a real birthday, gender M / F or blank, a height inside its limits. Changes `profile` itself. */
export function cleanProfile(profile) {
  for (const field of ['preferred', 'first', 'middle', 'last'])
    profile[field] =
      typeof profile[field] === 'string' ? profile[field].slice(0, LONGEST_NAME) : '';
  if (!isDay(profile.birthday)) profile.birthday = '';
  profile.gender = oneOf(profile.gender, ['M', 'F'], '');
  profile.height = numText(profile.height, 'height', trimN);
}

/** Strength Ladder goals: weights inside the limits, or blank. Changes `goals` itself. */
export function cleanGoals(goals) {
  for (const lift of ['squat', 'dead', 'hex', 'bench'])
    goals[lift] = numText(goals[lift], 'weight', trimN);
}
