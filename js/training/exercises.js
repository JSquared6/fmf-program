import { own } from '../lib/objects.js';
import { proneStart } from '../program/book.js';
import { FLOWS, REAR_DELT } from '../program/flow-list.js';
import { flowName } from '../program/flows.js';

/* ---------- the exercise picker: every movement the book teaches, grouped ----------
   Each entry is a label, or "Label=Book Title" when the label differs from the book's title.
   A label ending in * has no how-to page (a run session or cardio). Lists are sorted on screen. */
const EX_PICK = [
  {
    g: 'Run',
    list: [
      'Easy Run*',
      'Long Easy Run*',
      'Moderate Run*',
      'Tempo Intervals*',
      'Threshold Run*',
      'Threshold Intervals*',
      'Race-Pace Run*',
      '400m Intervals*',
      '800m Intervals*',
      '1-Mile Repeats*',
      'Ruck Intervals*',
      'Cool-Down Jog*',
      'Standing Start Sprint',
      'Prone Start Sprint',
      'Acceleration Sprints',
      'Strides',
      'Suicide Sprint',
      '20-Yard Shuttle',
      '40-Foot Shuttle',
      '300m Shuttle',
      '5-Yard Touch Drill',
      'A-Skip',
      'High Knees',
      'Butt Kicks',
      'Leg Blaster=The Leg Blaster',
    ],
  },
  {
    g: 'Lift',
    sub: 'Arms',
    list: [
      'Barbell or EZ-Bar Curl',
      'Behind-the-Head Cable Curl',
      'Cable Curl',
      'Hammer Curl',
      'Incline Dumbbell Curl',
      'Preacher Curl',
      'Seated Dumbbell Curl',
      'Bar Pushdown',
      'Rope Pushdown',
      'Cross-Cable Extension',
      'Overhead Cable Extension',
      'EZ-Bar Skull Crusher',
      'Kettlebell Skull Crusher',
      'Bench Dip',
      'JM Press',
      'Close-Grip Bench Press',
    ],
  },
  {
    g: 'Lift',
    sub: 'Back',
    list: [
      'Bent-Over Dumbbell Row',
      'Birddog Dumbbell Row',
      'Double-Kettlebell Row',
      'Dumbbell Pullover',
      'Band Pull-Apart',
      'Incline Dumbbell Row',
      'Inverted Row',
      'Lat Pulldown',
      'Lat Sweep',
      'Mixed-Grip Pull-Up',
      'Seated Cable Row',
      'Straight-Arm Pulldown',
      'Strict Pull-Up',
      'Triangle Bar Row',
      'Triangle Bar Pulldown',
      'Incline Cable Lat Sweep',
      'Vested Pull-Up',
      'Chin-Up',
      'Weighted Chin-Up',
      'Shrug',
    ],
  },
  {
    g: 'Lift',
    sub: 'Chest',
    list: [
      'Bench Press',
      'Chest Press Machine',
      'Clapping Push-Up',
      'Dip',
      'Dumbbell Bench Press',
      'Incline Bench Press',
      'Push-Up',
      'Hand-Release Push-Up',
      'Incline Push-Up',
      'Push-Up on Handles',
      'Weighted Push-Up',
      'Dumbbell Fly',
      'Banded Pec Fly',
      'Scotty Bob',
    ],
  },
  {
    g: 'Lift',
    sub: 'Core',
    list: [
      'Ab Rollout',
      'Ankles to Bar',
      'Arm Haulers',
      'Back Extension',
      'Band Rotation',
      'Bar Seesaw',
      'Bench Reverse Hyper',
      'Birddog',
      'Dead Bug',
      'Elevated Front Bridge',
      'Floor Wiper',
      'Flutter Kicks',
      'Hanging Leg Raise',
      'Hollow Hold',
      'Incline Garhammer Raise',
      'Knee Raise',
      'Kneeling Hip Hinge Hold',
      'Kneeling Plate Arc',
      'Kneeling Rope Cable Crunch',
      'Kneeling Triangle',
      'Loaded Leg Lift',
      'Overhead Lunge Hold',
      'Plank',
      'Plank Kettlebell Saw',
      'Russian Twist',
      'Sandbag Over-the-Top',
      'Side Plank',
      'Side Plank Inner-Thigh Hold',
      'Side Plank Sandwich',
      'Side Plank with Leg Raise',
      'Sit-Up',
      'Standing Cable Chop',
      'Standing Hip Hinge Hold',
      'Straight-Leg Raise',
      'Toes to Bar',
      'Torso Circles',
      'Windshield Wiper',
      'Woodchopper',
      'Dumbbell Crawl',
      'Bear-Hug Carry',
      'Crosswalk Carry',
      'Farmer Carry',
      'Overhead Carry',
      'Suitcase Carry',
      'Towel Kettlebell Carry',
      'Pick Up and Carry',
    ],
  },
  {
    g: 'Lift',
    sub: 'Legs',
    list: [
      'Air Squat',
      'Back Squat',
      'Box Squat',
      'Double-Dumbbell Squat',
      'Explosive Half Squat',
      'Front Squat',
      'Front Squat and Goblet Squat',
      'Overhead Squat',
      'Pause Front Squat',
      'Rear-Foot-Elevated Split Squat',
      'Split Squat',
      'Deadlift=Conventional Deadlift',
      'Deficit RDL',
      'Leg Press',
      'Hack Squat',
      'Barbell Walking Lunge',
      'Hex Bar Deadlift',
      'Floor Hinge Lift',
      'Kettlebell and Dumbbell RDL',
      'Good Morning',
      'Hamstring Curl',
      'Leg Extension',
      'Reverse Lunge',
      'Walking Lunge',
      'In-Place Lunge',
      'Step-Up',
      'Vested Step-Up',
      'Kettlebell Swing',
    ],
  },
  {
    g: 'Lift',
    sub: 'Shoulders',
    list: [
      'Arnold Press',
      'Machine Shoulder Press',
      'Overhead Press',
      'Push Press',
      'Kettlebell Press and Push Press=Press and Push Press',
      'Seated Dumbbell Shoulder Press',
      'Dumbbell Lateral Raise',
      REAR_DELT,
      'Side-Lying Rear Raise',
      'Upright Row',
      'Push-Up to Pike',
      'Turkish Get-Up',
      'Halo',
      'Around the World',
      'Figure 8',
      'Kettlebell Slash to Halo',
    ],
  },
  {
    g: 'Lift',
    sub: 'Total Body',
    list: [
      'Power Clean',
      'Hang Power Clean',
      'Thruster',
      'Snatch to Overhead Squat',
      'The Clean & Squat',
      'The Clean-Lunge-Press',
      'Clean & Squat (Dumbbell or Kettlebell)',
      'Clean-Lunge-Press (Dumbbell or Kettlebell)',
      'Clean, Press & Walkout',
      'The TY Barbell Complex',
      'The Single-Bell Complex',
      'Dumbbell Complex',
      'Kettlebell Clean',
      'Kettlebell Snatch',
      'Cross Clean',
      'Sandbag Clean',
      'Sandbag Clean and Squat=Clean and Squat',
      'Sandbag Clean and Press=Clean and Press',
      'Sandbag Get-Up',
      'Keg Lift',
    ],
  },
  { g: 'Swim, Row & Bike', list: ['Swim*', 'Rower*', 'Bike*'] },
  {
    g: 'Conditioning',
    list: [
      'Burpee',
      'Man Makers',
      'Squat Thrust',
      'Box Jump',
      'Seated Box Jump',
      'Broad Jump',
      'Jumping Lunge',
      'Squat Jump',
      'Ball Slam',
      'Ball Throw',
      'Wall Ball',
      'Medicine Ball Get-Up',
      'Sandbag Toss and Chase=Toss and Chase',
      'Sandbag Clean and Run=Clean and Run',
      'The 10-Minute Snatch Test',
    ],
  },
  {
    g: 'Mobility',
    list: [
      ...new Set([
        ...FLOWS.map(f => `${flowName(f)}: ${f.sub}`),
        ...FLOWS.flatMap(f => (f.moves || []).map(m => m[0])),
        'Weekend Mobility Routine=The Weekend Routine (15 Minutes)',
        'Cobra',
        'Deep Squat Hold',
        'Downward Dog',
        'PVC Shoulder Series',
        'Supine Twist',
      ]),
    ],
  },
];

let _pick = null;

// [{ g, sub, items: [{ label, i (exercise index or null), free }] }], sorted, built once.
export function pickCatalog() {
  if (_pick) return _pick;
  const byLabel = new Map();
  _pick = EX_PICK.map(({ g, sub, list }) => ({
    g,
    sub: sub || '',
    items: list
      .map(x => {
        const free = x.endsWith('*'),
          [label, title] = x.replace(/\*$/, '').split('=');
        const it = { label, i: free ? null : exTitleIndex(title || label), free };
        byLabel.set(label, it);
        return it;
      })
      .sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true })),
  }));
  _pick.byLabel = byLabel;
  return _pick;
}

// How-to page for a picker label ("Leg Blaster" → The Leg Blaster). Used by exIndex() as its fallback.
function pickIndex(name) {
  const it = pickCatalog().byLabel.get(name);
  return it && it.i != null ? it.i : null;
}

export const isKnownEx = name => exIndex(name) != null || pickCatalog().byLabel.has(name);

// The book's exercise index, by name. Own keys only: a custom exercise called "toString" isn't a book exercise.
export const exIndex = name =>
  own(TY.exmap, name)
    ? TY.exmap[name]
    : (pickIndex(name) ?? (/Ground Start/.test(name) ? exIndex(proneStart(name)) : null)); // a workout saved before v1.9.2

// Any exercise by its book title. Where a title repeats, the fuller write-up wins.
let _exTitles = null;

function exTitleIndex(name) {
  if (!_exTitles) {
    _exTitles = new Map();
    TY.exercises.forEach((e, i) => {
      const j = _exTitles.get(e.title);
      if (j == null || TY.exercises[j].md.length < e.md.length) _exTitles.set(e.title, i);
    });
  }
  const i = _exTitles.get(name);
  return i == null ? null : i;
}

// A blank load box on your own workout means "no note", not "bodyweight".
// Only moves the library tags as bodyweight-only skip the weight box.
export function customKindLoad(name) {
  const i = exIndex(name),
    e = i != null && TY.exercises[i],
    eq = (e && e.eq) || [];
  return eq.length && eq.every(q => q === 'Bodyweight' || q === 'Pull-Up Bar')
    ? 'bodyweight'
    : 'your choice';
}
