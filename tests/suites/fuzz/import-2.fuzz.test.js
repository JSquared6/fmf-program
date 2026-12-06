// The full Settings import path with garbage, truncated and mutated files (worker 2 of 2, 5,000 runs).
import { test } from 'vitest';
import { importProperty, scale } from './lib/backup.js';
test('import path (worker 2)', () => importProperty(scale(5_000)));
