import { FLOWS, REAR_DELT } from './flow-list.js';
import { flowOf } from './flows.js';

/* Which flow each day gets. Each kind runs 1, 2, 3 … and starts over, from Week 1 of the first cycle to the last week, so a
   Tuesday and Thursday always get neighbors in the list. Upper 1 and 3, the two kneeling rotations, never share a week.
   Entry Week is set by hand: Tuesday teaches Upper 1 and Hip 2 in full, and Upper 1 comes back as Week 1's quick flow. */
const ENTRY_FLOWS = [{}, { Upper: 1, Hip: 2 }, { Run: 1 }, { Hip: 5 }, { Run: 2, Deep: 3 }];

const FLOW_NAMED = /\b((?:Quick )?)(Hip|Upper|Run) Flow\b(?! \d)/;

export function programFlows() {
  const counter = () => {
    const c = {};
    return kind => {
      const n = FLOWS.filter(f => f.kind === kind).length;
      c[kind] = ((c[kind] || 0) % n) + 1;
      return c[kind];
    };
  };
  const week = (w, next) => {
    (w.days || []).forEach((d, di) =>
      d.blocks.forEach(b => {
        (b.exercises || []).forEach(x => {
          if (x.name === 'Face Pull') x.name = REAR_DELT;
        });
        const lines = b.lines || [],
          m = FLOW_NAMED.exec(b.title);
        if (/^Weekend Mobility Routine/.test(b.title)) {
          const n = next('Deep', di);
          b.lines = [
            `Deep Flow ${n}: ${flowOf('Deep', n).sub}, about 10 min`,
            'Any 5-minute flow you want more of',
          ];
        } else if (m) {
          const n = next(m[2], di),
            f = flowOf(m[2], n),
            quick = !!m[1];
          b.title = b.title.replace(FLOW_NAMED, `$1$2 Flow ${n}`);
          // Entry Week teaches a flow by listing it. Everywhere else its name opens it.
          if (lines.length > 1)
            b.lines = [
              ...f.moves.map(x => `${x[0]}: ${x[1]}`),
              ...lines
                .filter(l => /^Note:/.test(l))
                .map(
                  () =>
                    'Note: Go slow. Tap a movement to see how to do it. From Week 1 on, the flows rotate, so each session names its own.',
                ),
            ];
          else
            b.lines = [
              `${f.sub}: ${f.steps ? `one linked flow, ${quick ? 'two' : 'four'} passes` : quick ? 'three movements, one round' : 'all five movements, one round'}`,
            ];
        } else
          b.lines =
            b.lines &&
            lines.map(l =>
              /Run Flow stretches/.test(l)
                ? l.replace('the Run Flow stretches', 'the three Run Flow 1 stretches')
                : FLOW_NAMED.test(l)
                  ? l.replace(FLOW_NAMED, (x, q, k) => `${q}${k} Flow ${next(k, di)}`)
                  : l,
            );
        if (!b.lines) delete b.lines;
      }),
    );
    if ((w.weekend || []).some(x => /Weekend Mobility Routine(?! \()/.test(x))) {
      const n = next('Deep');
      w.weekend = w.weekend.map(x =>
        x.replace(/Weekend Mobility Routine(?! \()/, `Weekend Mobility Routine (Deep Flow ${n})`),
      );
    }
  };
  const ramp = counter(),
    main = counter();
  TY.onramp.weeks.forEach(w => week(w, ramp));
  week(TY.entry, (kind, di) => (ENTRY_FLOWS[di] || {})[kind] || 1);
  TY.cycles.forEach(c => c.weeks.forEach(w => week(w, main)));
}
