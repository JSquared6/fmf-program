import { state } from '../../store/state.js';
import { route } from '../../ui/router.js';

/** True while a workout is open, or a rest timer, stopwatch or Combine clock runs. Updates and tips wait for its end. */
export function workoutActive() {
  const isOpen = route.name === 's' || (route.name === 'my' && route.args[0] === 'run');
  const isClockRunning = !!state.clock && state.clock.start !== null;
  return isOpen || isClockRunning || !!state.timer || !!state.bt?.segStart;
}
