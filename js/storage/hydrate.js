import { SCHEMA_VERSION } from '../config.js';
import { toast } from '../lib/feedback.js';
import { isObj } from '../lib/objects.js';
import { BLANK } from '../store/defaults.js';
import { cleanRecordLists, cleanSessionMaps, cleanTombs } from './clean-records.js';
import { cleanGoals, cleanProfile, cleanSettings } from './clean-settings.js';
import { cleanBt, cleanCombineClock, cleanRestTimer } from './clean-timers.js';
import { migrate, schemaOf } from './migrations.js';

// Keys that could tamper with object prototypes, or stop an object from being turned into text or a number.
const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype', 'toString', 'valueOf'];
const LONGEST_NAME = 200;
const LONGEST_TEXT = 5000;

/** A deep copy without the dangerous keys, and with long text cut, so one bad value can't stall the app. */
const safeCopy = saved =>
  JSON.parse(JSON.stringify(saved), (key, value) => {
    if (DANGEROUS_KEYS.includes(key)) return undefined;
    if (typeof value !== 'string') return value;
    return value.slice(0, key === 'name' || key === 'label' ? LONGEST_NAME : LONGEST_TEXT);
  });

/** One top-level part of the saved data, or its default when it has the wrong type. */
function partOr(value, fallback) {
  if (Array.isArray(fallback))
    return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : fallback;
  if (isObj(fallback)) return isObj(value) ? Object.assign(fallback, value) : fallback;
  if (fallback === null) return value && typeof value === 'object' ? value : null;
  return value;
}

/**
 * Turns whatever was saved, or read from a backup file, into a state the app can trust: old layouts are brought up to date,
 * and anything of the wrong type or outside its limits falls back to the default, so a damaged file can't crash the app.
 * Running it twice gives the same result as running it once.
 * @param {unknown} saved
 * @returns {import('../store/state.js').State}
 */
export function hydrate(saved) {
  const clean = BLANK();
  if (!isObj(saved)) return clean;
  if (schemaOf(saved.schemaVersion) > SCHEMA_VERSION)
    toast(
      'This backup came from a newer version of the app. Update the app, then import it again.',
    );
  const upToDate = migrate(safeCopy(saved));
  for (const part of Object.keys(clean))
    if (upToDate[part] !== undefined) clean[part] = partOr(upToDate[part], clean[part]);
  clean.schemaVersion = SCHEMA_VERSION;

  cleanSettings(clean.settings);
  cleanProfile(clean.profile);
  cleanGoals(clean.goals);
  clean.timer = cleanRestTimer(clean.timer);
  clean.bt = cleanBt(clean.bt);
  clean.clock = cleanCombineClock(clean.clock);
  if (!isObj(clean.cbDraft)) clean.cbDraft = null;
  cleanSessionMaps(clean);
  cleanRecordLists(clean);
  clean.tombs = cleanTombs(clean.tombs);
  return clean;
}
