import { correctBook } from './book.js';
import { useDeadlift } from './deadlift.js';
import { loadFlows } from './flows/load-flows.js';
import { nameDayFlows } from './flows/rotation.js';
import { applyOldHypertrophyWeeks } from './hypertrophy/before-v1.27.js';
import { applyHypertrophyWeeks } from './hypertrophy/weeks.js';
import { addMovementPages } from './movement-pages.js';
import { writeOutOnRampTests } from './on-ramp-test.js';
import { buildModel } from './sessions.js';

/** Turns the book's data (data.js) into the program the app runs. Called once at start-up. The order matters: each step changes
    what the one before it left. */
export function prepareProgram() {
  correctBook();
  loadFlows();
  applyOldHypertrophyWeeks();
  useDeadlift();
  applyHypertrophyWeeks();
  addMovementPages();
  writeOutOnRampTests();
  nameDayFlows();
  buildModel();
}
