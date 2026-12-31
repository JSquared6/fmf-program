import { changeDay, cycleOf, mapText, pageIndex, replaceText } from './edit-program.js';
/* The Strength cycle trains the deadlift in place of the book's hex bar deadlift (v1.16.0). So do the tests that set its loads,
   and the texts that name the lift. */

const LADDER_WEEKS = 7; // the training weeks of the Strength cycle, before its Transition Week

/** @type {[RegExp, string][]} the longest name first */
const LIFT_NAMES = [
  [/\bHex Bar Deadlift\b/g, 'Deadlift'],
  [/\bHex Bar\b/g, 'Deadlift'],
  [/\bhex bar deadlift\b/g, 'deadlift'],
  [/\bhex bar\b/g, 'deadlift'],
];

/** The same with "deadlift" for "hex bar", in every text of it. */
const toDeadlift = value =>
  mapText(value, text => LIFT_NAMES.reduce((result, [from, to]) => result.replace(from, to), text));

/** Changes the blocks whose title matches, on a Friday. */
function useDeadliftOnFriday(week, title) {
  changeDay(week, 'Friday', was => ({
    blocks: was.blocks.map(block => (title.test(block.title) ? toDeadlift(block) : block)),
  }));
}

/** The Strength cycle: the Strength Ladder is on the deadlift. */
function changeStrengthCycle() {
  const strength = cycleOf('Strength');
  strength.objective = toDeadlift(strength.objective);
  for (const week of strength.weeks.slice(0, LADDER_WEEKS)) {
    week.notes = toDeadlift(week.notes);
    changeDay(week, 'Friday', toDeadlift);
  }
}

/**
 * The deadlift is tested in the Entry Week (for Hypertrophy) and in Transition Week 2 (for Strength). Transition Week 1 tests the
 * hex bar, for Power.
 */
function changeTests() {
  useDeadliftOnFriday(TY.entry, /Hex Bar Sets of 3/);
  const transitionWeek = cycleOf('Power').weeks.find(week => /Transition/.test(week.label));
  useDeadliftOnFriday(transitionWeek, /^Strength Check/);
}

const HEX_BAR_WEEKS = 3;
const NO_RECENT_MAX =
  'No recent hex bar 1RM? Go by effort: 3 reps at RPE 8, with about 2 left in you.';

/** Speed & Peak has the first hex bar work since Power, so its percentages may come from an old number. */
function addHexBarNotes() {
  const blocks = cycleOf('Speed & Peak')
    .weeks.slice(0, HEX_BAR_WEEKS)
    .flatMap(week => week.days)
    .flatMap(day => day.blocks);
  for (const block of blocks)
    if (block.exercises?.some(exercise => exercise.name === 'Hex Bar Deadlift'))
      block.note = block.note ? `${block.note} ${NO_RECENT_MAX}` : NO_RECENT_MAX;
}

/** The deadlift in the book's texts about tests. */
function changeTestTexts() {
  replaceText(TY.tests, 'minor', [
    ['**1RM: Squat, Bench, Hex Bar**', '**1RM: Squat, Bench, Deadlift, Hex Bar**'],
  ]);
  replaceText(TY.tests, 'calendar', [
    [
      'Strength Check: set of 3 on squat, bench, hex bar',
      'Strength Check: set of 3 on squat, bench, and hex bar (Week 1) or deadlift (Week 2)',
    ],
    [/(\*\*Strength, Week 7\*\*.*)Hex bar 1RM/, '$1Deadlift 1RM'],
    ['back squat and hex bar deadlift on Friday', 'back squat and deadlift on Friday'],
  ]);
}

/** The deadlift in the glossary. */
function changeGlossary() {
  for (const entry of TY.glossary) {
    if (entry.term === 'Strength Ladder') entry.definition = toDeadlift(entry.definition);
    if (/^a hard set of 3 on the squat, bench, and hex bar/.test(entry.definition))
      replaceText(entry, 'definition', [
        [
          'squat, bench, and hex bar on Friday of Transition Weeks 1 and 2',
          'squat, bench, and hex bar (Transition Week 1) or deadlift (Transition Week 2), on Friday',
        ],
      ]);
  }
}

const NO_LEG_PRESS =
  '### No Leg Press or Hack Squat\n\n| Instead Of | Use |\n|---|---|\n| Leg press | Double-dumbbell squat |\n| Hack squat | Goblet squat with your heels raised on a plate |\n| Barbell walking lunge | Dumbbell or kettlebell walking lunge |';

/** Equipment Substitutions, with the machines the Hypertrophy cycle uses. */
function changeSubstitutions() {
  replaceText(TY, 'subs', [
    ['| Hex bar Ladder, contrast, and speed sets |', '| Hex bar contrast and speed sets |'],
    [
      /Set your Ladder goal from a conventional deadlift 1RM, not your hex bar number\./,
      'The two lifts have different 1RMs, so log each one on its own.',
    ],
    ['### No Kettlebells', `${NO_LEG_PRESS}\n\n### No Kettlebells`],
    [
      '| Straight-arm pulldown, lat sweep | Dumbbell pullover |',
      '| Straight-arm pulldown, lat sweep, incline cable lat sweep | Dumbbell pullover, or a band anchored low |',
    ],
  ]);
}

/** Says on the hex bar's page which cycles use it, now that the Strength cycle has the deadlift. */
function changeHexBarPage() {
  const page = TY.exercises[pageIndex('Hex Bar Deadlift')];
  if (!page) return;
  replaceText(page, 'md', [
    ['(also called the hex bar)', '(also called the trap bar)'],
    [
      "It's the main hinge lift in this program and the deadlift used in the Phantoms Combine.",
      "It's the main hinge lift in the cycles with the most running and rucking, and the deadlift used in the Phantoms Combine. Hypertrophy and Strength use the conventional deadlift.",
    ],
  ]);
}

/** Makes the conventional deadlift the main hinge lift of the Strength cycle, and says so on the pages about it. */
export function useDeadlift() {
  changeStrengthCycle();
  changeTests();
  addHexBarNotes();
  changeTestTexts();
  changeGlossary();
  changeSubstitutions();
  changeHexBarPage();
}
