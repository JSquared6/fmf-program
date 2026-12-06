// Hostile values in the food and weigh-in forms (worker 1 of 2, 10,000 runs).
import { test } from 'vitest';
import { fuelProperty } from './lib/forms.js';
import { scale } from './lib/app.js';
test('fuel forms (worker 1)', () => fuelProperty(scale(10_000)));
