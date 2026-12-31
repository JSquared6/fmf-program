import { byId, html } from './elements.js';
/* "Try the scoring": a slider for each event of the Combine, and the score they add up to. The bands are the app's (BANDS in
   js/program/combine.js); tests/suites/30-v1260-welcome.test.js compares every value. */

const MOST_POINTS = 6;
const TIME_STEP = 5; // seconds

/** For events where men and women have the same lines. */
const SAME_FOR_BOTH = bands => ({ M: bands, F: bands });

/**
 * M: men, F: women. Times are in seconds.
 * @typedef {object} CombineEvent
 * @property {string} name
 * @property {string} [shortName] in a sentence
 * @property {boolean} [isTimed] a time, where lower is better, in place of reps
 * @property {{ M: number[], F: number[] }} bands the line for 6, 5, 4, 3, 2 and 1 points
 * @property {[number, number]} range of the slider
 * @property {{ M: number, F: number }} start where the slider stands at first
 * @property {{ M: string, F: string }} [load]
 */
/** @type {CombineEvent[]} */
const EVENTS = [
  {
    name: 'Two 800m runs, added',
    shortName: '800m runs',
    isTimed: true,
    bands: { M: [360, 396, 432, 468, 504, 540], F: [450, 480, 510, 540, 570, 600] },
    range: [300, 660],
    start: { M: 450, F: 530 },
  },
  {
    name: 'Hex bar deadlift',
    bands: SAME_FOR_BOTH([30, 25, 20, 16, 12, 8]),
    range: [0, 35],
    start: { M: 17, F: 17 },
    load: { M: '225 lb', F: '155 lb' },
  },
  {
    name: 'Carry medley',
    isTimed: true,
    bands: { M: [100, 130, 160, 190, 220, 250], F: [125, 160, 195, 230, 265, 300] },
    range: [80, 330],
    start: { M: 185, F: 225 },
  },
  {
    name: 'Kettlebell push press',
    bands: SAME_FOR_BOTH([28, 24, 20, 16, 12, 8]),
    range: [0, 32],
    start: { M: 14, F: 14 },
    load: { M: '2\u00a0×\u00a053\u00a0lb', F: '2\u00a0×\u00a035\u00a0lb' },
  },
  {
    name: 'Sandbag get-ups',
    bands: SAME_FOR_BOTH([28, 24, 20, 16, 12, 8]),
    range: [0, 32],
    start: { M: 11, F: 11 },
    load: { M: '60 lb', F: '40 lb' },
  },
  {
    name: 'Pull-ups',
    bands: { M: [25, 21, 17, 12, 8, 3], F: [12, 10, 8, 5, 3, 1] },
    range: [0, 30],
    start: { M: 9, F: 3 },
  },
];

const SECONDS_PER_MINUTE = 60;

/** Seconds as m:ss. */
const clockText = seconds =>
  `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, '0')}`;

/** Reps with the right word. */
const repsText = reps => `${reps} ${reps === 1 ? 'rep' : 'reps'}`;

/** More points are always to the right, so a timed slider runs from slow to fast. The same sum turns it back into a time.
    @param {CombineEvent} event @param {number} value */
const flipTime = ({ isTimed, range }, value) => (isTimed ? range[0] + range[1] - value : value);

/** The slider of an event. */
const sliderOf = i => byId(`ev${i}`);

/** @type {'M'|'F'} whose table is showing */
let sex = 'M';

/** The points for a result. The bands go from the most points down. */
function pointsFor({ isTimed, bands }, value) {
  const band = bands[sex].findIndex(line => (isTimed ? value < line : value >= line));
  return band < 0 ? 0 : MOST_POINTS - band;
}

/** Updates the texts of one event. @returns {number} its points */
function scoreEvent(event, i) {
  const slider = sliderOf(i);
  const value = flipTime(event, +slider.value);
  const points = pointsFor(event, value);
  const result = event.isTimed ? clockText(value) : repsText(value);
  const [label, output, pointsText] = slider.parentNode.children;
  label.textContent = event.load ? `${event.name}, ${event.load[sex]}` : event.name;
  output.textContent = result;
  pointsText.textContent = `${points} pt`;
  slider.setAttribute('aria-valuetext', `${result}, ${points} points`);
  byId('pips').children[i].style.height = `${(points / MOST_POINTS) * 100}%`;
  return points;
}

/** One sentence about the weakest events. */
function advice(points) {
  const lowest = Math.min(...points);
  if (lowest === MOST_POINTS) return 'A perfect score. Hold it.';
  const weakest = EVENTS.filter((_event, i) => points[i] === lowest);
  if (weakest.length > 2) return `${weakest.length} events are tied for your lowest score.`;
  const names = weakest
    .map(({ name, shortName = name }) => shortName[0].toLowerCase() + shortName.slice(1))
    .join(' and ');
  return `Your score sheet points at ${names}. That's where the next points are.`;
}

/** Shows the total, and what to work on. */
function updateScore() {
  const points = EVENTS.map(scoreEvent);
  byId('tot').textContent = points.reduce((sum, value) => sum + value, 0);
  byId('weak').textContent = advice(points);
}

/** Shows the men's or women's table, with the sliders back where they start. @param {'M'|'F'} value */
export function showScoringFor(value) {
  sex = value;
  EVENTS.forEach((event, i) => (sliderOf(i).value = flipTime(event, event.start[sex])));
  updateScore();
}

/** @param {CombineEvent} event @param {number} i */
const eventRow = ({ isTimed, range }, i) => {
  const id = `ev${i}`;
  return html(
    'div',
    { class: 'ev' },
    html('label', { for: id }),
    html('output', { for: id }),
    html('strong'),
    html('input', {
      type: 'range',
      id,
      min: range[0],
      max: range[1],
      step: isTimed ? TIME_STEP : 1,
    }),
  );
};

/** Puts the sliders on the page. showScoringFor() then fills them in. */
export function startScoring() {
  byId('events').replaceChildren(...EVENTS.map(eventRow));
  byId('pips').replaceChildren(...EVENTS.map(() => html('i')));
  byId('events').addEventListener('input', updateScore);
}
