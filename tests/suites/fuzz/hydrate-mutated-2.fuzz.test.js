// Mutated real backups → hydrate(): worker 2 of 3 (100,000 runs each).
import { test } from 'vitest';
import { hydrateProperty, scale } from './lib/backup.js';
test('hydrate: mutated backups (worker 2)', () => hydrateProperty(scale(100_000), 'h2'));
