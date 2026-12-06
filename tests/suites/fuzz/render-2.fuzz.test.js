// Mutated backups → every screen, progress sheets and timers render without crashing or showing NaN (worker 2 of 3).
import { test } from 'vitest';
import { renderProperty, scale } from './lib/backup.js';
test('render after hostile import (worker 2)', () => renderProperty(scale(1_000)));
