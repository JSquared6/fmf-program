import { replaceFacePulls } from '../edit-program.js';
import { flowOf, FLOWS } from './flow-list.js';
/* Which flow each day gets. Each kind runs 1, 2, 3 and starts over, from Week 1 of the first cycle to the last week, so a Tuesday
   and Thursday always get neighbors in the list. Upper 1 and 3, the two kneeling rotations, never share a week. */

/** The Entry Week is set by hand, Monday to Friday: Tuesday teaches Upper 1 and Hip 2 in full, and Upper 1 comes back as Week 1's
    quick flow. */
const ENTRY_FLOWS = [{}, { Upper: 1, Hip: 2 }, { Run: 1 }, { Hip: 5 }, { Run: 2, Deep: 3 }];

/** A flow without a number: "Hip Flow", "Quick Upper Flow". */
const FLOW_NAMED = /\b((?:Quick )?)(Hip|Upper|Run) Flow\b(?! \d)/;

/** A weekend routine that names no Deep Flow yet. */
const WEEKEND_NAMED = /Weekend Mobility Routine(?! \()/;

const TEACHING_NOTE =
  'Note: Go slow. Tap a movement to see how to do it. From Week 1 on, the flows rotate, so each session names its own.';

/**
 * Picks the number of the next flow.
 * @callback NextFlow
 * @param {string} kind
 * @param {number} [dayIndex]
 * @returns {number}
 */

/** Counts through the flows of each kind, over and over. @returns {NextFlow} */
function rotation() {
  const last = {};
  return kind => {
    const count = FLOWS.filter(flow => flow.kind === kind).length;
    last[kind] = ((last[kind] || 0) % count) + 1;
    return last[kind];
  };
}

/** What the flow is, in one line: "Floor: three movements, one round". @param {import('./flow-list.js').Flow} flow @param {boolean} isQuick */
function summaryLine({ sub, steps }, isQuick) {
  if (steps) return `${sub}: one linked flow, ${isQuick ? 'two' : 'four'} passes`;
  return `${sub}: ${isQuick ? 'three movements' : 'all five movements'}, one round`;
}

/** The Entry Week teaches a flow: its block lists every movement. */
const teachingLines = (flow, bookLines) => [
  ...flow.moves.map(move => `${move.name}: ${move.dose}`),
  ...bookLines.filter(line => /^Note:/.test(line)).map(() => TEACHING_NOTE),
];

/** Names the day's flow in the lines of another block, such as a warm-up or a cool-down. */
const nameFlowInLine = (line, pick) =>
  /Run Flow stretches/.test(line)
    ? line.replace('the Run Flow stretches', 'the three Run Flow 1 stretches')
    : line.replace(FLOW_NAMED, (_match, quick, kind) => `${quick}${kind} Flow ${pick(kind)}`);

/** @param {object} block changed in place @param {(kind: string) => number} pick */
function nameFlowInBlock(block, pick) {
  if (/^Weekend Mobility Routine/.test(block.title)) {
    const number = pick('Deep');
    block.lines = [
      `Deep Flow ${number}: ${flowOf('Deep', number).sub}, about 10 min`,
      'Any 5-minute flow you want more of',
    ];
    return;
  }
  const [, quick, kind] = FLOW_NAMED.exec(block.title) ?? [];
  if (kind) {
    const number = pick(kind);
    const flow = flowOf(kind, number);
    block.title = block.title.replace(FLOW_NAMED, `$1$2 Flow ${number}`);
    block.lines =
      block.lines?.length > 1 ? teachingLines(flow, block.lines) : [summaryLine(flow, !!quick)];
  } else if (block.lines) block.lines = block.lines.map(line => nameFlowInLine(line, pick));
}

/** @param {object} week changed in place @param {NextFlow} next */
function nameFlowsInWeek(week, next) {
  (week.days || []).forEach(({ blocks }, dayIndex) => {
    replaceFacePulls(blocks);
    for (const block of blocks) nameFlowInBlock(block, kind => next(kind, dayIndex));
  });
  if (!week.weekend?.some(line => WEEKEND_NAMED.test(line))) return;
  const name = `Weekend Mobility Routine (Deep Flow ${next('Deep')})`;
  week.weekend = week.weekend.map(line => line.replace(WEEKEND_NAMED, name));
}

/** Names the flow of every day, in On-Ramp, the Entry Week and the cycles. */
export function nameDayFlows() {
  const nextOnRamp = rotation();
  for (const week of TY.onramp.weeks) nameFlowsInWeek(week, nextOnRamp);
  nameFlowsInWeek(TY.entry, (kind, dayIndex) => ENTRY_FLOWS[dayIndex]?.[kind] || 1);
  const nextInCycles = rotation();
  for (const week of TY.cycles.flatMap(cycle => cycle.weeks)) nameFlowsInWeek(week, nextInCycles);
}
