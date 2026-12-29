// Hostile values in the weigh-in and run or ruck forms (worker 2 of 2, 10,000 runs).
import { test } from 'vitest';
import { bodyProperty } from './lib/forms.js';
import { scale } from './lib/app.js';
test('body forms (worker 2)', () => bodyProperty(scale(10_000)));
