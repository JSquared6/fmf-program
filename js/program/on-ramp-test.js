/* The On-Ramp's bodyweight test. The book's day only says "See The Tests above", so the four tests, their rules and a box for each
   result are written out in the block (v1.17.0). */

const TWO_MINUTES = 120;

/** The weeks with the test on their first day, counted from 0, and the note on top of it. */
const TEST_WEEKS = [
  {
    weekIndex: 0,
    note: 'Go hard, but keep every rep clean. These four numbers set your reps for the next three weeks.',
  },
  { weekIndex: 3, note: 'Same tests as Week 1. Compare every number.' },
  { weekIndex: 7, note: 'Same tests as Week 1. Check the pull-up standard: 4 strict.' },
];

/** `secs` gives the test its own timer. */
const testExercise = ({ name, reps, how, secs, rest }) => ({
  name,
  reps,
  rpe: '',
  load: '',
  how,
  test: true,
  ...(secs && { secs }),
  rest,
});

/** The On-Ramp's tests that need no weights. */
const bodyweightTests = () =>
  [
    {
      name: 'In-Place Lunge',
      reps: 'As many as you can in 2 min',
      how: 'Switch legs each rep. Each leg counts as one. Rest standing up if you need to.',
      secs: TWO_MINUTES,
      rest: '3 min',
    },
    {
      name: 'Hand-Release Push-Up',
      reps: 'As many as you can in 2 min',
      how: 'Rest only at the top, arms straight.',
      secs: TWO_MINUTES,
      rest: '3 min',
    },
    {
      name: 'Sit-Up',
      reps: 'As many as you can in 2 min',
      how: '',
      secs: TWO_MINUTES,
      rest: '3 min',
    },
    {
      name: 'Strict Pull-Up',
      reps: 'As many as you can, no time limit',
      how: "Hang to rest, feet off the floor. Can't do one? Jump up, lower yourself for a slow count of 3, and count those. Stop when you can't control the way down.",
      rest: '',
    },
  ].map(testExercise);

/** Writes the On-Ramp's strength test as exercises that can be logged, in place of one line of text. */
export function writeOutOnRampTests() {
  for (const { weekIndex, note } of TEST_WEEKS) {
    const blocks = TY.onramp.weeks[weekIndex]?.days[0].blocks ?? [];
    const block = blocks.find(({ title }) => title === 'On-Ramp Bodyweight Test');
    if (!block) continue;
    delete block.lines;
    Object.assign(block, { type: 'test', note, exercises: bodyweightTests() });
  }
}
