import { drawing } from './drawing.js';
import { byId, html } from './elements.js';
/* The Combine from start to finish, one card for each block of its clock. The app's own copy: BLOCKS in js/program/combine.js. */

const BLOCKS = [
  {
    from: '0:00',
    to: '10:00',
    name: 'Warm-up',
    text: 'Easy movement and practice reps',
    picture: 'warm',
  },
  { from: '10:00', to: '15:00', name: '800m run', text: 'For time', picture: 'runOne' },
  {
    from: '15:00',
    to: '20:00',
    name: 'Hex bar deadlift',
    text: 'Most reps in one unbroken set',
    picture: 'hex',
  },
  {
    from: '20:00',
    to: '25:00',
    name: 'Carry medley',
    text: '100m kettlebell carry, 100m sandbag carry, 100m sprint',
    picture: 'carry',
  },
  {
    from: '25:00',
    to: '30:00',
    name: 'Kettlebell push press',
    text: 'Most reps',
    picture: 'kbp',
  },
  {
    from: '30:00',
    to: '35:00',
    name: 'Sandbag get-ups',
    text: 'Most reps, floor to standing',
    picture: 'get',
  },
  {
    from: '35:00',
    to: '40:00',
    name: 'Pull-ups',
    text: 'Most reps in one unbroken set',
    picture: 'pull',
  },
  {
    from: '40:00',
    to: '45:00',
    name: '800m run',
    text: 'For time, added to your first run',
    picture: 'runTwo',
  },
];

/** Fills in the cards of the clock. */
export function startCombineClock() {
  byId('clock').replaceChildren(
    ...BLOCKS.map(({ from, to, name, text, picture }) =>
      html(
        'li',
        null,
        html('time', null, `${from} to ${to}`),
        drawing(picture),
        html('b', null, name),
        html('span', { class: 'soft small' }, text),
      ),
    ),
  );
}
