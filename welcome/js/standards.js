import { byId, html } from './elements.js';
/* The table of the three standards: Ready, Proven and Force Multiplier. The app's own copy is in js/program/standards.js. */

const BODYWEIGHT = 'bodyweight';
const HEIGHT = 'height';

/**
 * One test and its three tiers. `women` is left out when they are the same.
 * @typedef {{ name: string, note?: string, men: string[], women?: string[] }} Standard
 */
/** @type {{ title: string, tests: Standard[] }[]} */
const GROUPS = [
  {
    title: 'Bodyweight',
    tests: [
      { name: 'Push-ups', note: 'in 2 minutes', men: ['40 to 50', '80 to 100', '120'] },
      { name: 'Sit-ups', note: 'in 2 minutes', men: ['50', '80 to 100', '120'] },
      { name: 'Strict pull-ups', men: ['6 to 10', '15 to 20', '24'] },
      { name: 'Plank', men: ['1:30', '2:30', '3:40'] },
    ],
  },
  {
    title: 'Running and rucking',
    tests: [
      { name: '2-mile run', men: ['19:45', '13:25', '12:05'], women: ['25:23', '15:30', '14:00'] },
      { name: '400m run', men: ['1:12', '1:01', '0:55'], women: ['1:20', '1:08', '1:01'] },
      { name: '4-mile ruck', men: ['60:00', '52:00', 'Under 44:00'] },
    ],
  },
  {
    title: 'Strength and power',
    tests: [
      {
        name: '10-minute snatch test',
        note: 'reps, 35 lb kettlebell',
        men: ['100', '125', '150'],
      },
      {
        name: 'Bench press',
        note: BODYWEIGHT,
        men: ['1.0', '1.35', '1.6'],
        women: ['0.6', '0.75', '0.9'],
      },
      {
        name: 'Back squat',
        note: BODYWEIGHT,
        men: ['1.25', '1.75', '2.0'],
        women: ['0.85', '1.15', '1.35'],
      },
      {
        name: 'Hex bar deadlift',
        note: BODYWEIGHT,
        men: ['1.5', '2.25', '2.5'],
        women: ['1.05', '1.6', '1.8'],
      },
      {
        name: 'Broad jump',
        note: HEIGHT,
        men: ['1.25', '1.40', '1.50'],
        women: ['1.05', '1.20', '1.30'],
      },
    ],
  },
];

const ALL_COLUMNS = 4;

const MULTIPLES =
  'Lifts are your one-rep max as a multiple of your bodyweight, and the broad jump is a multiple of your height.';
const NOTE = {
  M: `${MULTIPLES} A 180 lb man reaches Proven with a 315 lb squat (1.75 × 180). The ruck is 45 lb, and never more than a third of your bodyweight.`,
  F: `${MULTIPLES} A 140 lb woman reaches Proven with a 161 lb squat (1.15 × 140). The ruck is 35 lb, and never more than a third of your bodyweight.`,
};

/** @param {Standard} test @param {'M'|'F'} sex */
function testRow({ name, note, men, women = men }, sex) {
  const isMultiple = note === BODYWEIGHT || note === HEIGHT;
  const tiers = sex === 'F' ? women : men;
  return html(
    'tr',
    null,
    html('th', { scope: 'row' }, name, note && html('small', null, note)),
    tiers.map(tier => html('td', null, isMultiple ? `${tier}\u00a0×` : tier)),
  );
}

/** A heading inside the table. */
const groupTitle = title =>
  html('tr', { class: 'grp' }, html('th', { scope: 'colgroup', colspan: ALL_COLUMNS }, title));

/** @param {'M'|'F'} sex */
export function showStandardsFor(sex) {
  byId('tiers').replaceChildren(
    ...GROUPS.flatMap(({ title, tests }) => [
      groupTitle(title),
      ...tests.map(test => testRow(test, sex)),
    ]),
  );
  byId('tierNote').textContent = NOTE[sex];
}
