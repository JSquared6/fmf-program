import { defineConfig } from 'vitest/config';
// Property-based and stateful fuzzing (fast-check). Each file runs in its own worker process.
// Memory: every worker boots the whole app in jsdom, and some properties build 10 MB backups on purpose,
// so workers are separate processes with a hard heap cap, and only a few run at once.
// A worker that exceeds its cap fails that file loudly instead of exhausting the machine.
//   FUZZ_WORKERS=6 (default)   how many files run in parallel
//   FUZZ_HEAP_MB=2048 (default) heap cap per worker
const workers = Math.max(1, Number(process.env.FUZZ_WORKERS) || 6);
const heap = Math.max(512, Number(process.env.FUZZ_HEAP_MB) || 2048);
export default defineConfig({
  test: {
    include: ['suites/fuzz/**/*.fuzz.test.js'],
    testTimeout: 60 * 60_000,
    hookTimeout: 120_000,
    pool: 'forks',
    poolOptions: {
      forks: { minForks: 1, maxForks: workers, execArgv: [`--max-old-space-size=${heap}`] },
    },
    fileParallelism: true,
    reporters: ['default'],
  },
});
