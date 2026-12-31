import { drawing } from './drawing.js';
import { byId, html } from './elements.js';
import { GUT_CHECKS, WEEKS } from './program-copy.js';
/* The year: seven cycles to pick from, what each trains, and its first week. Under it, the Gut Checks. */

/** minutes: of a week, for each of QUALITIES. */
const CYCLES = [
  {
    name: 'Hypertrophy',
    weeks: 7,
    text: 'Build muscle, so the cycles after it have more to work with.',
    drawing: 'inc',
    minutes: [45, 95, 25, 40, 15],
  },
  {
    name: 'Power',
    weeks: 4,
    text: 'Turn that muscle into explosiveness with jumps, cleans, throws and short sprints.',
    drawing: 'push',
    minutes: [50, 30, 10, 60, 75],
  },
  {
    name: 'Strength',
    weeks: 7,
    text: 'Drive up the squat, bench and deadlift, then set new personal records.',
    drawing: 'squat',
    minutes: [90, 40, 20, 60, 15],
  },
  {
    name: 'Endurance',
    weeks: 11,
    text: "Build the aerobic engine. It's the longest cycle because shins and joints need time to adapt.",
    drawing: 'run',
    minutes: [35, 20, 20, 130, 15],
  },
  {
    name: 'Speed & Peak',
    weeks: 4,
    text: 'Run fast, sharpen up, and set your best strength and speed numbers.',
    drawing: 'sprint',
    minutes: [45, 20, 15, 75, 70],
  },
  {
    name: 'Work Capacity',
    weeks: 6,
    text: 'Work long and hard under load, recover fast, and go again.',
    drawing: 'bag',
    minutes: [40, 20, 110, 55, 20],
  },
  {
    name: 'Run/Ruck',
    weeks: 5,
    text: 'Run faster and ruck farther under a heavier pack, while you hold your strength.',
    drawing: 'ruck',
    minutes: [30, 15, 50, 150, 10],
  },
];

const QUALITIES = ['Strength', 'Size', 'Work capacity', 'Running, rucking', 'Speed, power'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const SHOWN_FIRST = 3; // Endurance
const FULL_BAR_PERCENT = 60; // the share that fills a whole bar

/** Minutes as whole percentages that always add up to 100: the ones that lost most by rounding down get the rest. */
function shares(minutes) {
  const total = minutes.reduce((sum, value) => sum + value);
  const exact = minutes.map(value => (value * 100) / total);
  const whole = exact.map(Math.floor);
  const left = 100 - whole.reduce((sum, value) => sum + value);
  exact
    .map((value, i) => ({ lost: value - whole[i], i }))
    .sort((a, b) => b.lost - a.lost)
    .slice(0, left)
    .forEach(({ i }) => whole[i]++);
  return whole;
}

/** The bar of the year: a button for each cycle, as wide as its weeks, with a one-week gap between them. */
function yearBar() {
  let column = 2; // Entry Week is the first
  const parts = CYCLES.flatMap(({ name, weeks }, i) => {
    const button = html(
      'button',
      { type: 'button', 'data-cycle': i },
      name,
      html('span', null, `${weeks} weeks`),
    );
    button.style.gridColumn = `${column}/span ${weeks}`;
    column += weeks + 1;
    const isLast = i === CYCLES.length - 1;
    return [button, html('i', { title: isLast ? 'Final Week' : 'Transition Week' })];
  });
  return [html('i', { title: 'Entry Week' }), ...parts];
}

/** A card with a drawing, a title and rows of [amount, ...what]. */
const card = (picture, title, subtitle, rows) =>
  html(
    'li',
    null,
    html(
      'div',
      { class: 'ch' },
      html('div', null, html('h4', null, title), html('p', null, subtitle)),
      drawing(picture),
    ),
    html(
      'dl',
      { class: 'rows' },
      rows.map(([amount, ...what]) =>
        html('div', null, html('dt', null, amount), html('dd', null, what)),
      ),
    ),
  );

/** One exercise and its sets. */
const exerciseLine = ([exercise, dose]) =>
  html('span', null, exercise, dose && ' ', dose && html('small', null, dose));

/** One day of the week. */
const dayCard = ([picture, session, blocks], i) =>
  card(
    picture,
    WEEKDAYS[i],
    session,
    blocks.map(([amount, exercises, note]) => [
      amount,
      note && html('i', null, note),
      ...exercises.map(exerciseLine),
    ]),
  );

/** One gut check. */
const gutCheckCard = ([picture, name, time, ...parts]) =>
  card(
    picture,
    name,
    time,
    parts.map(part => part.split('|')),
  );

/** Shows the first week of a cycle. */
function showWeek(cycle) {
  byId('wkT').textContent = `Week 1: ${CYCLES[cycle].name}`;
  byId('wk').replaceChildren(...WEEKS[cycle].map(dayCard));
  byId('wk').scrollLeft = 0;
}

/** Shows how a cycle's time is divided, and marks the largest part. */
function showShares(minutes) {
  const percentages = shares(minutes);
  const most = Math.max(...percentages);
  [...byId('mix').children].forEach((row, i) => {
    row.className = percentages[i] === most ? 'top1' : '';
    row.querySelector('s').style.width = `${(percentages[i] / FULL_BAR_PERCENT) * 100}%`;
    row.lastChild.textContent = `${percentages[i]}%`;
  });
}

/** Shows one cycle. @param {number} index in CYCLES */
function showCycle(index) {
  const cycle = CYCLES[index];
  document
    .querySelectorAll('#weeks button')
    .forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  byId('cPic').replaceChildren(drawing(cycle.drawing, { preserveAspectRatio: 'xMinYMax meet' }));
  byId('cName').textContent = `${cycle.name}, ${cycle.weeks} weeks`;
  byId('cWhat').textContent = cycle.text;
  showWeek(index);
  showShares(cycle.minutes);
}

/** Fills in the year, its first cycle and the Gut Checks. */
export function startCycles() {
  byId('weeks').replaceChildren(...yearBar());
  byId('mix').replaceChildren(
    ...QUALITIES.map(quality =>
      html(
        'div',
        null,
        html('span', null, quality),
        html('span', null, html('s')), // the bar
        html('span'), // the percentage
      ),
    ),
  );
  byId('gc').replaceChildren(...GUT_CHECKS.map(gutCheckCard));
  byId('weeks').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) showCycle(+button.dataset.cycle);
  });
  showCycle(SHOWN_FIRST);
}
