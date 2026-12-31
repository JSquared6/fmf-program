import { mmss, parseTime } from '../../lib/time.js';
import { Clock } from '../../timers/clock.js';

const CHANGE_SIDES_SECONDS = 5;

/** The ⏱ of a timed set: counts down its time, both sides when the work says "each side", then fills in that set. */
export function holdTimer(button) {
  const row = button.closest('.set');
  const { sid, key, name } = row.closest('.sets').dataset;
  const index = +button.dataset.hold;
  const timeBox = row.querySelector('[data-f=t]');
  const seconds = parseTime(timeBox?.dataset.ph || button.dataset.secs, true);
  if (!seconds) return;
  const work = row.closest('.ex')?.querySelector('.ex-sub')?.textContent || '';
  /** @type {import('../../program/timer-config.js').TimerConfig} */
  const timer = /each side|each leg|each hand/i.test(work)
    ? {
        mode: 'int',
        work: seconds,
        rest: CHANGE_SIDES_SECONDS,
        rounds: 2,
        label: `${mmss(seconds)} each side`,
      }
    : { mode: 'down', secs: seconds, label: `${mmss(seconds)} hold` };
  const set = { sid, key, k: index, name };
  if (!timeBox) set.chk = true; // no time to log: the clock only checks the set
  Clock.start(timer, `${name} · set ${index + 1}`, set);
  Clock.play();
}
