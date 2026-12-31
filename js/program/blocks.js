/* The building blocks to write a training day with, in the shape the book's data has. Example:

     superset('Quads & Glutes', { rounds: 6, rest: '60 s' }, [
       lift('Back Squat', { reps: 8, load: '65% of 1RM' }),
       lift('Leg Press', { reps: '10–12', load: '95% of your back squat 1RM' }),
     ])

   The app reads the loads: "65% of 1RM", "95% of your back squat 1RM" and "at least 25% of your bodyweight" become a real
   weight on the bar (js/training/loads.js). */

/** The load where the program leaves the weight to the user. */
const YOUR_CHOICE = 'your choice for the target RPE';

export const BODYWEIGHT = 'bodyweight';
export const PLATED_BARBELL = 'barbell with a 45 lb plate on each end';
export const WALK_BACK = 'walk back to the start (about 60–90 s)';

/** Four sets up to a heavy set of 3. */
export const HEAVY_SETS = {
  reps: '5 / 3 / 3 / 3',
  load: '50 / 70 / 80 / 85% of 1RM',
  rpe: '8 on the last set',
};
export const RAMP_NOTE = 'Sets 1–3 are your ramp. The set of 3 at 85% is your heavy top set.';
export const STOP_NOTE =
  'Ramp first: 50% × 5, then 60% × 3. Stop the block if a rep slows down or your back rounds, and record the rounds you finished.';

/**
 * @typedef {object} LiftDetails
 * @property {number|string} reps "8", "8–12", "5 / 3 / 3 / 3" (one for each set) or words
 * @property {string} [load] left out: the user's choice
 * @property {number|string} [rpe] how hard, 1 to 10
 * @property {string} [how] a line under the exercise
 */
/** @typedef {{ rounds: number, rest: string, note?: string }} Rounds */

/** One exercise of a superset. @param {string} name @param {LiftDetails} details */
export const lift = (name, { reps, load = YOUR_CHOICE, rpe = '', how }) => ({
  name,
  rpe: String(rpe),
  reps: String(reps),
  load,
  ...(how && { how }),
});

/** Exercises done in turn. @param {string} title @param {Rounds} rounds @param {object[]} exercises from lift() */
export const superset = (title, { rounds, rest, note }, exercises) => ({
  title,
  type: 'superset',
  rounds: String(rounds),
  rest,
  ...(note && { note }),
  exercises,
});

/** One exercise on its own. @param {string} title @param {LiftDetails & { sets: number, rest: string, note?: string }} details */
export const oneLift = (title, { sets, reps, load = YOUR_CHOICE, rpe = '', rest, note }) => ({
  title,
  type: 'exercise',
  sets: String(sets),
  reps: String(reps),
  load,
  rpe: String(rpe),
  rest,
  ...(note && { note }),
});

/** A block of lines with its minutes in the title, where the timer and the day's length look for them. */
const timedBlock = (name, minutes, lines) => ({
  title: `${name} (${minutes} min)`,
  type: 'block',
  lines,
});

/** Puts "Station 1:", "Station 2:" and so on before the lines. */
const numberStations = stations => stations.map((station, i) => `Station ${i + 1}: ${station}`);

/** 30 s on, 30 s off, one station a minute. js/training/lighter-block.js shortens it by its first line. */
export const circuit = (name, { minutes }, stations) =>
  timedBlock(`${name} Circuit`, minutes, [
    `30 s on, 30 s off × ${minutes}. One station a minute, in this order, over and over until time is up.`,
    ...numberStations(stations),
    'As many clean reps as you can at each station.',
  ]);

/** The arm circuit from before v1.27.0. @param {{ minutes: number, note?: string }} options @param {string[]} stations */
export const longArmSuperset = ({ minutes, note }, stations) =>
  timedBlock('Long Arm Superset', minutes, [
    `30 s on, 30 s off × ${minutes}. One station a minute, in this order, ${minutes / stations.length} times through.`,
    ...numberStations(stations),
    'Start light: about 25% of bodyweight for curls, and about 30% of bodyweight for pushdowns and extensions.',
    "Drop the weight when you can't get 8 clean reps in 30 s.",
    ...(note ? [note] : []),
  ]);

/** As many rounds as possible in a set time. js/training/lighter-block.js shortens it by its first line. */
export const asManyAsPossible = (title, { minutes, what = 'rounds' }, lines) =>
  timedBlock(title, minutes, [
    `As many ${what} as possible in ${minutes} min. Rest only as needed.`,
    ...lines,
  ]);

/** Broad jumps and sprints in turn. */
export const jumpsAndSprints = ({ rounds }) =>
  superset('Glutes & Hamstrings', { rounds, rest: WALK_BACK }, [
    lift('Broad Jump', { reps: 2, load: BODYWEIGHT, rpe: 8 }),
    lift('Sprint (Standing Start)', { reps: '1 × 25 yd', load: BODYWEIGHT, rpe: 9 }),
  ]);

/** Sprints that start lying face down. */
export const proneSprints = ({ sets }) =>
  oneLift('Acceleration Sprint (Prone Start)', {
    sets,
    reps: '1 × 20 yd',
    load: BODYWEIGHT,
    rpe: 9,
    rest: 'walk back to the start',
  });

/** @param {{ sets: number, meters: number }} details */
export const sprints = ({ sets, meters }) => ({
  title: `${meters}m Sprints`,
  rpe: '9',
  type: 'run',
  distance_or_time: `${sets} × ${meters}m`,
  zone: '5',
  indoors: 'treadmill at 1% incline',
  rest: '90 s walk between reps',
});

const LETTER_A = 'A'.charCodeAt(0);

/** The blocks of a day with their letters in order: A, B, C. A block that has its letter already stays the same object. */
export const withLetters = blocks =>
  blocks.map((block, i) => {
    const id = String.fromCharCode(LETTER_A + i);
    return block.id === id ? block : { ...block, id };
  });
