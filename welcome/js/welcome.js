import { startCardRows } from './card-rows.js';
import { startCombineClock } from './combine-clock.js';
import { showScoringFor, startScoring } from './combine-score.js';
import { startCycles } from './cycles.js';
import { byId } from './elements.js';
import { startGetApp } from './get-app.js';
import { startRidge } from './ridge.js';
import { showStandardsFor } from './standards.js';
/* The welcome page: what a new visitor in a browser sees before the app. js/gate.js decides who that is. It saves nothing.
   The words are in ../index.html; the modules here fill in what is a table, a drawing or a control. */

/** @type {('M'|'F')[]} */
const SEXES = ['M', 'F'];
const SWITCHES = ['br', 'st']; // over the scoring and over the standards: the ids are brM, brF, stM and stF

/** The two switches between men and women always show the same. @param {'M'|'F'} sex */
function showFor(sex) {
  for (const name of SWITCHES)
    for (const option of SEXES)
      byId(name + option).setAttribute('aria-pressed', String(option === sex));
  showScoringFor(sex);
  showStandardsFor(sex);
}

startCycles();
startCardRows();
startCombineClock();
startScoring();
for (const name of SWITCHES)
  for (const sex of SEXES) byId(name + sex).addEventListener('click', () => showFor(sex));
showFor('M');
startRidge();
startGetApp();
