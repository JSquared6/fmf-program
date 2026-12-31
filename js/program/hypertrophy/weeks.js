import { sprints } from '../blocks.js';
import { changeDay, cycleOf } from '../edit-program.js';
import { FRIDAY } from './friday.js';
import { MONDAY } from './monday.js';
import { THURSDAY } from './thursday.js';
import { TUESDAY } from './tuesday.js';
/* The Hypertrophy cycle (Cycle 1). To change what a day trains, edit monday.js, tuesday.js, thursday.js or friday.js. This file
   puts those days in the program, with the week's notes, the Wednesday run and the optional easy run. */

/**
 * @typedef {object} WeekPlan
 * @property {string} note at the top of the week
 * @property {number} miles for the week, without the optional runs
 * @property {number} withOptionalRuns miles with them
 * @property {number} sidePlank Wednesday's, in seconds
 * @property {string} friday the name of the session
 * @property {string} [fridayObjective]
 * @property {any[]} [wednesdaySprints] in place of Wednesday's intervals, see sprints()
 */

/** @type {WeekPlan[]} the seven training weeks */
const WEEKS = [
  {
    note: 'Loads come from your tested maxes. "At least" a share of your bodyweight is a floor: go heavier when the reps are clean.',
    miles: 3,
    withOptionalRuns: 11,
    sidePlank: 30,
    friday: 'Speed + Deadlift + Back',
  },
  {
    note: 'Tuesday and Thursday each have a timed block. Start the timer in the block and follow the stations.',
    miles: 3,
    withOptionalRuns: 11,
    sidePlank: 30,
    friday: 'Speed + Deadlift + Get-Ups',
  },
  {
    note: 'The longest work capacity block of the cycle is on Friday: 25 minutes.',
    miles: 3,
    withOptionalRuns: 11,
    sidePlank: 45,
    friday: 'Speed + Deadlift + Work Capacity',
  },
  {
    note: 'Volume climbs: 8 rounds of squats on Monday and 8 rounds of bench on Tuesday. Wednesday is sprints.',
    miles: 3,
    withOptionalRuns: 11,
    sidePlank: 45,
    wednesdaySprints: [
      { sets: 2, meters: 400 },
      { sets: 8, meters: 200 },
    ],
    friday: 'Speed + Deadlift + Back',
  },
  {
    note: 'High volume all week. Thursday is 10 rounds for triceps, then 10 for biceps.',
    miles: 4,
    withOptionalRuns: 12,
    sidePlank: 60,
    friday: 'Speed + Deadlift + Back',
  },
  {
    note: 'The peak: 12 sets of squats, 10 rounds of bench and 10 of deadlifts at 75% of your 1RM.',
    miles: 4,
    withOptionalRuns: 12,
    sidePlank: 60,
    friday: 'Deadlift + Work Capacity',
    fridayObjective: 'Push the hinge volume to its peak and build work capacity.',
  },
  {
    note: 'Fewer sets at 80% of your 1RM. Thursday is the long biceps circuit.',
    miles: 4,
    withOptionalRuns: 12,
    sidePlank: 75,
    friday: 'Speed + Deadlift + Quads',
  },
];

const FRIDAY_OBJECTIVE = 'Stay fast, keep the hinge heavy, and build a thicker back.';

/** The short run that may be added after a session. */
const easyRun = () => ({
  title: 'Optional Easy Run',
  rpe: '5–6',
  type: 'run',
  distance_or_time: '15 min',
  pace: 'Easy, conversational. You can speak in full sentences.',
  zone: '2',
  indoors: 'treadmill, rower, or bike for the same time and zone',
  note: 'Outside your session. Do it later in the day if you have time.',
});

/** True for the blocks a session opens with. */
const isOpening = block => ['mobility_flow', 'warm_up'].includes(block.type);

/** The day's flow and warm-up, then the new blocks, then the optional run. */
const trainingDay = (was, blocks) => [
  ...was.blocks.slice(
    0,
    was.blocks.findIndex(block => !isOpening(block)),
  ),
  ...blocks,
  easyRun(),
];

/** Wednesday keeps the book's run. Some weeks sprint in place of its intervals, and the side plank grows. @param {{ blocks: any[] }} was the book's day @param {WeekPlan} plan */
function wednesdayBlocks(was, { sidePlank, wednesdaySprints }) {
  /** Gives the side plank this week's seconds, and leaves other exercises alone. */
  const holdPlank = exercise =>
    exercise.name === 'Side Plank' ? { ...exercise, reps: `${sidePlank} s each side` } : exercise;
  return was.blocks.flatMap(block => {
    if (wednesdaySprints && /Intervals/.test(block.title)) return wednesdaySprints.map(sprints);
    return block.exercises ? { ...block, exercises: block.exercises.map(holdPlank) } : block;
  });
}

/** Puts the seven weeks in the program. */
export function applyHypertrophyWeeks() {
  WEEKS.forEach((plan, i) => {
    const week = cycleOf('Hypertrophy').weeks[i];
    week.notes = [plan.note];
    week.running = `about ${plan.miles} miles, up to ${plan.withOptionalRuns} with the optional runs`;
    changeDay(week, 'Monday', was => ({ blocks: trainingDay(was, MONDAY[i]) }));
    changeDay(week, 'Tuesday', was => ({ blocks: trainingDay(was, TUESDAY[i]) }));
    changeDay(week, 'Wednesday', was => ({ blocks: wednesdayBlocks(was, plan) }));
    changeDay(week, 'Thursday', was => ({
      blocks: trainingDay(was, THURSDAY[i]),
      session: 'Arms',
      objective: 'Build bigger arms.',
    }));
    changeDay(week, 'Friday', was => ({
      blocks: trainingDay(was, FRIDAY[i]),
      session: plan.friday,
      objective: plan.fridayObjective || FRIDAY_OBJECTIVE,
    }));
  });
}
