import { correctBook } from './book.js';
import { applyProgramChanges } from './changes.js';
import { loadFlows } from './flows.js';
import { applyHypertrophyCycle } from './hypertrophy.js';
import { buildModel } from './sessions.js';

/** Turns the book's data (data.js) into the program the app runs. Called once at start-up; the order matters. */
export function prepareProgram() {
  correctBook();
  loadFlows();
  applyProgramChanges();
  applyHypertrophyCycle();
  buildModel();
}
