import { defineConfig } from 'vitest/config';
// Fast suite (npm test). The long-running fuzz suite has its own config: vitest.fuzz.config.js (npm run fuzz).
export default defineConfig({ test: { include: ['suites/*.test.js'], testTimeout: 30_000 } });
