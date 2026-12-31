import { own } from '../lib/objects.js';
import { pageIndex } from './edit-program.js';
/* How-to pages for movements the program has and the book doesn't teach yet. To add one, add it to PAGES. Its picture goes in
   js/program/figures (see CONTRIBUTING.md). */

/** `chapter` is the chapter of the book the movement belongs to. The Exercise Guide filters on `muscles` and `equipment`. */
const PAGES = [
  {
    title: 'Leg Press',
    chapter: 10,
    muscles: ['Legs'],
    equipment: ['Cable'],
    how: 'Feet about shoulder width on the platform. Lower until your hips are about to tuck under, then press back up without locking your knees.',
    instead: { when: 'No Machine', use: 'double-dumbbell squat.' },
  },
  {
    title: 'Hack Squat',
    chapter: 10,
    muscles: ['Legs'],
    equipment: ['Cable'],
    how: 'Back and hips flat on the pad, feet about shoulder width. Go all the way down under control, then drive up through your whole foot. For a 1.5 rep, come halfway up, go back down, then stand. For no lockout, stop just short of straight knees.',
    instead: { when: 'No Machine', use: 'goblet squat with your heels raised on a plate.' },
  },
  {
    title: 'Barbell Walking Lunge',
    chapter: 10,
    muscles: ['Legs'],
    equipment: ['Barbell'],
    how: 'Bar on your upper back, as in the back squat. Take a long step, drop your back knee until it almost touches the floor, then drive through your front foot into the next step.',
    cue: '"Tall chest, long step."',
    instead: { when: 'No Room or No Bar', use: 'dumbbell or kettlebell walking lunge.' },
  },
  {
    title: 'Deficit RDL',
    chapter: 10,
    muscles: ['Back', 'Legs'],
    equipment: ['Barbell'],
    how: 'Stand on a plate or low box, 3 inches high to start and 6 at most. Hold the bar at your hips, push your hips back with soft knees, and lower it close to your legs. Stop when your back is about to round, then drive your hips forward.',
    cue: '"Hips back, not down."',
    instead: { when: 'No Box', use: 'the same lift from the floor.' },
  },
  {
    title: 'Incline Cable Lat Sweep',
    chapter: 14,
    muscles: ['Back'],
    equipment: ['Cable'],
    how: 'Set a bench to 45 degrees, facing a low cable with a rope. Lie chest down. With nearly straight arms, sweep the rope down and back past your hips, squeeze your lats, then return slowly.',
    instead: { when: 'No Machine', use: 'straight-arm pulldown, or a band anchored low.' },
  },
  {
    title: 'Triangle Bar Pulldown',
    chapter: 14,
    muscles: ['Back'],
    equipment: ['Cable'],
    how: 'Seated, thighs under the pad, hands on a close triangle handle. Pull it to your upper chest, driving your elbows down toward your ribs. Let your lats stretch at the top.',
    instead: { when: 'No Machine', use: 'chin-up.' },
  },
  {
    title: 'Barbell RDL',
    chapter: 10,
    muscles: ['Back', 'Legs'],
    equipment: ['Barbell'],
    how: 'Stand tall with the bar at your hips. Push your hips back with soft knees and lower the bar close to your legs until your hamstrings are tight, usually just below the knee. Drive your hips forward to stand.',
    cue: '"Hips back, not down."',
  },
  {
    title: 'Hanging Knee Raise with Twist',
    chapter: 15,
    muscles: ['Trunk'],
    equipment: ['Bodyweight'],
    how: "Hang from a bar. Raise your knees up and to one side, toward your elbow. Lower them slowly, then go to the other side. Don't swing.",
    instead: { when: 'No Bar', use: 'Russian twist.' },
  },
  {
    title: 'Reverse Sit-Up',
    chapter: 15,
    muscles: ['Trunk'],
    equipment: ['Bodyweight'],
    how: 'Lie on your back with your knees bent and your hands on the floor beside you. Curl your hips off the floor and bring your knees toward your chest. Lower slowly until your feet almost touch.',
  },
  {
    title: 'Smith Machine Curl',
    chapter: 14,
    muscles: ['Arms'],
    equipment: ['Barbell'],
    how: 'Stand at a Smith machine with the bar at your thighs, palms up. Curl it straight up close to your body, letting your elbows move back, then lower slowly. With dumbbells: the same path, with the dumbbells close to your body.',
    instead: { when: 'No Machine', use: 'barbell curl.' },
  },
  {
    title: 'Single-Arm Cable Extension',
    chapter: 14,
    muscles: ['Arms'],
    equipment: ['Cable'],
    how: 'Face a high cable and hold one handle, elbow pinned at your side. Straighten your arm all the way down, squeeze, then return slowly. Do all reps on one arm, then switch.',
    instead: { when: 'No Machine', use: 'one-arm band pushdown.' },
  },
  {
    title: 'Deficit Push-Up',
    chapter: 14,
    muscles: ['Chest', 'Shoulders', 'Arms'],
    equipment: ['Dumbbell', 'Bodyweight'],
    how: 'Put two dumbbells on the floor just outside your shoulders and hold the handles. Lower your chest below your hands, then press until your arms are locked. Keep one straight line from head to heels.',
    instead: { when: 'No Dumbbells', use: 'push-up on handles, or a regular push-up.' },
  },
  {
    title: 'Sandbag Snatch',
    chapter: 13,
    muscles: ['Legs', 'Back', 'Shoulders'],
    equipment: ['Sandbag'],
    how: 'Straddle the bag with a flat back and grip it by the sides. Drive your hips, pull the bag up close to your body, then punch your hands under it and catch it overhead with locked arms. Bring it down to your chest, then to the floor.',
    instead: { when: 'New to It', use: 'sandbag clean and press.' },
  },
];

/** Names the program uses for a movement that has its page under another name. */
const SAME_MOVEMENT = {
  'Hack Squat (1.5 Reps)': 'Hack Squat',
  'Hack Squat (No Lockout)': 'Hack Squat',
  Deadlift: 'Conventional Deadlift',
  'Push Press': 'Push Press',
  'Overhead Press': 'Overhead Press',
  'Dumbbell Fly': 'Dumbbell Fly',
  'Smith Machine Curl (Dumbbells)': 'Smith Machine Curl',
  'Cable Curl (Rope)': 'Cable Curl',
  'Lat Pulldown (Wide Grip)': 'Lat Pulldown',
};

/** @param {{ how: string, cue?: string, instead?: { when: string, use: string } }} page */
const pageText = ({ how, cue, instead }) =>
  [
    `- **How to Do It:** ${how}`,
    cue && `- **Key Cue:** ${cue}`,
    instead && `- **${instead.when}:** ${instead.use}`,
  ]
    .filter(Boolean)
    .join('\n');

/** Makes a name open a page, unless it has one already. */
function linkName(name, title) {
  const index = pageIndex(title);
  if (index >= 0 && !own(TY.exmap, name)) TY.exmap[name] = index;
}

/** Adds the pages at the end, so every page already linked keeps its place. A page the book has by then wins. */
export function addMovementPages() {
  for (const page of PAGES) {
    const { title, chapter, muscles, equipment } = page;
    if (pageIndex(title) < 0)
      TY.exercises.push({ title, ch: chapter, md: pageText(page), mus: muscles, eq: equipment });
    linkName(title, title);
  }
  for (const [name, title] of Object.entries(SAME_MOVEMENT)) linkName(name, title);
}
