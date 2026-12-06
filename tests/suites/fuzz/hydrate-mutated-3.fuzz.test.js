// Mutated real backups → hydrate(): worker 3 of 3 (100,000 runs each).
import { test } from 'vitest';
import { hydrateProperty, scale } from './lib/backup.js';
test('hydrate: mutated backups (worker 3)', () => hydrateProperty(scale(100_000), 'h3'));
