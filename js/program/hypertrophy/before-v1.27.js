import { changeDay, cycleOf, replaceFacePulls } from '../edit-program.js';
import { OLD_FRIDAY } from './before-v1.27-friday.js';
import { OLD_MONDAY } from './before-v1.27-monday.js';
import { OLD_THURSDAY } from './before-v1.27-thursday.js';
import { OLD_TUESDAY } from './before-v1.27-tuesday.js';
/* The Hypertrophy cycle as it was from v1.16.0 to v1.26.0. weeks.js replaces it. It stays in the program as the old version of
   each day, so a workout logged then still shows what was done. */

const MONDAY_KEPT = 3; // the flow, the warm-up, and jumps and sprints
const TUESDAY_KEPT = 2; // the flow and the bench press

/** Keeps the first blocks of the book's Monday and replaces the rest. */
const mondayBlocks = (was, blocks) => [...was.blocks.slice(0, MONDAY_KEPT), ...blocks];

/** After the flow and the bench press. The run at the end stays. */
const tuesdayBlocks = (was, blocks) => [
  ...was.blocks.slice(0, TUESDAY_KEPT),
  ...blocks,
  ...was.blocks.filter(block => block.type === 'run'),
];

/** Keeps the first block of the book's Thursday and replaces the rest. */
const thursdayBlocks = (was, blocks) => [was.blocks[0], ...blocks]; // after the flow

const FRIDAY_STRENGTH = { from: 3, to: 5 };

/** In place of the two strength blocks, between the sprints and the circuit. */
const fridayBlocks = (was, blocks) => [
  ...was.blocks.slice(0, FRIDAY_STRENGTH.from),
  ...blocks,
  ...was.blocks.slice(FRIDAY_STRENGTH.to),
];

const DAYS = [
  { name: 'Monday', weeks: OLD_MONDAY, blocksOf: mondayBlocks },
  { name: 'Tuesday', weeks: OLD_TUESDAY, blocksOf: tuesdayBlocks },
  { name: 'Thursday', weeks: OLD_THURSDAY, blocksOf: thursdayBlocks },
  { name: 'Friday', weeks: OLD_FRIDAY, blocksOf: fridayBlocks },
];

/** Puts the Hypertrophy cycle of v1.16.0 to v1.26.0 in the program. weeks.js then replaces it, and keeps it for workouts logged back then. */
export function applyOldHypertrophyWeeks() {
  for (const { name, weeks, blocksOf } of DAYS)
    weeks.forEach((blocks, i) => {
      changeDay(cycleOf('Hypertrophy').weeks[i], name, was => {
        replaceFacePulls(was.blocks);
        return { blocks: blocksOf(was, blocks) };
      });
    });
}
