import { badKey, isObj } from '../lib/objects.js';
import { LAST_TIME_MS, SECOND_MS } from '../lib/time.js';
import { buildSegs, cleanCfg } from '../program/timer-config.js';
import { isNumberIn, wholeOr } from './checks.js';

const LONGEST_REST_SECONDS = 1e7;
const LONGEST_SLOT_NAME = 200;
const MOST_SETS = 100;

/** The rest timer: a real end time, a sane length and a text label, or no timer at all. */
export function cleanRestTimer(saved) {
  if (!saved) return saved;
  if (!isNumberIn(saved.end, 1, LAST_TIME_MS) || !isNumberIn(saved.total, 0, LONGEST_REST_SECONDS))
    return null;
  const label = typeof saved.label === 'string' ? saved.label : 'Rest';
  return { end: saved.end, total: saved.total, label };
}

/** The Combine clock: when it was started (or null), and the time counted before that. */
export function cleanCombineClock(saved) {
  const clock = saved || {};
  return {
    start: isNumberIn(clock.start, 0, LAST_TIME_MS) ? clock.start : null,
    acc: isNumberIn(clock.acc, 0, LAST_TIME_MS) ? clock.acc : 0,
  };
}

/** True for a name that a timer may be saved under. */
const isSlotName = value =>
  typeof value === 'string' && !!value && value.length <= LONGEST_SLOT_NAME && !badKey(value);

/** The set a workout timer fills in when it ends. It must point at a real place in a session, never at __proto__. */
function cleanHeldSet(saved) {
  if (!saved || typeof saved !== 'object' || !isSlotName(saved.sid) || !isSlotName(saved.key))
    return null;
  if (wholeOr(saved.k, 0, MOST_SETS - 1, null) === null) return null;
  const held = {
    sid: saved.sid,
    key: saved.key,
    k: saved.k,
    name: typeof saved.name === 'string' ? saved.name : '',
  };
  if (saved.chk === true) held.chk = true;
  return held;
}

/** The workout timer is rebuilt from its setup, never trusted as saved: bad numbers can't hang or crash it. */
export function cleanBt(saved) {
  if (!isObj(saved)) return null;
  const cfg = cleanCfg(saved.cfg);
  const segs = cfg ? buildSegs(cfg) : [];
  if (!segs.length) return null;
  const at = wholeOr(saved.i, 0, segs.length, 0);
  /** A moment in milliseconds, or the other value when it isn't one. */
  const momentOr = (value, fallback) => (isNumberIn(value, 0, LAST_TIME_MS) ? value : fallback);
  /** A lap in seconds, or null. */
  const lapSeconds = lap => (isNumberIn(lap, 0, LAST_TIME_MS / SECOND_MS) ? lap : null);
  return {
    label: typeof saved.label === 'string' ? saved.label : cfg.label || 'Timer',
    cfg,
    segs,
    i: at,
    segStart: momentOr(saved.segStart, null),
    segAcc: momentOr(saved.segAcc, 0),
    startedAt: momentOr(saved.startedAt, null),
    laps: Array.isArray(saved.laps) ? saved.laps.slice(0, segs.length).map(lapSeconds) : [],
    done: saved.done === true || at >= segs.length,
    hold: cleanHeldSet(saved.hold),
  };
}
