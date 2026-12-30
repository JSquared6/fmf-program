import { S } from '../../store/state.js';
import { route } from '../../ui/router.js';

export const workoutActive = () =>
  !!(
    S.timer ||
    (S.bt && S.bt.segStart) ||
    (S.clock && S.clock.start !== null) ||
    route.name === 's' ||
    (route.name === 'my' && route.args[0] === 'run')
  );
