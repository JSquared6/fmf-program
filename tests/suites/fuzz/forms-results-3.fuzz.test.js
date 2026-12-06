// Hostile values in Log a Test, Log a Lift, goals and maintenance calories (worker 3 of 4, 5,000 runs).
import { test } from 'vitest';
import { resultsProperty } from './lib/forms.js';
import { scale } from './lib/app.js';
test('results forms (worker 3)', () => resultsProperty(scale(5_000)));
