// Stateful workout fuzzing: 500 sequences of 50–200 actions (worker 13 of 20 → 10,000 sequences in total).
import { test } from 'vitest';
import { runStateful } from './lib/stateful.js';
import { scale } from './lib/app.js';
test('stateful workout model (worker 13)', async () => {
  await runStateful(scale(500), 's13');
});
