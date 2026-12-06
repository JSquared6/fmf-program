// Hostile values typed into set rows (worker 2 of 2, 50,000 runs).
import { test } from 'vitest';
import { setRowsProperty } from './lib/forms.js';
import { scale } from './lib/app.js';
test('set rows (worker 2)', () => setRowsProperty(scale(50_000)));
