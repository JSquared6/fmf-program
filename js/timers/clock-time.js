import { SECOND_MS } from '../lib/time.js';
import { state } from '../store/state.js';

/**
 * The workout timer under way, saved in state.bt so it survives a reload. Every time is worked out from saved timestamps.
 * @typedef {object} RunningTimer
 * @property {string} label
 * @property {import('../program/timer-config.js').TimerConfig} cfg
 * @property {import('../program/timer-config.js').Segment[]} segs the stretches it runs through
 * @property {number} i the stretch it's in
 * @property {number|null} segStart when this stretch started or was resumed (ms); null when paused
 * @property {number} segAcc how long it ran before the last pause (ms)
 * @property {number|null} startedAt when Start was tapped; null before that
 * @property {number[]} laps how long each finished stretch took, in seconds
 * @property {boolean} done
 * @property {{ sid: string, key: string, k: number, name: string, chk?: boolean }|null} hold the set it was started from,
 *   which it fills in at the end. chk: only check it, there's no time to log
 */

/** Seconds spent in the current stretch. Never negative, even if the phone's clock is set back. */
export function segmentSeconds() {
  const { bt: timer } = state;
  if (!timer) return 0;
  const sinceStart = timer.segStart ? Date.now() - timer.segStart : 0;
  return Math.max(0, timer.segAcc + sinceStart) / SECOND_MS;
}

/** Seconds spent in all, without pauses. */
export function totalSeconds() {
  const { bt: timer } = state;
  if (!timer) return 0;
  const finished = timer.segs
    .slice(0, timer.i)
    .reduce((sum, segment, i) => sum + (timer.laps[i] ?? segment.d ?? 0), 0);
  return finished + segmentSeconds();
}
