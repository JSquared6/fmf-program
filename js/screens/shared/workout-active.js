import { state } from '../../store/state.js';
import { route } from '../../ui/router.js';

export const workoutActive = () =>
  !!(
    state.timer ||
    (state.bt && state.bt.segStart) ||
    (state.clock && state.clock.start !== null) ||
    route.name === 's' ||
    (route.name === 'my' && route.args[0] === 'run')
  );
