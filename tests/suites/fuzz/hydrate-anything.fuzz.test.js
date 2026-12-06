// Arbitrary JSON values and key soups → hydrate(): 100,000 runs.
import { test } from 'vitest';
import { hydrateAnything, scale } from './lib/backup.js';
test('hydrate: arbitrary JSON', () => hydrateAnything(scale(100_000)));
